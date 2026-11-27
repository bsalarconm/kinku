/* =========================================================
   Bienvenida 3D (modo cine)
   - Sobrevuelo de Bogotá en 3D (MapLibre + OpenFreeMap, sin llaves).
   - Los edificios "crecen" del suelo; cada proyecto Kinku es una
     columna de luz; la cámara aterriza en Pekín y orbita.
   - La barra de progreso espera la carga real del entorno.
   - Si no hay WebGL o el 3D no carga, usa un fondo 2D animado.
   Se omite con un enlace directo (#pekin) o con ?sinintro.
   ========================================================= */
(function (KG) {
  'use strict';
  const intro = document.getElementById('intro');
  if (!intro) return;

  const params = new URLSearchParams(location.search);
  if (params.has('sinintro') || (KG.initialHash || '').length > 1) { intro.remove(); return; }

  document.body.classList.add('intro-on');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.innerWidth <= 760;
  const $ = id => document.getElementById(id);
  const bar = $('introBar'), status = $('introStatus'), btn = $('introEnter');
  const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';

  let ready = false, minDone = false, closed = false, progress = 0;
  let map3d = null, use3d = false, fellBack = false, arrived = false, rafId = null, pinT = null;

  /* =================== Textos y contadores =================== */
  const steps = Array.from(intro.querySelectorAll('.intro-content > *'));
  const delays = [500, 1100, 2000, 2500, 3000, 3500, 3900, 4200];
  steps.forEach((el, i) => setTimeout(() => el.classList.add('show'), reduce ? 0 : (delays[i] || 4200)));
  Array.from(document.querySelectorAll('#introChips li')).forEach((c, i) =>
    setTimeout(() => c.classList.add('on'), reduce ? 0 : 3200 + i * 220));

  function countUp(el) {
    const to = +el.dataset.count, suf = el.dataset.suffix || '';
    const fmt = n => n.toLocaleString('es-CO') + suf;
    if (reduce) { el.textContent = fmt(to); return; }
    const dur = 1400, t0 = performance.now();
    (function tick(t) {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  setTimeout(() => document.querySelectorAll('.intro-stats b').forEach(countUp), reduce ? 0 : 3600);

  const cap = $('hudCaption'), capBox = cap.parentElement, coords = $('hudCoords');
  function caption(txt) {
    capBox.classList.add('swap');
    setTimeout(() => { cap.textContent = txt; capBox.classList.remove('swap'); }, 350);
  }
  function hudCoords(lat, lon, z) {
    coords.textContent = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? 'E' : 'O'}` + (z != null ? ` · Z ${z.toFixed(1)}` : '');
  }

  /* =================== Progreso ligado a la carga real =================== */
  const msgs = ['Ubicando proyectos en Bogotá…', 'Levantando la ciudad en 3D…', 'Analizando el entorno de Pekín…', 'Contando transporte, colegios y parques…', 'Calculando distancias a puntos clave…'];
  let mi = 0;
  status.textContent = msgs[0];
  const msgT = setInterval(() => { if (!ready) { mi = (mi + 1) % msgs.length; status.textContent = msgs[mi]; } }, 1900);

  const t0 = Date.now(), MIN = reduce ? 800 : 6000, MAX = 18000;
  const progT = setInterval(() => {
    const el = Date.now() - t0;
    const done = ready && minDone && (!use3d || arrived);
    const target = done ? 100 : ready ? Math.min(95, 70 + el / 600) : Math.min(85, 85 * (1 - Math.exp(-el / 4500)));
    progress = Math.max(progress, target);
    bar.style.width = progress + '%';
    if (progress >= 100) clearInterval(progT);
  }, 120);

  function maybeEnable() {
    if (!(ready && minDone) || (use3d && !arrived) || !btn.disabled) return;
    clearInterval(msgT);
    if (!status.dataset.final) status.textContent = 'Todo listo. Bienvenidos a Kinku.';
    btn.disabled = false;
    btn.classList.add('ready');
    try { btn.focus({ preventScroll: true }); } catch (e) { /* navegadores antiguos */ }
  }
  setTimeout(() => { minDone = true; maybeEnable(); }, MIN);
  setTimeout(() => {
    arrived = true;
    if (!ready) { ready = true; status.dataset.final = '1'; status.textContent = 'El mapa está listo. Algunos datos pueden seguir cargando.'; }
    maybeEnable();
  }, MAX);
  if (KG.S && KG.S.readyFired) ready = true; // pudo cargar desde caché antes de este script
  document.addEventListener('kg:ready', () => { ready = true; maybeEnable(); });
  document.addEventListener('kg:progress', () => { if (!ready) status.textContent = 'Consultando fuente alterna de OpenStreetMap…'; });

  /* =================== Utilidades =================== */
  function mainProject() {
    const list = KG.DATA.PROJECTS.filter(p => p.coords || p.fallback);
    const p = list.find(x => x.id === KG.CONFIG.initialProject) || list[0];
    if (p && !p.coords) p.coords = p.fallback.slice();
    return p;
  }
  const ll = p => [(p.coords || p.fallback)[1], (p.coords || p.fallback)[0]]; // [lon, lat]

  function circle(center, r, props, n) {
    n = n || 48;
    const lon = center[0], lat = center[1], out = [];
    const dLat = r / 111320, dLon = r / (111320 * Math.cos(lat * Math.PI / 180));
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      out.push([lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)]);
    }
    return { type: 'Feature', properties: props || {}, geometry: { type: 'Polygon', coordinates: [out] } };
  }
  const fc = f => ({ type: 'FeatureCollection', features: f });

  function padding() {
    if (mobile) return { top: 70, bottom: Math.round(window.innerHeight * 0.52), left: 30, right: 30 };
    return { top: 90, bottom: 90, left: Math.round(Math.min(620, window.innerWidth * 0.45)), right: 80 };
  }
  function animate(dur, fn, done) {
    const s = performance.now();
    (function step(t) {
      if (closed) return;
      const k = Math.min(1, (t - s) / dur);
      fn(1 - Math.pow(1 - k, 3));
      if (k < 1) requestAnimationFrame(step); else if (done) done();
    })(s);
  }
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  /* =================== Respaldo 2D =================== */
  function fallback() {
    if (fellBack || closed) return;
    fellBack = true; use3d = false;
    intro.classList.remove('is3d');
    if (map3d) { try { map3d.remove(); } catch (e) { /* ya removido */ } map3d = null; }
    const p = mainProject();
    if (p) hudCoords(p.coords[0], p.coords[1]);
    caption(p ? `Proyecto ${p.name} · Bogotá` : 'Bogotá D.C.');
    maybeEnable();
    if (reduce || mobile) return;
    const box = $('introPins');
    pinT = setInterval(() => {
      const el = document.createElement('div');
      el.className = 'ipin';
      el.style.left = (48 + Math.random() * 48) + '%';
      el.style.top = (12 + Math.random() * 72) + '%';
      el.style.opacity = '.75';
      el.innerHTML = '<svg viewBox="0 0 22 28" width="22" height="28"><path d="M11 27S2 17.5 2 11a9 9 0 0 1 18 0c0 6.5-9 16-9 16z" fill="#47DDB3"/><circle cx="11" cy="11" r="3.6" fill="#04100D"/></svg>';
      box.appendChild(el);
      setTimeout(() => el.classList.add('fade'), 2600);
      setTimeout(() => el.remove(), 3700);
    }, 600);
  }

  /* =================== Escena 3D =================== */
  function start3D() {
    if (reduce || !window.maplibregl || !hasWebGL()) { fallback(); return; }
    const main = mainProject();
    if (!main) { fallback(); return; }
    try {
      map3d = new maplibregl.Map({
        container: 'intro3d', style: STYLE_URL,
        center: [-74.09, 4.66], zoom: 10.3, pitch: 0, bearing: 0,
        interactive: false, attributionControl: false, fadeDuration: 0, maxPitch: 75
      });
    } catch (e) { fallback(); return; }
    map3d.addControl(new maplibregl.AttributionControl({
      compact: true,
      customAttribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · Datos © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }), 'bottom-right');

    const failT = setTimeout(() => { if (!use3d) fallback(); }, 9000);
    map3d.on('error', e => { if (window.console) console.warn('Bienvenida 3D:', e && e.error ? e.error.message : e); });
    map3d.on('move', () => { const c = map3d.getCenter(); hudCoords(c.lat, c.lng, map3d.getZoom()); });

    map3d.on('load', () => {
      clearTimeout(failT);
      if (fellBack || closed) { try { map3d.remove(); } catch (e) { /* nada */ } return; }
      use3d = true;
      intro.classList.add('is3d');
      $('intro3d').classList.add('on');
      try { addLayers(main); } catch (e) { console.warn(e); }
      runCamera(main);
    });
  }

  function addLayers(main) {
    // Etiquetas de la ciudad más tenues y edificios planos ocultos
    map3d.getStyle().layers.forEach(l => {
      if (l.type === 'symbol') { try { map3d.setPaintProperty(l.id, 'text-opacity', 0.45); } catch (e) { /* capa sin texto */ } }
    });
    if (map3d.getLayer('building')) map3d.setLayoutProperty('building', 'visibility', 'none');

    // Edificios 3D con color por altura
    const H = ['coalesce', ['get', 'render_height'], 6];
    const B = ['coalesce', ['get', 'render_min_height'], 0];
    map3d.addLayer({
      id: 'kg-buildings', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 11.5,
      paint: {
        'fill-extrusion-color': ['interpolate', ['linear'], H, 0, '#0B2420', 15, '#0F3D34', 35, '#14705F', 70, '#1FA387', 120, '#3BD7AB', 200, '#9BF5DC'],
        'fill-extrusion-height': ['*', H, 0.01],
        'fill-extrusion-base': ['*', B, 0.01],
        'fill-extrusion-opacity': 0.92,
        'fill-extrusion-vertical-gradient': true
      }
    });

    const projects = KG.DATA.PROJECTS.filter(p => p.coords || p.fallback);
    const mc = ll(main);

    // Anillos de 500 m y 1 km alrededor del proyecto principal
    map3d.addSource('kg-rings', { type: 'geojson', data: fc([circle(mc, 500), circle(mc, 1000)]) });
    map3d.addLayer({ id: 'kg-rings', type: 'line', source: 'kg-rings',
      paint: { 'line-color': '#47DDB3', 'line-width': 2, 'line-opacity': 0, 'line-dasharray': [2, 2] } });

    // Resplandor en el suelo y pulso
    map3d.addSource('kg-pts', { type: 'geojson', data: fc(projects.map(p => ({ type: 'Feature', properties: { main: p.id === main.id }, geometry: { type: 'Point', coordinates: ll(p) } }))) });
    map3d.addLayer({ id: 'kg-glow', type: 'circle', source: 'kg-pts',
      paint: { 'circle-color': '#47DDB3', 'circle-radius': ['case', ['get', 'main'], 46, 30], 'circle-blur': 1, 'circle-opacity': 0, 'circle-pitch-alignment': 'map' } });
    map3d.addLayer({ id: 'kg-pulse', type: 'circle', source: 'kg-pts',
      paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-radius': 10, 'circle-stroke-color': '#7FF0D0', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0, 'circle-pitch-alignment': 'map' } });

    // Columnas de luz
    map3d.addSource('kg-beacons', { type: 'geojson', data: fc(projects.map(p => circle(ll(p), p.id === main.id ? 60 : 42, { h: p.id === main.id ? 650 : 420, main: p.id === main.id }, 32))) });
    map3d.addLayer({ id: 'kg-beacons', type: 'fill-extrusion', source: 'kg-beacons',
      paint: {
        'fill-extrusion-color': ['case', ['get', 'main'], '#7FF0D0', '#00A389'],
        'fill-extrusion-height': 0, 'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.85, 'fill-extrusion-vertical-gradient': true
      } });

    // Etiquetas HTML de cada proyecto
    projects.forEach(p => {
      const el = document.createElement('div');
      el.className = 'b3d' + (p.id === main.id ? ' main' : '');
      el.innerHTML = `<div class="b3d-tag">${KG.U.esc(p.name)}<small>${KG.U.esc(p.status)}</small></div><div class="b3d-stem"></div>`;
      p._b3d = el;
      new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(ll(p)).addTo(map3d);
    });
  }

  function riseCity(dur) {
    const H = ['coalesce', ['get', 'render_height'], 6];
    const B = ['coalesce', ['get', 'render_min_height'], 0];
    let last = 0;
    animate(dur, k => {
      if (k - last < 0.03 && k < 1) return; // limita las actualizaciones de estilo
      last = k;
      const f = Math.max(0.01, k);
      map3d.setPaintProperty('kg-buildings', 'fill-extrusion-height', ['*', H, f]);
      map3d.setPaintProperty('kg-buildings', 'fill-extrusion-base', ['*', B, f]);
    });
  }
  function riseBeacons(dur) {
    let last = 0;
    animate(dur, k => {
      if (k - last < 0.03 && k < 1) return;
      last = k;
      map3d.setPaintProperty('kg-beacons', 'fill-extrusion-height', ['*', ['get', 'h'], k]);
      map3d.setPaintProperty('kg-glow', 'circle-opacity', 0.55 * k);
    }, () => {
      KG.DATA.PROJECTS.forEach(p => { if (p._b3d) p._b3d.classList.add('on'); });
    });
  }

  // Bucle continuo: pulso en el suelo y órbita lenta al final
  let orbiting = false;
  function loop() {
    let lastT = performance.now();
    (function step(t) {
      if (closed || !map3d) return;
      const dt = t - lastT; lastT = t;
      const ph = (t % 2400) / 2400;
      try {
        map3d.setPaintProperty('kg-pulse', 'circle-radius', 10 + ph * 70);
        map3d.setPaintProperty('kg-pulse', 'circle-stroke-opacity', 0.9 * (1 - ph));
        if (orbiting) map3d.setBearing(map3d.getBearing() + dt * 0.0045);
      } catch (e) { /* mapa removido */ }
      rafId = requestAnimationFrame(step);
    })(lastT);
  }

  function runCamera(main) {
    const projects = KG.DATA.PROJECTS.filter(p => p.coords || p.fallback);
    caption('Bogotá D.C.');
    riseCity(3200);
    loop();

    // 1) Vista de Bogotá con todos los proyectos
    const bounds = new maplibregl.LngLatBounds();
    projects.forEach(p => bounds.extend(ll(p)));
    let cam = null;
    try { cam = map3d.cameraForBounds(bounds, { padding: padding(), bearing: -22 }); } catch (e) { /* se usa el valor por defecto */ }
    if (!cam) cam = { center: ll(main), zoom: 12.5 };

    setTimeout(() => {
      if (closed) return;
      caption(`${projects.length} proyectos Kinku en Bogotá`);
      riseBeacons(2600);
      map3d.flyTo({ center: cam.center, zoom: Math.min(cam.zoom, 13.2) - 0.15, pitch: 58, bearing: -22, duration: 5200, essential: true });
      map3d.once('moveend', () => {
        if (closed) return;
        // 2) Aterrizaje en el proyecto principal
        setTimeout(() => {
          if (closed) return;
          caption(`Proyecto ${main.name} · ${main.status}`);
          map3d.flyTo({ center: ll(main), zoom: mobile ? 14.9 : 15.3, pitch: 66, bearing: 32, duration: 6200, curve: 1.25, padding: padding(), essential: true });
          map3d.once('moveend', () => {
            if (closed) return;
            caption(`${main.name} · ${main.short || 'Bogotá'}`);
            animate(1200, k => map3d.setPaintProperty('kg-rings', 'line-opacity', 0.85 * k));
            arrived = true;
            orbiting = true;
            maybeEnable();
          });
        }, 900);
      });
    }, 1200);
  }

  /* =================== Salida =================== */
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(pinT); clearInterval(msgT);
    if (rafId) cancelAnimationFrame(rafId);
    intro.classList.add('out');
    document.body.classList.remove('intro-on');
    try {
      const M = KG.M;
      if (M && M.ok) M.cinematic();
    } catch (e) { /* el mapa sigue funcionando aunque falle la animación */ }
    setTimeout(() => {
      if (map3d) { try { map3d.remove(); } catch (e) { /* nada */ } map3d = null; }
      intro.remove();
    }, 1000);
  }
  btn.addEventListener('click', close);
  $('introSkip').addEventListener('click', close);
  document.addEventListener('keydown', function onKey(e) {
    if (closed) { document.removeEventListener('keydown', onKey); return; }
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && !btn.disabled) close();
  });

  start3D();
})(window.KG);
