/* =========================================================
   Controlador principal: estado, selección de proyectos,
   carga de entorno, geocodificación y enlaces compartibles.
   ========================================================= */
window.KG = window.KG || {};

(function (KG) {
  'use strict';
  const U = KG.U, C = KG.CONFIG, D = KG.DATA, SVC = KG.SVC, M = KG.M, UI = KG.UI;
  const S = KG.S = { selId: null, token: 0, filter: 'todos', catOn: {}, keyCache: {}, geoWarned: false, compareOpen: false };
  Object.keys(D.CATS).forEach(k => { S.catOn[k] = true; });

  const App = KG.App = {};
  const byId = id => D.PROJECTS.find(p => p.id === id);

  function geoWarn() {
    if (S.geoWarned) return;
    S.geoWarned = true;
    U.toast('No pudimos geocodificar algunas direcciones; se muestran ubicaciones aproximadas.', 'warn');
  }
  function setHash(h) {
    try { history.replaceState(null, '', '#' + h); } catch (e) { /* file:// en algunos navegadores */ }
  }

  /* ---------------- Selección ---------------- */
  App.select = function (id, opts) {
    opts = opts || {};
    const p = byId(id);
    if (!p) return;

    if (S.selId === id && !opts.force) {
      if (p.coords) M.focusProject(p);
      if (U.isMobile() && opts.fromList) UI.setPanel(true);
      return;
    }

    S.selId = id;
    const token = ++S.token;
    UI.hideOverview();
    if (!opts.fromMap) M.closePopup(); // al hacer clic en el marcador, su popup ya está abierto
    M.clearEnv();
    M.clearTrip();
    M.drawProjects(S);
    UI.renderList();
    UI.renderDetail(p);
    UI.updateFab(p);
    UI.setPeek(`Proyecto ${p.name}`, p.coords ? `${p.status} · toca para ver la ficha y el entorno` : 'Ubicación próximamente');
    setHash(id);
    if (opts.fromList) UI.scrollToDetail();

    if (!p.coords) { App.fitVisible(); return; }

    M.drawRings(p);
    M.focusProject(p);
    if (!U.isMobile() && !opts.fromMap) {
      setTimeout(() => { if (S.selId === id) M.openProjectPopup(p); }, 1250);
    }
    App.loadEnv(p, token);
    if (p.keyPois) App.loadKeyPois(p, token);
  };

  /* ---------------- Entorno ---------------- */
  // Avisa a la pantalla de bienvenida cuando el primer entorno está listo.
  App.emitReady = function (ok) {
    if (S.readyFired) return;
    S.readyFired = true;
    document.dispatchEvent(new CustomEvent('kg:ready', { detail: { ok: ok } }));
  };

  App.loadEnv = async function (p, token) {
    UI.envLoading();
    try {
      const env = await SVC.environment(p, (i, n) => {
        if (token === S.token) UI.envProgress(i, n);
        document.dispatchEvent(new CustomEvent('kg:progress', { detail: { i: i, n: n } }));
      });
      if (token !== S.token) return;
      M.drawEnv(p, env, S.catOn);
      UI.renderEnv(p, env);
      App.emitReady(true);
    } catch (e) {
      App.emitReady(false);
      if (token !== S.token) return;
      UI.envError();
      U.toast('El servicio de datos de OpenStreetMap no respondió. Puedes reintentar en unos segundos.', 'warn');
    }
  };
  App.reloadEnv = function () {
    const p = byId(S.selId);
    if (p && p.coords) App.loadEnv(p, S.token);
  };
  App.toggleCat = function (k, on) {
    S.catOn[k] = on;
    M.setCat(k, on);
  };

  /* ---------------- Puntos clave ---------------- */
  App.loadKeyPois = async function (p, token) {
    UI.renderKeyPoisPending(p);
    for (let i = 0; i < p.keyPois.length; i++) {
      const k = p.keyPois[i];
      const ck = p.id + ':' + i;
      if (!S.keyCache[ck]) {
        let c = k.fb, prec = 'aproximada';
        try {
          const [la, lo] = p.coords, d = k.box;
          const vb = [lo - d, la + d, lo + d, la - d].map(n => n.toFixed(5)).join(',');
          const r = await SVC.geocode(k.q, { viewbox: vb });
          if (r && U.dist([r.lat, r.lon], p.coords) < 7000) { c = [r.lat, r.lon]; prec = 'geocodificada'; }
        } catch (e) { geoWarn(); }
        S.keyCache[ck] = { c, prec };
      }
      if (token !== S.token) return;
      const g = S.keyCache[ck];
      const d = U.dist(p.coords, g.c);
      const txt = `${U.fmtD(d)} en línea recta · ~${U.fmtMin(U.mins(d, C.speeds.walk))} a pie · ~${U.fmtMin(U.mins(d, C.speeds.car))} en carro`;
      M.drawKeyPoi(p, k, g, txt);
      UI.updateKeyPoi(i, txt, g.prec === 'aproximada');
    }
  };

  /* ---------------- Trayecto del cliente ---------------- */
  App.calcTrip = async function (p, q) {
    if (!q) return;
    UI.tripLoading();
    try {
      const query = /bogot/i.test(q) ? q : q + ', Bogotá';
      const r = await SVC.geocode(query, { viewbox: C.bogotaViewbox });
      if (S.selId !== p.id) return;
      if (!r) { UI.tripMessage('No encontramos ese lugar. Prueba con un sitio conocido (ej. "Universidad Javeriana") o una dirección más general.'); return; }
      const dest = [r.lat, r.lon];
      const label = (r.label || q).split(',').slice(0, 2).join(',');
      const d = U.dist(p.coords, dest);
      M.drawTrip(p, dest, label);
      UI.tripResult(p, label, d, U.gmapsDir(U.projectDest(p), q + (/bogot/i.test(q) ? '' : ', Bogotá'), 'transit'));
      if (U.isMobile()) UI.setPanel(false);
    } catch (e) {
      UI.tripMessage('No pudimos buscar el lugar en este momento. Intenta de nuevo en unos segundos.');
    }
  };

  /* ---------------- Recorrido guiado ---------------- */
  App.tour = function () {
    const p = byId(S.selId);
    if (!p || !p.coords) { U.toast('Selecciona un proyecto con ubicación para iniciar el recorrido.'); return; }
    if (U.isMobile()) UI.setPanel(false);
    M.tour(p);
  };

  /* ---------------- Ver todos / filtros ---------------- */
  App.fitVisible = function () {
    const pts = D.PROJECTS.filter(p => p.coords && (S.filter === 'todos' || S.filter === p.statusKey)).map(p => p.coords);
    if (pts.length) M.fit(pts, 70);
  };

  App.showAll = function () {
    S.selId = null;
    S.token++;
    if (S.filter !== 'todos') { S.filter = 'todos'; UI.renderFilters(); }
    M.closePopup(); M.clearEnv(); M.clearTrip();
    M.drawProjects(S);
    UI.renderList();
    document.getElementById('detail').innerHTML = '';
    UI.renderOverview();
    UI.updateFab(null);
    UI.setPeek('Todos los proyectos', 'Toca para ver la trayectoria del grupo');
    setHash('todos');
    if (U.isMobile()) UI.setPanel(true);
    UI.scrollTop();
    setTimeout(App.fitVisible, U.isMobile() ? 320 : 0);
  };

  App.setFilter = function (f) {
    S.filter = f;
    UI.renderFilters();
    M.drawProjects(S);
    UI.renderList();
    App.fitVisible();
  };

  /* ---------------- Comparador ---------------- */
  App.compare = async function () {
    const rows = D.PROJECTS.map(p => ({ p }));
    UI.renderCompare(rows);
    UI.openCompare();
    for (const r of rows) {
      if (!r.p.coords) continue;
      try { r.env = await SVC.environment(r.p); }
      catch (e) { r.error = true; }
      UI.renderCompare(rows);
    }
  };

  /* ---------------- Compartir ---------------- */
  App.share = async function (p) {
    if (location.protocol === 'file:') {
      U.toast('Para compartir enlaces, publica la carpeta en un hosting (ver README). Luego cada proyecto tendrá su propio enlace.', 'warn');
      return;
    }
    const url = location.href.split('#')[0] + '#' + p.id;
    try {
      if (navigator.share && U.isMobile()) await navigator.share({ title: `Proyecto ${p.name} · Kinku`, url });
      else { await navigator.clipboard.writeText(url); U.toast('Enlace copiado al portapapeles.', 'ok'); }
    } catch (e) { /* cancelado por el usuario */ }
  };

  /* ---------------- Geocodificación de proyectos ---------------- */
  App.geocodeProjects = async function () {
    for (const p of D.PROJECTS) {
      if (!p.address || !p.fallback) continue;
      let coords = p.fallback, prec = 'aproximada';
      try {
        const r = await SVC.geocode(p.address);
        // Se acepta solo si no es el eje de una vía y cae cerca de la referencia conocida.
        if (r && r.cls !== 'highway' && U.dist([r.lat, r.lon], p.fallback) < 2500) {
          coords = [r.lat, r.lon]; prec = 'geocodificada';
        }
      } catch (e) { geoWarn(); }
      const moved = U.dist(coords, p.coords) > 30;
      p.coords = coords;
      p.precision = prec;
      M.drawProjects(S);
      UI.updatePrecBadge(p);
      if (moved && S.selId === p.id) App.select(p.id, { force: true });
    }
  };

  /* ---------------- Inicio ---------------- */
  function route() {
    const h = decodeURIComponent((location.hash || '').slice(1));
    if (h === 'todos') App.showAll();
    else if (byId(h)) App.select(h);
    else App.showAll(); // por defecto: vista general de todos los proyectos
  }

  App.init = function () {
    D.PROJECTS.forEach(p => { if (p.fallback) { p.coords = p.fallback.slice(); p.precision = 'aproximada'; } });
    M.init();
    UI.init();
    M.buildMetriku();
    UI.renderFilters();
    M.drawProjects(S);
    UI.renderList();
    route();
    const sel = byId(S.selId);
    if (!sel || !sel.coords) App.emitReady(true); // vista sin entorno que cargar
    App.geocodeProjects();
    window.addEventListener('hashchange', () => {
      const h = location.hash.slice(1);
      if (h === 'todos' ? S.selId !== null : h !== S.selId) route();
    });
  };

  App.init();
})(window.KG);
