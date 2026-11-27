/* =========================================================
   Datos del geovisor: proyectos, puntos clave, categorías
   de entorno e inventario de ejemplo de Métriku.
   Para agregar un proyecto, copia un bloque de PROJECTS.
   ========================================================= */
window.KG = window.KG || {};

KG.DATA = {};

/*
 Campos de cada proyecto:
 - address: dirección para geocodificar (null = no se geocodifica)
 - fallback: [lat, lon] de respaldo. null = no se dibuja en el mapa ("Próximamente")
 - status / statusKey: etiqueta y clase visual (venta | lanzamiento | entregado)
 - keyPois: puntos de interés clave con línea y distancia (opcional)
*/
KG.DATA.PROJECTS = [
  {
    id: 'pekin', name: 'Pekín', status: 'En venta', statusKey: 'venta', tag: 'Sobre planos',
    address: 'Transversal 46 5D-07, Bogotá, Colombia',
    addressLabel: 'Tv. 46 # 5D-07',
    zone: 'Barrio San Francisco, Puente Aranda, Bogotá',
    fallback: [4.6235, -74.1100],
    short: 'San Francisco, Puente Aranda · Estrato 3',
    description: 'Apartamentos y apartaestudios más grandes, con acabados y parqueadero privado.',
    facts: ['36 unidades', '1, 2 y 3 habitaciones', 'Desde 45,11 m²', 'Estrato 3', 'Desde $441.500.000', 'Maqueta virtual 360°'],
    url: 'https://kinku.com.co/es/proyecto-pekin/',
    keyPois: [
      { name: 'Outlet Las Américas', q: 'Outlet Las Américas, Bogotá', fb: [4.6290, -74.1135], box: 0.03 },
      { name: 'C.C. Plaza Central', q: 'Centro Comercial Plaza Central, Bogotá', fb: [4.6328, -74.1160], box: 0.03 },
      { name: 'Corferias', q: 'Corferias, Bogotá', fb: [4.6300, -74.0905], box: 0.06 },
      { name: 'Av. de Las Américas', q: 'Avenida de Las Américas, Bogotá', fb: [4.6270, -74.1120], box: 0.012 }
    ]
  },
  {
    id: 'skala', name: 'Skala', status: 'Lanzamiento', statusKey: 'lanzamiento', tag: 'Sostenible',
    address: null, // [BARRIO O DIRECCIÓN DE SKALA] — cuando se publique, escribirla aquí y poner un fallback
    addressLabel: null, zone: null, fallback: null,
    short: 'Ubicación próximamente · Estrato 3',
    description: 'Apartamentos NO VIS de 2 y 3 habitaciones con piscina, gimnasio, sauna y BBQ.',
    facts: ['NO VIS', '2 y 3 habitaciones', '8 pisos', 'Estrato 3', 'Desde 63,68 m² privados', 'Proyecto sostenible'],
    url: 'https://kinku.com.co/es/proyecto-skala/'
  },
  {
    id: 'kioto', name: 'Kioto', status: 'Entregado', statusKey: 'entregado', tag: 'Entregado',
    address: 'Carrera 48 91-98, Bogotá, Colombia',
    addressLabel: 'Cra. 48 # 91-98',
    zone: 'Barrio La Castellana, Bogotá',
    fallback: [4.6858, -74.0585],
    short: 'La Castellana · Estrato 4',
    description: 'Apartamentos y apartaestudios con acabados de primera calidad.',
    facts: ['Proyecto entregado', 'Estrato 4', 'Apartaestudios y apartamentos', 'La Castellana'],
    url: 'https://kinku.com.co/es/proyecto-kioto/'
  },
  {
    id: 'osaka', name: 'Osaka', status: 'Entregado', statusKey: 'entregado', tag: 'Entregado',
    address: 'Carrera 58B 129A-23, Bogotá, Colombia',
    addressLabel: 'Cra. 58B # 129A-23',
    zone: 'Barrio Ciudad Jardín Norte, Bogotá',
    fallback: [4.7168, -74.0655],
    short: 'Ciudad Jardín Norte · Estrato 4',
    description: 'Apartamentos con acabados ubicados estratégicamente.',
    facts: ['Proyecto entregado', 'Estrato 4', 'Apartamentos', 'Ciudad Jardín Norte'],
    url: 'https://kinku.com.co/es/proyecto-osaka/'
  }
];

KG.DATA.FILTERS = [
  { key: 'todos', label: 'Todos' },
  { key: 'venta', label: 'En venta' },
  { key: 'lanzamiento', label: 'Lanzamiento' },
  { key: 'entregado', label: 'Entregados' }
];

KG.DATA.CATS = {
  transporte: { label: 'Transporte', icon: '🚌', color: '#2563EB', one: 'parada o estación de transporte', many: 'paradas y estaciones de transporte' },
  comercio:   { label: 'Comercio',   icon: '🛍️', color: '#D97706', one: 'centro comercial o supermercado', many: 'centros comerciales y supermercados' },
  educacion:  { label: 'Educación',  icon: '🎓', color: '#7C3AED', one: 'colegio o universidad', many: 'colegios y universidades' },
  parques:    { label: 'Parques',    icon: '🌳', color: '#16A34A', one: 'parque', many: 'parques' },
  salud:      { label: 'Salud',      icon: '🏥', color: '#DC2626', one: 'hospital o clínica', many: 'hospitales y clínicas' }
};

// Inventario de EJEMPLO (datos ficticios para la demo de Métriku).
KG.DATA.METRIKU = [
  { name: 'Oficina en arriendo', zone: 'Usaquén', c: [4.6952, -74.0312], detail: 'Oficina de ejemplo · 85 m² · 2 parqueaderos' },
  { name: 'Bodega en arriendo', zone: 'Puente Aranda', c: [4.6235, -74.1030], detail: 'Bodega de ejemplo · 600 m² · uso industrial' },
  { name: 'Apartamento en venta', zone: 'Chapinero', c: [4.6488, -74.0618], detail: 'Apartamento de ejemplo · 2 habitaciones' },
  { name: 'Local comercial en arriendo', zone: 'Teusaquillo', c: [4.6355, -74.0770], detail: 'Local de ejemplo · 60 m² · primer piso' }
];
