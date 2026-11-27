/* =========================================================
   Servicios externos:
   - Nominatim (geocodificación): cola de 1 petición/segundo + caché.
   - Overpass (entorno OSM): espejo de respaldo, caché y deduplicación.
   ========================================================= */
window.KG = window.KG || {};

(function (KG) {
  'use strict';
  const U = KG.U, C = KG.CONFIG, D = KG.DATA;
  const SVC = {};

  /* ---------------- Nominatim ---------------- */
  let chain = Promise.resolve(), lastCall = 0;

  // Búsqueda en Nominatim por la cola compartida (máximo 1 petición por segundo).
  function nominatim(q, opts) {
    const run = async () => {
      const wait = Math.max(0, lastCall + 1100 - Date.now());
      if (wait) await U.sleep(wait);
      lastCall = Date.now();
      const params = { format: 'jsonv2', limit: String(opts.limit || 1), countrycodes: 'co', 'accept-language': 'es', q: q };
      if (opts.viewbox) { params.viewbox = opts.viewbox; params.bounded = '1'; }
      if (C.contactEmail) params.email = C.contactEmail;
      const r = await U.fetchTimeout(C.nominatimUrl + '?' + new URLSearchParams(params), {}, 15000);
      if (!r.ok) throw new Error('Nominatim HTTP ' + r.status);
      return r.json();
    };
    const pr = chain.then(run, run);
    chain = pr.catch(() => {});
    return pr;
  }

  SVC.geocode = function (q, opts) {
    opts = opts || {};
    const key = 'kg_geo_v2_' + q + '|' + (opts.viewbox || '');
    const cached = U.store.get(key);
    if (cached) return Promise.resolve(cached);
    return nominatim(q, { viewbox: opts.viewbox, limit: 1 }).then(j => {
      const res = j[0]
        ? { lat: +j[0].lat, lon: +j[0].lon, cls: j[0].category || j[0].class, type: j[0].type, label: j[0].display_name }
        : null;
      if (res) U.store.set(key, res);
      return res;
    });
  };

  /* ---------------- Overpass ---------------- */
  const memCache = {}, inflight = {};
  const TM_RE = /transmilenio/i;

  function categoryOf(t) {
    if (t.highway === 'bus_stop' || t.public_transport === 'station' || t.amenity === 'bus_station') return 'transporte';
    if (t.shop === 'mall' || t.shop === 'supermarket') return 'comercio';
    if (['school', 'university', 'college'].includes(t.amenity)) return 'educacion';
    if (t.leisure === 'park') return 'parques';
    if (['hospital', 'clinic'].includes(t.amenity)) return 'salud';
    return null;
  }
  function isTM(t) {
    // En Bogotá las paradas troncales de TransMilenio suelen llamarse "Estación ...".
    return TM_RE.test([t.network, t.operator, t.brand, t.name].join(' ')) || /^estaci[oó]n\s/i.test(t.name || '');
  }
  function subLabel(t) {
    if (t.public_transport === 'station') return isTM(t) ? 'Estación TransMilenio' : 'Estación de transporte';
    if (t.highway === 'bus_stop') return isTM(t) ? 'Parada TransMilenio' : 'Paradero de bus (SITP)';
    if (t.amenity === 'bus_station') return 'Estación / terminal de buses';
    return ({ mall: 'Centro comercial', supermarket: 'Supermercado' })[t.shop]
      || ({ school: 'Colegio', university: 'Universidad', college: 'Educación superior', hospital: 'Hospital', clinic: 'Clínica / centro de salud' })[t.amenity]
      || (t.leisure === 'park' ? 'Parque' : '');
  }

  function classify(elements, center, radius) {
    const cats = {};
    Object.keys(D.CATS).forEach(k => { cats[k] = []; });
    let nearestTM = null, nearestStation = null;

    for (const e of elements) {
      const t = e.tags || {};
      const k = categoryOf(t);
      if (!k) continue;
      const lat = e.lat != null ? e.lat : (e.center && e.center.lat);
      const lon = e.lon != null ? e.lon : (e.center && e.center.lon);
      if (lat == null || lon == null) continue;
      const d = U.dist(center, [lat, lon]);
      if (d > radius * 1.1) continue;
      const name = t.name || '';
      // Evita duplicados (p. ej. estación como nodo y como área).
      if (name && cats[k].some(o => o.name === name && U.dist([o.lat, o.lon], [lat, lon]) < 250)) continue;

      const item = { lat, lon, name, d: Math.round(d), sub: subLabel(t) };
      if (k === 'transporte' && isTM(t)) {
        item.tm = true;
        if (!nearestTM || d < nearestTM.d) nearestTM = item;
      }
      if (t.public_transport === 'station' || t.amenity === 'bus_station') {
        item.station = true;
        if (!nearestStation || d < nearestStation.d) nearestStation = item;
      }
      cats[k].push(item);
    }
    Object.values(cats).forEach(list => list.sort((a, b) => a.d - b.d));
    return { cats, nearestTM, nearestStation, at: Date.now() };
  }

  function buildQuery(lat, lon, r) {
    const a = `(around:${r},${lat},${lon})`;
    return `[out:json][timeout:25];(` +
      `nwr["highway"="bus_stop"]${a};` +
      `nwr["public_transport"="station"]${a};` +
      `nwr["amenity"="bus_station"]${a};` +
      `nwr["shop"~"^(mall|supermarket)$"]${a};` +
      `nwr["amenity"~"^(school|university|college|hospital|clinic)$"]${a};` +
      `nwr["leisure"="park"]${a};` +
      `);out center tags;`;
  }

  async function queryOverpass(q) {
    let lastErr;
    for (const url of C.overpassEndpoints) {
      try {
        const r = await U.fetchTimeout(url, {
          method: 'POST',
          body: 'data=' + encodeURIComponent(q),
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }, (C.overpassTimeout || 12) * 1000);
        if (!r.ok) throw new Error('Overpass HTTP ' + r.status);
        return await r.json();
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('Overpass no disponible');
  }

  /* ---------------- Respaldo: entorno desde Nominatim ----------------
     Si Overpass no responde, se consultan categorías en Nominatim dentro
     de la caja del radio (máx. 40 resultados por consulta). */
  const NOMI_QUERIES = [
    { q: 'bus stop', ok: r => r.category === 'highway' && r.type === 'bus_stop' },
    { q: 'mall', ok: r => r.category === 'shop' && r.type === 'mall' },
    { q: 'supermarket', ok: r => r.category === 'shop' && r.type === 'supermarket' },
    { q: 'school', ok: r => r.category === 'amenity' && r.type === 'school' },
    { q: 'university', ok: r => r.category === 'amenity' && (r.type === 'university' || r.type === 'college') },
    { q: 'park', ok: r => r.category === 'leisure' && r.type === 'park' },
    { q: 'hospital', ok: r => r.category === 'amenity' && r.type === 'hospital' },
    { q: 'clinic', ok: r => r.category === 'amenity' && r.type === 'clinic' }
  ];
  const NOMI_LIMIT = 40;

  async function nominatimEnvironment(p, r, onProgress) {
    const [lat, lon] = p.coords;
    const dLat = r / 111320, dLon = r / (111320 * Math.cos(lat * Math.PI / 180));
    const viewbox = [lon - dLon, lat + dLat, lon + dLon, lat - dLat].map(n => n.toFixed(6)).join(',');
    const elements = [], capped = {};
    let ok = 0;
    for (let i = 0; i < NOMI_QUERIES.length; i++) {
      const nq = NOMI_QUERIES[i];
      if (onProgress) onProgress(i + 1, NOMI_QUERIES.length);
      try {
        const res = await nominatim(nq.q, { viewbox, limit: NOMI_LIMIT });
        ok++;
        if (res.length >= NOMI_LIMIT) capped[nq.q] = true;
        res.filter(nq.ok).forEach(x => {
          elements.push({ lat: +x.lat, lon: +x.lon, tags: { [x.category]: x.type, name: x.name || '' } });
        });
      } catch (e) { /* se continúa con las demás categorías */ }
    }
    if (!ok) throw new Error('Nominatim no disponible');
    const d = classify(elements, p.coords, r);
    d.source = 'nominatim';
    d.capped = {};
    if (capped['bus stop']) d.capped.transporte = true;
    if (capped.school) d.capped.educacion = true;
    return d;
  }

  // Entorno de un proyecto: Overpass y, si falla, Nominatim. Con caché en memoria y en el navegador.
  SVC.environment = function (p, onProgress) {
    const r = C.envRadius;
    const key = `kg_env_v3_${p.id}_${r}_${p.coords.map(n => n.toFixed(4)).join(',')}`;
    if (memCache[key]) return Promise.resolve(memCache[key]);
    const cached = U.store.get(key);
    if (cached && Date.now() - cached.at < C.cacheHours * 3600e3) {
      memCache[key] = cached;
      return Promise.resolve(cached);
    }
    if (inflight[key]) return inflight[key];
    inflight[key] = queryOverpass(buildQuery(p.coords[0], p.coords[1], r))
      .then(j => { const d = classify(j.elements || [], p.coords, r); d.source = 'overpass'; return d; })
      .catch(() => {
        if (onProgress) onProgress(0, NOMI_QUERIES.length);
        return nominatimEnvironment(p, r, onProgress);
      })
      .then(d => {
        memCache[key] = d;
        U.store.set(key, d);
        return d;
      })
      .finally(() => { delete inflight[key]; });
    return inflight[key];
  };

  KG.SVC = SVC;
})(window.KG);
