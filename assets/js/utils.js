/* =========================================================
   Utilidades: DOM, formato, distancias, caché y avisos.
   ========================================================= */
window.KG = window.KG || {};

(function (KG) {
  'use strict';
  const U = {};

  U.$ = (s, root) => (root || document).querySelector(s);
  U.$$ = (s, root) => Array.from((root || document).querySelectorAll(s));
  U.sleep = ms => new Promise(r => setTimeout(r, ms));
  U.isMobile = () => window.matchMedia('(max-width:820px)').matches;

  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Distancia en metros (Haversine).
  U.dist = function (a, b) {
    const R = 6371000, t = Math.PI / 180;
    const dLat = (b[0] - a[0]) * t, dLon = (b[1] - a[1]) * t;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };

  U.fmtD = m => m < 1000
    ? `${Math.round(m / 10) * 10} m`
    : `${(m / 1000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`;

  U.mins = (m, kmh) => Math.max(1, Math.round(m / 1000 / kmh * 60));
  U.fmtMin = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)} h ${n % 60} min`;

  U.store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  };

  U.fetchTimeout = async function (url, opts, ms) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), ms || 20000);
    try { return await fetch(url, Object.assign({}, opts, { signal: ctrl.signal })); }
    finally { clearTimeout(to); }
  };

  let toastT;
  U.toast = function (msg, kind) {
    const t = U.$('#toast');
    t.textContent = msg;
    t.className = 'show ' + (kind || '');
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.className = ''; }, 6000);
  };

  U.waUrl = function (p) {
    const msg = p
      ? `Hola, quiero recibir información del proyecto ${p.name} de Kinku.`
      : 'Hola, quiero recibir información de los proyectos de Kinku.';
    return `https://wa.me/${KG.CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
  };

  // Enlace de Google Maps para ver la ruta real. Usa la dirección textual si existe.
  U.gmapsDir = function (dest, origin, mode) {
    const q = new URLSearchParams({ api: '1', destination: dest });
    if (origin) q.set('origin', origin);
    if (mode) q.set('travelmode', mode);
    return 'https://www.google.com/maps/dir/?' + q.toString();
  };
  U.projectDest = p => p.addressLabel
    ? `${p.addressLabel}, ${p.zone || 'Bogotá'}`
    : p.coords.join(',');

  KG.U = U;
})(window.KG);
