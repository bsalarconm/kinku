/* =========================================================
   Interfaz: panel lateral / inferior, fichas, entorno,
   trayectoria, comparador y Métriku.
   ========================================================= */
window.KG = window.KG || {};

(function (KG) {
  'use strict';
  const U = KG.U, C = KG.CONFIG, D = KG.DATA;
  const { $, esc } = U;
  const UI = {};
  let panel;

  /* ---------------- Panel (celular) ---------------- */
  UI.setPanel = open => panel.classList.toggle('open', open);
  UI.panelCover = function () {
    if (!U.isMobile()) return 0;
    if (panel.classList.contains('open')) return panel.offsetHeight;
    return parseInt(getComputedStyle(document.documentElement).getPropertyValue('--peek'), 10) || 124;
  };
  UI.setPeek = (title, sub) => { $('#peekText').innerHTML = `<b>${esc(title)}</b><small>${esc(sub)}</small>`; };
  UI.scrollToDetail = () => setTimeout(() => {
    const d = $('#detail');
    if (d && d.firstElementChild) d.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
  UI.scrollTop = () => $('#panelScroll').scrollTo({ top: 0, behavior: 'smooth' });
  UI.updateFab = p => { $('#fabWa').href = U.waUrl(p); };

  function bindSheet() {
    const h = $('#handle');
    let y0 = null, moved = false;
    h.addEventListener('click', () => { if (!moved) UI.setPanel(!panel.classList.contains('open')); moved = false; });
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); UI.setPanel(!panel.classList.contains('open')); } });
    h.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; moved = false; }, { passive: true });
    h.addEventListener('touchend', e => {
      if (y0 == null) return;
      const dy = e.changedTouches[0].clientY - y0;
      y0 = null;
      if (Math.abs(dy) > 25) { moved = true; UI.setPanel(dy < 0); }
    }, { passive: true });
  }

  /* ---------------- Filtros y lista ---------------- */
  UI.renderFilters = function () {
    $('#filters').innerHTML = D.FILTERS.map(f =>
      `<button type="button" class="chip" data-f="${f.key}" aria-pressed="${KG.S.filter === f.key}">${esc(f.label)}</button>`).join('');
  };

  UI.renderList = function () {
    const S = KG.S;
    const list = D.PROJECTS.filter(p => S.filter === 'todos' || S.filter === p.statusKey);
    $('#projectList').innerHTML = list.length ? list.map(p => `
      <button type="button" class="pcard ${p.id === S.selId ? 'active' : ''} ${p.coords ? '' : 'soon'}" data-id="${p.id}">
        <span class="pthumb">${esc(p.name.charAt(0))}</span>
        <span class="pinfo"><b>Proyecto ${esc(p.name)}</b><small>${esc(p.short)}</small></span>
        <span class="pill st-${p.statusKey}">${esc(p.coords ? p.status : 'Próximamente')}</span>
      </button>`).join('') : '<p class="muted small">No hay proyectos en esta categoría.</p>';
  };

  /* ---------------- Ficha del proyecto ---------------- */
  UI.renderDetail = function (p) {
    const S = KG.S;
    const precBadge = p.coords
      ? `<span id="precBadge" class="badge ${p.precision === 'aproximada' ? 'warn' : 'ok'}">${p.precision === 'aproximada' ? 'Ubicación aproximada en el mapa' : 'Ubicación geocodificada'}</span>`
      : '';
    const loc = p.coords
      ? `<div class="loc"><span class="loc-ic">📍</span><div>${p.addressLabel ? `<b>${esc(p.addressLabel)}</b><br>` : ''}<span class="muted">${esc(p.zone)}</span></div></div>${precBadge}`
      : `<div class="loc"><span class="loc-ic">📍</span><div>Ubicación: <b>próximamente</b></div></div>`;

    const head = `
      <div class="card">
        <div class="d-head">
          <div><p class="eyebrow sm">Proyecto</p><h2 class="h-up"><span class="hl">${esc(p.name)}</span></h2></div>
          <button type="button" class="icon-btn" id="btnShare" title="Copiar enlace de este proyecto" aria-label="Copiar enlace">🔗</button>
        </div>
        <div class="d-tags"><span class="pill st-${p.statusKey}">${esc(p.status)}</span>${p.tag && p.tag !== p.status ? `<span class="pill ghost">${esc(p.tag)}</span>` : ''}</div>
        <p class="d-desc">${esc(p.description)}</p>
        ${loc}
        <ul class="facts">${p.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        <div class="actions">
          <a class="btn btn-grad" href="${p.url}" target="_blank" rel="noopener">Ver proyecto</a>
          <a class="btn btn-dark" href="${U.waUrl(p)}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>
          ${p.coords ? `<a class="btn btn-soft full" href="${U.gmapsDir(U.projectDest(p))}" target="_blank" rel="noopener">Cómo llegar (Google Maps)</a>` : ''}
        </div>
      </div>`;

    if (!p.coords) {
      $('#detail').innerHTML = head + `
        <div class="card"><p class="eyebrow sm">Muy pronto</p><h3>Ubicación y entorno</h3>
          <p class="muted small">${esc(p.name)} está en lanzamiento. Su ubicación y el análisis de entorno se publicarán pronto. Mientras tanto, pide información por WhatsApp.</p></div>`;
      bindDetail(p);
      return;
    }

    const w = C.speeds.walk;
    const env = `
      <div class="card" id="envCard">
        <p class="eyebrow sm">Conectividad</p>
        <h3>Entorno del proyecto · ${U.fmtD(C.envRadius)}</h3>
        <p class="summary" id="envSummary"><span class="spin"></span>Consultando OpenStreetMap…</p>
        <div id="tmBox"></div>
        <div class="cats">${Object.entries(D.CATS).map(([k, c]) => `
          <label class="cat"><span class="dot" style="--c:${c.color};border-color:${c.color}">${c.icon}</span>
            <span class="cat-name">${c.label}: <b id="cnt-${k}">…</b></span>
            <span class="switch"><input type="checkbox" data-cat="${k}" ${S.catOn[k] ? 'checked' : ''}><span></span></span>
          </label>`).join('')}
        </div>
        <div class="rings"><span><i></i>${U.fmtD(C.envRadius / 2)} ≈ ${U.mins(C.envRadius / 2, w)} min a pie</span><span><i></i>${U.fmtD(C.envRadius)} ≈ ${U.mins(C.envRadius, w)} min a pie</span></div>
        <button type="button" class="btn btn-soft btn-sm" id="retryEnv" hidden style="margin-top:12px;width:100%">Reintentar consulta</button>
        <p class="note" id="envSource">Datos: © colaboradores de OpenStreetMap. Los conteos dependen de lo registrado en OSM.</p>
      </div>`;

    const keys = p.keyPois ? `
      <div class="card">
        <p class="eyebrow sm">Cerca de todo</p>
        <h3>Puntos de interés clave</h3>
        <ul class="kp" id="keyPois"></ul>
        <p class="note">Distancias en línea recta. Tiempos <b>estimados</b> con ${C.speeds.walk} km/h a pie y ${C.speeds.car} km/h en carro (tráfico urbano); no reemplazan una ruta real.</p>
      </div>` : '';

    const trip = `
      <div class="card" id="tripCard">
        <p class="eyebrow sm">Para el cliente</p>
        <h3>Calcula tu trayecto</h3>
        <p class="muted small">Escribe tu lugar de trabajo o estudio y mira qué tan cerca queda de ${esc(p.name)}.</p>
        <form class="trip" id="tripForm" autocomplete="off">
          <input id="tripInput" type="search" placeholder="Ej: Universidad Nacional, Calle 72 # 10-07" required aria-label="Destino">
          <button class="btn btn-grad btn-sm" type="submit">Calcular</button>
        </form>
        <div class="trip-res" id="tripRes"></div>
      </div>`;

    $('#detail').innerHTML = head + env + keys + trip;
    bindDetail(p);
  };

  function bindDetail(p) {
    U.$$('#detail input[data-cat]').forEach(inp => inp.addEventListener('change', () => KG.App.toggleCat(inp.dataset.cat, inp.checked)));
    const rb = $('#retryEnv'); if (rb) rb.addEventListener('click', () => KG.App.reloadEnv());
    const sh = $('#btnShare'); if (sh) sh.addEventListener('click', () => KG.App.share(p));
    const tf = $('#tripForm');
    if (tf) tf.addEventListener('submit', e => { e.preventDefault(); KG.App.calcTrip(p, $('#tripInput').value.trim()); });
  }

  UI.updatePrecBadge = function (p) {
    const b = $('#precBadge');
    if (!b || KG.S.selId !== p.id) return;
    b.className = 'badge ' + (p.precision === 'aproximada' ? 'warn' : 'ok');
    b.textContent = p.precision === 'aproximada' ? 'Ubicación aproximada en el mapa' : 'Ubicación geocodificada';
  };

  /* ---------------- Entorno ---------------- */
  UI.envLoading = function () {
    const s = $('#envSummary'); if (s) { s.className = 'summary'; s.innerHTML = '<span class="spin"></span>Consultando OpenStreetMap…'; }
    const rb = $('#retryEnv'); if (rb) rb.hidden = true;
    Object.keys(D.CATS).forEach(k => { const el = $('#cnt-' + k); if (el) el.textContent = '…'; });
  };
  UI.envProgress = function (i, n) {
    const s = $('#envSummary');
    if (s) s.innerHTML = `<span class="spin"></span>El servidor principal de OpenStreetMap no respondió; consultando fuente alterna (${i}/${n})…`;
  };
  UI.envError = function () {
    const s = $('#envSummary');
    if (s) { s.className = 'summary err'; s.textContent = 'No pudimos consultar el entorno en este momento. El mapa sigue funcionando.'; }
    Object.keys(D.CATS).forEach(k => { const el = $('#cnt-' + k); if (el) el.textContent = '–'; });
    const rb = $('#retryEnv'); if (rb) rb.hidden = false;
  };
  UI.countText = (env, k) => (env.cats[k] || []).length + (env.capped && env.capped[k] ? '+' : '');
  UI.summaryText = function (env) {
    const parts = [];
    Object.entries(D.CATS).forEach(([k, c]) => {
      const n = (env.cats[k] || []).length;
      if (n) parts.push(`<b>${UI.countText(env, k)}</b> ${n === 1 ? c.one : c.many}`);
    });
    if (!parts.length) return 'No encontramos puntos registrados en OpenStreetMap en este radio.';
    const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' y ' + parts[parts.length - 1] : parts[0];
    return `En ${U.fmtD(C.envRadius)}: ${list}.`;
  };
  UI.renderEnv = function (p, env) {
    Object.keys(D.CATS).forEach(k => { const el = $('#cnt-' + k); if (el) el.textContent = UI.countText(env, k); });
    const s = $('#envSummary'); if (s) { s.className = 'summary'; s.innerHTML = UI.summaryText(env); }
    const src = $('#envSource');
    if (src) src.textContent = env.source === 'nominatim'
      ? 'Datos: © colaboradores de OpenStreetMap, vía Nominatim (fuente alterna). Los conteos dependen de lo registrado en OSM.'
      : 'Datos: © colaboradores de OpenStreetMap, vía Overpass. Los conteos dependen de lo registrado en OSM.';
    const st = env.nearestTM || env.nearestStation;
    const box = $('#tmBox');
    if (box) box.innerHTML = st ? `<div class="tm"><span style="font-size:20px">🚉</span><div><b>${esc(st.name || st.sub)}</b><br>
      <span class="muted">${env.nearestTM ? 'Estación TransMilenio más cercana' : 'Estación más cercana'} · ${U.fmtD(st.d)} · ~${U.mins(st.d, C.speeds.walk)} min a pie</span></div></div>` : '';
  };

  /* ---------------- Puntos clave ---------------- */
  UI.renderKeyPoisPending = function (p) {
    const ul = $('#keyPois');
    if (ul) ul.innerHTML = p.keyPois.map((k, i) => `<li id="kp-${i}"><span class="kp-ic">★</span><div><b>${esc(k.name)}</b><small><span class="spin"></span>Calculando…</small></div></li>`).join('');
  };
  UI.updateKeyPoi = function (i, txt, approx) {
    const li = document.getElementById('kp-' + i);
    if (li) li.querySelector('small').innerHTML = esc(txt) + (approx ? ' · <i>ubicación aproximada</i>' : '');
  };

  /* ---------------- Trayecto ---------------- */
  UI.tripLoading = () => { $('#tripRes').innerHTML = '<span class="spin"></span>Buscando el lugar…'; };
  UI.tripMessage = msg => { $('#tripRes').innerHTML = `<p class="muted small">${esc(msg)}</p>`; };
  UI.tripResult = function (p, label, d, gmaps) {
    const s = C.speeds;
    $('#tripRes').innerHTML = `
      <div><b>${esc(label)}</b></div>
      <div class="muted small">A ${U.fmtD(d)} en línea recta de ${esc(p.name)}</div>
      <div class="trip-grid">
        <div><b>${U.fmtMin(U.mins(d, s.walk))}</b><span>a pie</span></div>
        <div><b>${U.fmtMin(U.mins(d, s.bike))}</b><span>en bici</span></div>
        <div><b>${U.fmtMin(U.mins(d, s.car))}</b><span>en carro</span></div>
      </div>
      <a class="btn btn-soft btn-sm" style="width:100%" href="${gmaps}" target="_blank" rel="noopener">Ver ruta real en transporte público</a>
      <p class="note">Tiempos estimados (a pie ${s.walk} km/h, bici ${s.bike} km/h, carro ${s.car} km/h).</p>`;
  };

  /* ---------------- Trayectoria del grupo ---------------- */
  UI.renderOverview = function () {
    const n = k => D.PROJECTS.filter(p => p.statusKey === k).length;
    const items = D.PROJECTS.slice().sort((a, b) => ({ entregado: 0, venta: 1, lanzamiento: 2 }[a.statusKey] - { entregado: 0, venta: 1, lanzamiento: 2 }[b.statusKey]));
    $('#overview').innerHTML = `
      <div class="card">
        <p class="eyebrow sm">Trayectoria</p>
        <h3 class="h-up" style="font-size:20px">Donde Kinku deja <span class="hl">huella</span></h3>
        <div class="stats">
          <div><b>${n('entregado')}</b><span>Entregados</span></div>
          <div><b>${n('venta')}</b><span>En venta</span></div>
          <div><b>${n('lanzamiento')}</b><span>En lanzamiento</span></div>
        </div>
        <ul class="timeline">${items.map(p => `
          <li class="${p.coords ? '' : 'soon'}"><b>${esc(p.name)}</b> · ${esc(p.status)}<small>${esc(p.coords ? p.zone : 'Ubicación próximamente')}</small></li>`).join('')}
        </ul>
        <p class="small" style="margin-top:14px">Kinku ya entregó <b>Kioto</b> y <b>Osaka</b>, proyectos estrato 4 en el norte de Bogotá. Hoy tiene <b>Pekín</b> en venta en Puente Aranda y <b>Skala</b> en lanzamiento, con vivienda de diseño y enfoque sostenible.</p>
      </div>`;
    $('#overview').hidden = false;
  };
  UI.hideOverview = () => { $('#overview').hidden = true; };

  /* ---------------- Comparador ---------------- */
  UI.openCompare = () => { const d = $('#compareDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); };
  UI.renderCompare = function (rows) {
    const keys = Object.keys(D.CATS);
    const best = {};
    keys.forEach(k => {
      const vals = rows.filter(r => r.env).map(r => r.env.cats[k].length);
      best[k] = vals.length > 1 ? Math.max.apply(null, vals) : null;
    });
    $('#cmpBody').innerHTML = `<table class="cmp">
      <thead><tr><th>Proyecto</th>${keys.map(k => `<th>${D.CATS[k].icon} ${D.CATS[k].label}</th>`).join('')}<th>🚉 Estación más cercana</th></tr></thead>
      <tbody>${rows.map(r => {
        const p = r.p;
        if (!p.coords) return `<tr><td class="pn">${esc(p.name)}</td><td colspan="${keys.length + 1}" class="muted">Ubicación próximamente</td></tr>`;
        if (r.error) return `<tr><td class="pn">${esc(p.name)}</td><td colspan="${keys.length + 1}" class="muted">No se pudo consultar</td></tr>`;
        if (!r.env) return `<tr><td class="pn">${esc(p.name)}</td><td colspan="${keys.length + 1}" class="muted"><span class="spin"></span>Consultando…</td></tr>`;
        const st = r.env.nearestTM || r.env.nearestStation;
        return `<tr><td class="pn">${esc(p.name)}<br><span class="pill st-${p.statusKey}">${esc(p.status)}</span></td>
          ${keys.map(k => { const v = r.env.cats[k].length; return `<td class="${best[k] && v === best[k] ? 'best' : ''}">${UI.countText(r.env, k)}</td>`; }).join('')}
          <td>${st ? `${esc(st.name || st.sub)}<br><span class="muted">${U.fmtD(st.d)}</span>` : '<span class="muted">—</span>'}</td></tr>`;
      }).join('')}</tbody></table>`;
  };

  /* ---------------- Métriku ---------------- */
  function renderMetriku() {
    $('#mtkList').innerHTML = D.METRIKU.map((m, i) =>
      `<li><button type="button" data-i="${i}"><span><b>${esc(m.name)}</b> · ${esc(m.zone)}</span><span class="tag ex">EJEMPLO</span></button></li>`).join('');
  }

  /* ---------------- Inicio ---------------- */
  UI.init = function () {
    panel = $('#panel');
    bindSheet();
    renderMetriku();

    $('#btnAll').addEventListener('click', () => KG.App.showAll());
    $('#btnCompare').addEventListener('click', () => KG.App.compare());
    $('#cmpClose').addEventListener('click', () => $('#compareDlg').close());
    $('#compareDlg').addEventListener('click', e => { if (e.target.id === 'compareDlg') e.target.close(); });

    $('#filters').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (b) KG.App.setFilter(b.dataset.f);
    });
    $('#projectList').addEventListener('click', e => {
      const b = e.target.closest('.pcard'); if (b) KG.App.select(b.dataset.id, { fromList: true });
    });
    $('#mtkToggle').addEventListener('change', e => {
      $('#mtkList').classList.toggle('on', e.target.checked);
      KG.M.setMetriku(e.target.checked);
    });
    $('#mtkList').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (U.isMobile()) UI.setPanel(false);
      KG.M.flyToMetriku(D.METRIKU[+b.dataset.i]);
    });
    UI.updateFab(null);
  };

  KG.UI = UI;
})(window.KG);
