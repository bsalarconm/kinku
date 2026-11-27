/* =========================================================
   Mapa 3D (MapLibre GL): edificios en 3D, columnas de luz
   por proyecto, líneas animadas, recorrido guiado, giro 360°
   y estilos Noche / Claro / Satélite.
   Coordenadas internas de la app: [lat, lon]. MapLibre: [lon, lat].
   ========================================================= */
window.KG = window.KG || {};

(function (KG) {
  'use strict';
  const U = KG.U, C = KG.CONFIG, D = KG.DATA;
  const M = { ok: false };
  let map = null;
  let styleKey = C.mapStyle || 'claro';
  let pitched = C.start3D !== false;
  let orbiting = false, tourToken = 0, popup = null, lastSel = null, mtkOn = false;

  const ll = c => [c[1], c[0]];
  const fc = f => ({ type: 'FeatureCollection', features: f || [] });
  const SRC = { 'kg-rings': 'rings', 'kg-keylines': 'keylines', 'kg-trip': 'trip', 'kg-beacons': 'beacons', 'kg-pts': 'pts' };
  M.data = { rings: fc(), keylines: fc(), trip: fc(), beacons: fc(), pts: fc() };
  const mk = { env: {}, keys: [], trip: [], ringLbl: [], mtk: [] };
  M.keyStops = [];
  M.lastEnv = null;

  const ATTR = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · Datos © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

  /* ---------------- Estilos ---------------- */
  function rasterStyle(tiles, attribution, maxzoom) {
    return {
      version: 8,
      sources: {
        base: { type: 'raster', tiles: tiles, tileSize: 256, maxzoom: maxzoom || 19, attribution: attribution },
        openmaptiles: { type: 'vector', url: C.openFreeMapTiles }
      },
      layers: [{ id: 'base', type: 'raster', source: 'base' }]
    };
  }
  function styleFor(key) {
    if (key === 'claro') return C.openFreeMapStyles + 'positron';
    if (key === 'satelite') return rasterStyle(['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], 'Imágenes © Esri, Maxar, Earthstar Geographics', 19);
    if (key === 'respaldo') return rasterStyle(['https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png?key=' + encodeURIComponent(C.cartoKey || '')], '© CARTO © OpenStreetMap', 20);
    return C.openFreeMapStyles + 'dark';
  }
  const isDark = () => styleKey === 'noche' || styleKey === 'satelite';

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  /* ---------------- Geometrías ---------------- */
  function circle(center, r, props, n) {
    n = n || 64;
    const lat = center[0], lon = center[1], out = [];
    const dLat = r / 111320, dLon = r / (111320 * Math.cos(lat * Math.PI / 180));
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      out.push([lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)]);
    }
    return { type: 'Feature', properties: props || {}, geometry: { type: 'Polygon', coordinates: [out] } };
  }
  // Rectángulo extruido para los beacons de proyecto — se ve como torre/edificio.
  // w = ancho en metros (eje E-O), d = profundidad en metros (eje N-S)
  function rect(center, w, d, props) {
    const lat = center[0], lon = center[1];
    const dLat = d / 2 / 111320;
    const dLon = w / 2 / (111320 * Math.cos(lat * Math.PI / 180));
    const coords = [
      [lon - dLon, lat - dLat],
      [lon + dLon, lat - dLat],
      [lon + dLon, lat + dLat],
      [lon - dLon, lat + dLat],
      [lon - dLon, lat - dLat]   // cerrar polígono
    ];
    return { type: 'Feature', properties: props || {}, geometry: { type: 'Polygon', coordinates: [coords] } };
  }
  function arc(a, b, n) {
    n = n || 40;
    const A = ll(a), B = ll(b), out = [];
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const nx = -dy * 0.18, ny = dx * 0.18;
    for (let i = 0; i <= n; i++) {
      const t = i / n, k = 4 * t * (1 - t);
      out.push([A[0] + dx * t + nx * k, A[1] + dy * t + ny * k]);
    }
    return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: out } };
  }
  function boundsOf(points) {
    const b = new maplibregl.LngLatBounds();
    points.forEach(c => b.extend(ll(c)));
    return b;
  }
  function setSrc(id, data) {
    M.data[SRC[id]] = data;
    const s = map && map.getSource(id);
    if (s) s.setData(data);
  }

  /* ---------------- Inicio ---------------- */
  M.init = function () {
    const el = document.getElementById('map');
    if (!window.maplibregl || !hasWebGL()) {
      el.innerHTML = '<div class="map-msg">Este navegador no puede mostrar el mapa 3D (WebGL desactivado o sin conexión a la librería). Prueba con Chrome o Edge actualizados.</div>';
      return;
    }
    const first = D.PROJECTS.find(p => p.fallback) || { fallback: [4.65, -74.09] };
    map = new maplibregl.Map({
      container: 'map', style: styleFor(styleKey),
      center: ll(first.fallback), zoom: 14.6, pitch: pitched ? 58 : 0, bearing: pitched ? -18 : 0,
      maxPitch: 78, attributionControl: false
    });
    M.map = map; M.ok = true;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: ATTR }), 'bottom-right');
    if (!U.isMobile()) map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    map.on('style.load', onStyle);
    map.on('click', () => { if (U.isMobile()) KG.UI.setPanel(false); });
    map.on('error', e => { if (window.console) console.warn('Mapa:', e && e.error ? e.error.message : e); });
    const cc = map.getCanvasContainer();
    ['mousedown', 'touchstart', 'wheel'].forEach(ev => cc.addEventListener(ev, stopAuto, { passive: true }));

    // Si el mapa base no carga, se usa el de respaldo (CARTO).
    const failT = setTimeout(() => {
      if (!map.isStyleLoaded() && styleKey !== 'respaldo') {
        U.toast('El mapa base 3D no respondió; usando mapa de respaldo.', 'warn');
        M.setStyle('respaldo');
      }
    }, 12000);
    map.once('load', () => clearTimeout(failT));

    buildTools();
    loop();
  };

  function firstSymbolId() {
    const ls = map.getStyle().layers || [];
    const s = ls.find(l => l.type === 'symbol');
    return s ? s.id : undefined;
  }

  function onStyle() {
    const before = firstSymbolId();
    const dark = isDark();
    document.getElementById('map').dataset.theme = dark ? 'dark' : 'light';

    // Edificios 3D
    if (map.getSource('openmaptiles')) {
      if (map.getLayer('building')) map.setLayoutProperty('building', 'visibility', 'none');
      if (map.getLayer('building-3d')) map.setLayoutProperty('building-3d', 'visibility', 'none');
      const H = ['coalesce', ['get', 'render_height'], 6];
      const B = ['coalesce', ['get', 'render_min_height'], 0];
      const colors = {
        noche: ['interpolate', ['linear'], H, 0, '#0B2420', 15, '#0F3D34', 35, '#14705F', 70, '#1FA387', 120, '#3BD7AB', 200, '#9BF5DC'],
        satelite: ['interpolate', ['linear'], H, 0, '#E6F5F0', 60, '#BFEFE0', 150, '#7FF0D0'],
        claro: ['interpolate', ['linear'], H, 0, '#E5EBE9', 20, '#D4E4DE', 50, '#AEDDCD', 120, '#5CC9A8'],
        respaldo: ['interpolate', ['linear'], H, 0, '#E5EBE9', 20, '#D4E4DE', 50, '#AEDDCD', 120, '#5CC9A8']
      };
      try {
        map.addLayer({
          id: 'kg-buildings', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
          paint: {
            'fill-extrusion-color': colors[styleKey] || colors.claro,
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.3, H],
            'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.3, B],
            'fill-extrusion-opacity': styleKey === 'satelite' ? 0.5 : 0.9,
            'fill-extrusion-vertical-gradient': true
          }
        }, before);
      } catch (e) { console.warn('Edificios 3D no disponibles', e); }
    }

    // Capas propias (se vuelven a crear al cambiar de estilo)
    Object.keys(SRC).forEach(id => { if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: M.data[SRC[id]] }); });
    const teal = dark ? '#47DDB3' : '#00A389';
    map.addLayer({ id: 'kg-rings-fill', type: 'fill', source: 'kg-rings',
      paint: { 'fill-color': '#00A389', 'fill-opacity': ['case', ['==', ['get', 'r'], 500], dark ? 0.12 : 0.09, dark ? 0.06 : 0.045] } }, before);
    map.addLayer({ id: 'kg-rings-line', type: 'line', source: 'kg-rings',
      paint: { 'line-color': teal, 'line-width': 2, 'line-opacity': 0.9, 'line-dasharray': [2, 2] } });
    map.addLayer({ id: 'kg-keylines-glow', type: 'line', source: 'kg-keylines', layout: { 'line-cap': 'round' },
      paint: { 'line-color': dark ? '#FFD27A' : '#C9A45C', 'line-width': 9, 'line-opacity': 0.18, 'line-blur': 4 } });
    map.addLayer({ id: 'kg-keylines', type: 'line', source: 'kg-keylines', layout: { 'line-cap': 'round' },
      paint: { 'line-color': dark ? '#FFD27A' : '#2B2B2B', 'line-width': 3, 'line-opacity': 0.95, 'line-dasharray': [0, 4, 3] } });
    map.addLayer({ id: 'kg-trip-glow', type: 'line', source: 'kg-trip', layout: { 'line-cap': 'round' },
      paint: { 'line-color': teal, 'line-width': 12, 'line-opacity': 0.2, 'line-blur': 5 } });
    map.addLayer({ id: 'kg-trip', type: 'line', source: 'kg-trip', layout: { 'line-cap': 'round' },
      paint: { 'line-color': teal, 'line-width': 5, 'line-dasharray': [0, 4, 3] } });
    map.addLayer({ id: 'kg-glow', type: 'circle', source: 'kg-pts',
      paint: { 'circle-color': '#47DDB3', 'circle-radius': ['case', ['get', 'sel'], 42, 22], 'circle-blur': 1, 'circle-opacity': dark ? 0.6 : 0.45, 'circle-pitch-alignment': 'map' } });
    map.addLayer({ id: 'kg-pulse', type: 'circle', source: 'kg-pts', filter: ['==', ['get', 'sel'], true],
      paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-radius': 10, 'circle-stroke-color': teal, 'circle-stroke-width': 2.5, 'circle-stroke-opacity': 0, 'circle-pitch-alignment': 'map' } });
    map.addLayer({ id: 'kg-beacons', type: 'fill-extrusion', source: 'kg-beacons',
      paint: {
        'fill-extrusion-color': ['case', ['get', 'sel'], dark ? '#7FF0D0' : '#00C49A', '#00A389'],
        'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.82, 'fill-extrusion-vertical-gradient': true
      } });
    syncTools();
  }

  M.setStyle = function (key) {
    if (!map || key === styleKey) return;
    styleKey = key;
    map.setStyle(styleFor(key));
    syncTools();
  };

  /* ---------------- Animaciones (pulso, líneas, giro) ---------------- */
  const DASH = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0],
    [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
  function loop() {
    let lastT = performance.now(), dashStep = -1;
    (function step(t) {
      const dt = Math.min(64, t - lastT); lastT = t;
      if (map && map.isStyleLoaded()) {
        try {
          const ph = (t % 2400) / 2400;
          if (map.getLayer('kg-pulse')) {
            map.setPaintProperty('kg-pulse', 'circle-radius', 10 + ph * 80);
            map.setPaintProperty('kg-pulse', 'circle-stroke-opacity', 0.95 * (1 - ph));
          }
          const s = Math.floor(t / 55) % DASH.length;
          if (s !== dashStep) {
            dashStep = s;
            if (M.data.keylines.features.length && map.getLayer('kg-keylines')) map.setPaintProperty('kg-keylines', 'line-dasharray', DASH[s]);
            if (M.data.trip.features.length && map.getLayer('kg-trip')) map.setPaintProperty('kg-trip', 'line-dasharray', DASH[s]);
          }
          if (orbiting && !map.isMoving()) map.setBearing(map.getBearing() + dt * 0.006);
        } catch (e) { /* cambio de estilo en curso */ }
      }
      requestAnimationFrame(step);
    })(lastT);
  }
  function stopAuto() {
    if (orbiting || tourToken) { orbiting = false; tourToken = 0; syncTools(); }
  }
  M.setOrbit = function (on) { orbiting = on; if (on && !pitched) M.set3D(true); syncTools(); };

  /* ---------------- Barra de herramientas ---------------- */
  function buildTools() {
    const box = document.createElement('div');
    box.className = 'map-tools';
    box.innerHTML = `
      <div class="seg" role="group" aria-label="Estilo del mapa">
        <button type="button" data-style="noche">Noche</button>
        <button type="button" data-style="claro">Claro</button>
        <button type="button" data-style="satelite">Satélite</button>
      </div>
      <button type="button" class="tool" id="t3d" title="Cambiar vista 2D / 3D">2D</button>
      <button type="button" class="tool" id="tOrbit" title="Girar alrededor del proyecto">⟳ <span>Girar 360°</span></button>
      <button type="button" class="tool hl" id="tTour" title="Recorrido guiado por el entorno">▶ <span>Recorrido</span></button>`;
    map.getContainer().appendChild(box);
    box.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.style) M.setStyle(b.dataset.style);
      else if (b.id === 't3d') M.set3D(!pitched);
      else if (b.id === 'tOrbit') M.setOrbit(!orbiting);
      else if (b.id === 'tTour') { if (tourToken) stopAuto(); else KG.App.tour(); }
    });
    ['mousedown', 'touchstart', 'wheel'].forEach(ev => box.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  }
  function syncTools() {
    const box = document.querySelector('.map-tools'); if (!box) return;
    box.querySelectorAll('[data-style]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.style === styleKey)));
    const t3 = box.querySelector('#t3d'); if (t3) t3.textContent = pitched ? '2D' : '3D';
    const to = box.querySelector('#tOrbit'); if (to) to.classList.toggle('on', orbiting);
    const tt = box.querySelector('#tTour'); if (tt) { tt.classList.toggle('on', !!tourToken); tt.querySelector('span').textContent = tourToken ? 'Detener' : 'Recorrido'; }
  }

  M.set3D = function (on) {
    if (!map) return;
    pitched = on;
    if (!on) orbiting = false;
    map.easeTo({ pitch: on ? 58 : 0, bearing: on ? (Math.abs(map.getBearing()) < 1 ? -18 : map.getBearing()) : 0, duration: 1200 });
    syncTools();
  };

  /* ---------------- Encuadre ---------------- */
  M.pad = function (extra) {
    extra = extra || 30;
    if (U.isMobile()) return { top: extra + 50, left: extra / 2, right: extra / 2, bottom: KG.UI.panelCover() + extra / 2 };
    return { top: extra + 40, left: extra, right: extra + 40, bottom: extra };
  };
  function flyToBounds(b, o) {
    o = o || {};
    const bearing = o.bearing != null ? o.bearing : map.getBearing();
    let cam = null;
    try { cam = map.cameraForBounds(b, { padding: M.pad(o.extra), bearing: bearing, maxZoom: o.maxZoom || 17 }); } catch (e) { /* tamaño 0 */ }
    if (!cam) return;
    map.flyTo({
      center: cam.center, zoom: cam.zoom + (o.zoomAdd || 0), bearing: bearing,
      pitch: o.pitch != null ? o.pitch : (pitched ? 55 : 0), duration: o.duration || 1900, curve: 1.4, essential: true
    });
  }
  M.fit = function (points, extra) {
    if (!map || !points.length) return;
    if (points.length === 1) { M.flyToPoint(points[0], 15.5); return; }
    flyToBounds(boundsOf(points), { extra: extra, maxZoom: 16, pitch: pitched ? 45 : 0 });
  };
  M.flyToPoint = function (c, zoom) {
    if (!map) return;
    const d = 0.002;
    flyToBounds(boundsOf([[c[0] - d, c[1] - d], [c[0] + d, c[1] + d]]), { maxZoom: zoom || 16 });
  };
  M.focusProject = function (p, opts) {
    if (!map || !p.coords) return;
    opts = opts || {};
    if (!opts.keepAuto) stopAuto();
    const ring = circle(p.coords, C.envRadius * 1.05, {}, 16).geometry.coordinates[0].map(c => [c[1], c[0]]);
    flyToBounds(boundsOf(ring), {
      zoomAdd: pitched ? 0.25 : 0, pitch: pitched ? 60 : 0,
      bearing: pitched ? (Math.abs(map.getBearing()) < 1 ? -18 : map.getBearing()) : 0,
      duration: opts.duration
    });
  };
  M.closePopup = function () { if (popup) { popup.remove(); popup = null; } };
  function openPopup(c, html, offset) {
    M.closePopup();
    popup = new maplibregl.Popup({ offset: offset || 16, maxWidth: '290px', className: 'kg-pop', focusAfterOpen: false })
      .setLngLat(ll(c)).setHTML(html).addTo(map);
    return popup;
  }

  /* ---------------- Proyectos ---------------- */
  function pinHtml(p, active) {
    return `<div class="pm ${active ? 'active' : ''}">
      <svg viewBox="0 0 40 50" width="40" height="50" aria-hidden="true">
        <defs><linearGradient id="kg-${p.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00A389"/><stop offset="1" stop-color="#47DDB3"/></linearGradient></defs>
        <path d="M20 48.5S4 31 4 19.5a16 16 0 0 1 32 0C36 31 20 48.5 20 48.5z" fill="url(#kg-${p.id})" stroke="#fff" stroke-width="2.5"/>
        <circle cx="20" cy="19.5" r="9.5" fill="#fff"/>
        <text x="20" y="24.5" text-anchor="middle" font-size="14" font-weight="700" fill="#00A389" font-family="Jost,sans-serif">K</text>
      </svg>
      <div class="pm-label">${U.esc(p.name)}<b class="st-${p.statusKey}">${U.esc(p.status)}</b></div>
    </div>`;
  }
  function projPopup(p) {
    return `<div class="pop">
      <span class="pill st-${p.statusKey}">${U.esc(p.status)}</span>
      <h4>Proyecto ${U.esc(p.name)}</h4>
      ${p.addressLabel ? `<p>${U.esc(p.addressLabel)}</p>` : ''}
      <p class="muted">${U.esc(p.short)}</p>
      ${p.precision === 'aproximada' ? '<p class="note" style="margin-top:4px">Ubicación aproximada en el mapa</p>' : ''}
      <div class="pop-actions">
        <a href="${p.url}" target="_blank" rel="noopener">Ver proyecto</a>
        <a class="dark" href="${U.waUrl(p)}" target="_blank" rel="noopener">WhatsApp</a>
      </div></div>`;
  }

  function riseBeacons() {
    const s = performance.now(), dur = 1300;
    (function step(t) {
      const k = Math.min(1, (t - s) / dur), e = 1 - Math.pow(1 - k, 3);
      try { if (map.getLayer('kg-beacons')) map.setPaintProperty('kg-beacons', 'fill-extrusion-height', ['*', ['get', 'h'], Math.max(0.02, e)]); } catch (err) { /* estilo cambiando */ }
      if (k < 1) requestAnimationFrame(step);
    })(s);
  }

  M.drawProjects = function (state) {
    if (!map) return;
    D.PROJECTS.forEach(p => {
      if (!p.coords) return;
      const active = p.id === state.selId;
      const visible = state.filter === 'todos' || state.filter === p.statusKey;
      if (!p.mk) {
        const el = document.createElement('div');
        el.className = 'kg-mk-proj';
        el.addEventListener('click', e => {
          e.stopPropagation();
          KG.App.select(p.id, { fromMap: true });
          M.openProjectPopup(p);
        });
        p.mkEl = el;
        p.mk = new maplibregl.Marker({ element: el, anchor: 'bottom' });
      }
      p.mkEl.innerHTML = pinHtml(p, active);
      p.mkEl.style.zIndex = active ? 4 : 3;
      p.mk.setLngLat(ll(p.coords));
      if (visible && !p.mkOn) { p.mk.addTo(map); p.mkOn = true; }
      if (!visible && p.mkOn) { p.mk.remove(); p.mkOn = false; }
    });
    const vis = D.PROJECTS.filter(p => p.coords && (state.filter === 'todos' || state.filter === p.statusKey));
    setSrc('kg-beacons', fc(vis.map(p => {
      const sel = p.id === state.selId;
      return rect(p.coords, sel ? 52 : 32, sel ? 32 : 20, { h: sel ? 280 : 130, sel: sel });
    })));
    setSrc('kg-pts', fc(vis.map(p => ({ type: 'Feature', properties: { sel: p.id === state.selId }, geometry: { type: 'Point', coordinates: ll(p.coords) } }))));
    if (state.selId !== lastSel) { lastSel = state.selId; if (state.selId) riseBeacons(); }
  };
  M.openProjectPopup = function (p) { if (map && p.coords && p.mkOn) openPopup(p.coords, projPopup(p), [0, -54]); };

  /* ---------------- Entorno ---------------- */
  function clearMarkers(list) { list.forEach(m => m.remove()); list.length = 0; }
  M.clearEnv = function () {
    if (!map) return;
    Object.values(mk.env).forEach(list => clearMarkers(list));
    clearMarkers(mk.keys); clearMarkers(mk.ringLbl);
    setSrc('kg-rings', fc()); setSrc('kg-keylines', fc());
    M.keyStops = []; M.lastEnv = null;
  };

  M.drawRings = function (p) {
    if (!map) return;
    const w = C.speeds.walk;
    setSrc('kg-rings', fc([circle(p.coords, C.envRadius, { r: C.envRadius }), circle(p.coords, C.envRadius / 2, { r: C.envRadius / 2 })]));
    [C.envRadius, C.envRadius / 2].forEach(r => {
      const el = document.createElement('div');
      el.innerHTML = `<div class="ring-lbl">${U.fmtD(r)} · ~${U.mins(r, w)} min a pie</div>`;
      mk.ringLbl.push(new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.coords[1], p.coords[0] + r / 111320]).addTo(map));
    });
  };

  M.drawEnv = function (p, env, catOn) {
    if (!map) return;
    Object.values(mk.env).forEach(list => clearMarkers(list));
    M.lastEnv = { p: p, env: env };
    const w = C.speeds.walk;
    Object.entries(D.CATS).forEach(([k, c]) => {
      mk.env[k] = mk.env[k] || [];
      (env.cats[k] || []).forEach(it => {
        const el = document.createElement('div');
        el.innerHTML = `<div class="poi ${it.tm ? 'tm' : ''}" style="border-color:${c.color}">${c.icon}</div>`;
        el.style.cursor = 'pointer';
        const html = `<div class="pop">
          <span class="pill" style="background:${c.color}1f;color:${c.color}">${c.label}</span>
          <h4>${U.esc(it.name || it.sub || 'Sin nombre')}</h4>
          ${it.name ? `<p>${U.esc(it.sub)}</p>` : ''}
          <p class="muted">A ${U.fmtD(it.d)} de ${U.esc(p.name)} (línea recta) · ~${U.mins(it.d, w)} min a pie</p></div>`;
        el.addEventListener('click', e => { e.stopPropagation(); openPopup([it.lat, it.lon], html, 14); });
        const m = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([it.lon, it.lat]);
        if (catOn[k]) m.addTo(map);
        m._kgOn = !!catOn[k];
        mk.env[k].push(m);
      });
    });
  };
  M.setCat = function (k, on) {
    (mk.env[k] || []).forEach(m => {
      if (on && !m._kgOn) { m.addTo(map); m._kgOn = true; }
      if (!on && m._kgOn) { m.remove(); m._kgOn = false; }
    });
  };

  /* ---------------- Puntos de interés clave ---------------- */
  M.drawKeyPoi = function (p, k, g, txt) {
    if (!map) return;
    const feats = M.data.keylines.features.concat([arc(p.coords, g.c)]);
    setSrc('kg-keylines', fc(feats));
    const el = document.createElement('div');
    el.innerHTML = `<div class="kpoi-wrap"><div class="kpoi">★</div><div class="kpoi-lbl">${U.esc(k.name)}</div></div>`;
    el.style.cursor = 'pointer';
    const html = `<div class="pop"><span class="pill ghost">Punto clave</span><h4>${U.esc(k.name)}</h4>
        <p>Desde ${U.esc(p.name)}: ${U.esc(txt)}</p>
        <p class="note">Estimado${g.prec === 'aproximada' ? ' · ubicación aproximada' : ''}</p></div>`;
    el.addEventListener('click', e => { e.stopPropagation(); openPopup(g.c, html, 18); });
    mk.keys.push(new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(ll(g.c)).addTo(map));
    M.keyStops.push({ c: g.c, html: html, name: k.name });
  };

  /* ---------------- Trayecto del cliente ---------------- */
  M.clearTrip = function () {
    if (!map) return;
    clearMarkers(mk.trip);
    setSrc('kg-trip', fc());
  };
  M.drawTrip = function (p, dest, label) {
    if (!map) return;
    M.clearTrip();
    setSrc('kg-trip', fc([arc(p.coords, dest, 60)]));
    const el = document.createElement('div');
    el.innerHTML = '<div class="dest">📍</div>';
    mk.trip.push(new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(ll(dest)).addTo(map));
    openPopup(dest, `<div class="pop"><span class="pill ghost">Tu destino</span><h4>${U.esc(label)}</h4></div>`, 18);
    stopAuto();
    flyToBounds(boundsOf([p.coords, dest]), { extra: 70, maxZoom: 16, pitch: pitched ? 50 : 0 });
  };

  /* ---------------- Recorrido guiado ---------------- */
  // Visita los puntos clave (o lo más cercano de cada categoría) y vuelve al proyecto girando.
  M.tour = function (p) {
    if (!map || !p || !p.coords) return;
    let stops = M.keyStops.slice();
    if (!stops.length && M.lastEnv && M.lastEnv.p.id === p.id) {
      Object.entries(D.CATS).forEach(([k, c]) => {
        const it = (M.lastEnv.env.cats[k] || [])[0];
        if (it) stops.push({ c: [it.lat, it.lon], name: it.name || c.label, html: `<div class="pop"><span class="pill" style="background:${c.color}1f;color:${c.color}">${c.label} más cercano</span><h4>${U.esc(it.name || it.sub)}</h4><p class="muted">A ${U.fmtD(it.d)} de ${U.esc(p.name)} · ~${U.mins(it.d, C.speeds.walk)} min a pie</p></div>` });
      });
      stops = stops.slice(0, 4);
    }
    if (!pitched) M.set3D(true);
    orbiting = false;
    const token = tourToken = Date.now();
    syncTools();
    M.closePopup();
    let i = 0, bearing = map.getBearing();
    const next = () => {
      if (tourToken !== token) return;
      if (i >= stops.length) {
        M.focusProject(p, { duration: 2600, keepAuto: true });
        map.once('moveend', () => {
          if (tourToken !== token) return;
          M.openProjectPopup(p);
          tourToken = 0; orbiting = true; syncTools();
        });
        return;
      }
      const s = stops[i++];
      bearing += 70;
      map.flyTo({ center: ll(s.c), zoom: 16.4, pitch: 64, bearing: bearing, duration: 3000, curve: 1.3, essential: true });
      map.once('moveend', () => {
        if (tourToken !== token) return;
        openPopup(s.c, s.html, 18);
        setTimeout(next, 2600);
      });
    };
    // Arranque: vista alta del proyecto
    map.flyTo({ center: ll(p.coords), zoom: 15.2, pitch: 62, bearing: bearing, duration: 2000, essential: true });
    map.once('moveend', () => setTimeout(next, 500));
  };

  /* ---------------- Entrada cinematográfica (desde la bienvenida) ---------------- */
  // Muestra todos los proyectos, encuadra el grupo y arranca el giro 360° continuo.
  M.cinematic = function () {
    if (!map) return;
    map.resize();
    const pts = D.PROJECTS.filter(p => p.coords).map(p => p.coords);
    if (!pts.length) return;

    // Partimos de una vista aérea alta y lejana
    const b = boundsOf(pts);
    const center = [(b.getSouth() + b.getNorth()) / 2, (b.getWest() + b.getEast()) / 2];
    map.jumpTo({ center: [center[1], center[0]], zoom: 10, pitch: 0, bearing: 0 });

    setTimeout(() => {
      // Volamos al encuadre del grupo de proyectos en 3D
      map.flyTo({
        center: [center[1], center[0]],
        zoom: 12.8,
        pitch: 55,
        bearing: -20,
        duration: 3200,
        curve: 1.3,
        essential: true
      });
      map.once('moveend', () => {
        // Arrancamos el giro continuo
        orbiting = true;
        syncTools();
      });
    }, 300);
  };

  /* ---------------- Métriku (demo) ---------------- */
  M.buildMetriku = function () {
    if (!map) return;
    D.METRIKU.forEach(m => {
      const el = document.createElement('div');
      el.innerHTML = '<div class="mtk">M<em>EJEMPLO</em></div>';
      el.style.cursor = 'pointer';
      m.html = `<div class="pop"><span class="tag ex">EJEMPLO</span> <span class="tag">MÉTRIKU</span>
          <h4>${U.esc(m.name)}</h4><p>${U.esc(m.zone)}, Bogotá</p><p>${U.esc(m.detail)}</p>
          <p class="note">Dato ficticio, solo para demostración del inventario Métriku.</p></div>`;
      el.addEventListener('click', e => { e.stopPropagation(); openPopup(m.c, m.html, 20); });
      m.marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(ll(m.c));
    });
  };
  M.setMetriku = function (on) {
    if (!map) return;
    mtkOn = on;
    D.METRIKU.forEach(m => { if (on) m.marker.addTo(map); else m.marker.remove(); });
    if (on) { stopAuto(); M.fit(D.METRIKU.map(m => m.c), 60); }
  };
  M.flyToMetriku = function (m) {
    if (!map) return;
    if (!mtkOn) return;
    stopAuto();
    map.flyTo({ center: ll(m.c), zoom: 16.5, pitch: pitched ? 60 : 0, duration: 1800, essential: true });
    map.once('moveend', () => openPopup(m.c, m.html, 20));
  };

  KG.M = M;
})(window.KG);
