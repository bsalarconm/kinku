/* =========================================================
   Configuración general del geovisor.
   Cambia aquí correos, teléfonos, servicios y parámetros.
   ========================================================= */
window.KG = window.KG || {};

// Enlace con el que se abrió la página (la app lo reescribe luego); lo usa la bienvenida.
KG.initialHash = location.hash;

KG.CONFIG = {
  // Correo de contacto que se envía a Nominatim (exigido por la política de uso de OSM).
  // Escribe un correo real antes de publicar.
  contactEmail: 'santiago.alarcon@smartgeosolutions.com',

  // Llave gratuita de CARTO Basemaps (https://carto.com/basemaps/apikey/).
  // Se puede restringir por dominio en CARTO cuando el geovisor esté publicado.
  cartoKey: 'cb1_5cgw_1_b1d70902321414e64f62ff45',

  // WhatsApp comercial de Kinku (sin + ni espacios).
  whatsapp: '573168823556',

  // Proyecto con el que arranca el mapa.
  initialProject: 'pekin',

  // Radio de análisis de entorno (metros).
  envRadius: 1000,

  // Velocidades para los tiempos estimados (km/h).
  speeds: { walk: 5, bike: 15, car: 20 },

  // Horas que se guardan en caché los resultados de Overpass en el navegador.
  cacheHours: 24,

  // Servicios abiertos (sin claves de API).
  nominatimUrl: 'https://nominatim.openstreetmap.org/search',
  overpassEndpoints: [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.private.coffee/api/interpreter'
  ],
  // Segundos de espera por servidor Overpass antes de pasar al siguiente / al respaldo Nominatim.
  overpassTimeout: 12,

  // Caja de Bogotá para búsquedas de direcciones (oeste, norte, este, sur).
  bogotaViewbox: '-74.25,4.84,-73.98,4.45',

  // Estilo inicial del mapa: 'noche' | 'claro' | 'satelite'
  mapStyle: 'claro',

  // Vista inicial en 3D (inclinada). false = vista cenital 2D.
  start3D: true,

  // Mapas base vectoriales gratuitos con edificios (sin llave).
  openFreeMapStyles: 'https://tiles.openfreemap.org/styles/',
  openFreeMapTiles: 'https://tiles.openfreemap.org/planet'
};
