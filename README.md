# Kinku · Mapa de proyectos

Geovisor inmobiliario para la constructora **Kinku** y su inmobiliaria **Métriku**.
Muestra la ubicación, la conectividad y el entorno de cada proyecto.
Prototipo elaborado por **SmartGeo Solutions**.

## Cómo abrirlo

- **Rápido:** doble clic en `index.html`. Se abre en el navegador y funciona sin instalar nada (necesita internet para el mapa y los datos).
- **Recomendado para presentar o compartir:** súbelo a un hosting estático gratuito (Netlify Drop, GitHub Pages o Vercel). Así cada proyecto tiene su propio enlace, por ejemplo `.../index.html#pekin`.
- **Servidor local (opcional):** en esta carpeta, ejecuta `python -m http.server 8000` y abre `http://localhost:8000`.

## Estructura

```
kinku/
├── index.html              Página principal
├── README.md
└── assets/
    ├── css/styles.css      Estilo inspirado en kinku.com.co (blanco, turquesa, Jost)
    ├── img/favicon.svg
    └── js/
        ├── config.js       Correo, WhatsApp, radio, velocidades, mapas base
        ├── data.js         Proyectos, puntos clave, categorías, inventario de ejemplo
        ├── utils.js        Utilidades (distancias, formato, caché, avisos)
        ├── services.js     Nominatim (direcciones) y Overpass (entorno OSM)
        ├── map.js          Mapa 3D (MapLibre): capas, animaciones, recorrido
        ├── intro.js        Bienvenida 3D
        ├── ui.js           Panel, fichas, comparador
        └── app.js          Controlador principal
```

## Pantalla de bienvenida 3D

Al abrir `index.html` arranca una entrada en modo cine sobre un mapa 3D real de Bogotá (MapLibre GL + OpenFreeMap, sin llaves):
1. La ciudad se ve oscura y los edificios crecen del suelo en tonos turquesa según su altura.
2. Cada proyecto Kinku sube como una columna de luz con su etiqueta, y un pulso marca su ubicación en el suelo.
3. La cámara muestra los proyectos en Bogotá y luego aterriza en Pekín, con sus anillos de 500 m y 1 km, y queda girando alrededor.
4. Mientras tanto, el mapa principal carga el entorno por detrás. **Explorar el mapa** se activa cuando la cámara llegó a Pekín y los datos están listos.

Si el equipo no tiene WebGL o el 3D no carga en 9 segundos, aparece un fondo 2D animado con el mismo estilo.
- **Saltar**, **Esc** o **Enter** cierran la bienvenida.
- Se omite con un enlace directo (`#pekin`) o con `index.html?sinintro`.
- Código en `assets/js/intro.js`; estilos al final de `styles.css`.

## Mapa 3D

El mapa principal es 3D (MapLibre GL):
- **Edificios reales de Bogotá en 3D**, coloreados por altura.
- **Columna de luz** sobre cada proyecto, más alta en el proyecto seleccionado, que sube al elegirlo, con un pulso en el suelo.
- **Líneas animadas en arco** hacia los puntos de interés clave y hacia el trayecto del cliente.
- **Barra superior del mapa:**
  - **Noche / Claro / Satélite:** cambia el estilo del mapa.
  - **2D / 3D:** cambia la inclinación.
  - **Girar 360°:** la cámara rota lentamente alrededor del proyecto.
  - **▶ Recorrido:** tour automático por los puntos clave del proyecto (o por lo más cercano de cada categoría) que termina girando sobre el proyecto.
- Arrastrar con clic derecho o Ctrl inclina y rota el mapa. Cualquier interacción detiene el giro o el recorrido.
- Si el mapa base 3D no carga en 12 segundos, se usa el mapa de CARTO como respaldo.

## Funcionalidades

1. **Lista de proyectos** con filtros (Todos, En venta, Lanzamiento, Entregados). Al elegir uno, el mapa vuela a él y abre su ficha.
2. **Ficha:** estado, datos clave, **Ver proyecto**, **WhatsApp** con mensaje prellenado y **Cómo llegar** (Google Maps).
3. **Entorno en 1 km** desde OpenStreetMap: transporte, comercio, educación, parques y salud. Cada categoría tiene interruptor y contador, y la ficha trae un resumen y la **estación de TransMilenio más cercana**.
4. **Círculos de 500 m y 1 km** con el tiempo equivalente a pie.
5. **Puntos de interés clave de Pekín:** Outlet Las Américas, C.C. Plaza Central, Corferias y Av. de Las Américas, con línea, distancia y tiempos estimados.
6. **Calcula tu trayecto:** el cliente escribe su trabajo o universidad y ve la distancia y los tiempos a pie, en bici y en carro, más un enlace a la ruta real en transporte público.
7. **Comparar entornos:** tabla con los conteos de cada proyecto y la estación más cercana.
8. **Ver todos los proyectos:** muestra los proyectos en el mapa y la trayectoria del grupo.
9. **Inventario Métriku (DEMO):** capa con inmuebles de **EJEMPLO** (datos ficticios).
10. **Estilos Noche, Claro y Satélite** (barra superior del mapa) y **enlaces por proyecto** (`#pekin`, `#kioto`, `#osaka`, `#todos`).
11. **Responsive:** en celular el panel queda abajo y se desliza.

## Cómo editar

| Quiero… | Archivo |
|---|---|
| Poner el correo para Nominatim (**obligatorio antes de publicar**) | `config.js` → `contactEmail` |
| Cambiar el WhatsApp | `config.js` → `whatsapp` |
| Cambiar el radio o las velocidades | `config.js` → `envRadius`, `speeds` |
| Agregar o editar un proyecto | `data.js` → `PROJECTS` |
| Ubicar Skala cuando se publique | `data.js` → en `skala`, llenar `address`, `addressLabel`, `zone` y `fallback: [lat, lon]` |
| Cambiar colores o tipografía | `styles.css` → variables en `:root` |
| Estilo inicial del mapa o arrancar en 2D | `config.js` → `mapStyle`, `start3D` |

## Notas sobre los datos

- **Pekín:** dirección tomada de kinku.com.co (Tv. 46 # 5D-07, San Francisco). Si Nominatim no la ubica a nivel de predio, el mapa usa un punto aproximado en el barrio San Francisco y lo marca como **"Ubicación aproximada"**. Para fijarla con exactitud, reemplaza `fallback` en `data.js` por la coordenada real.
- **Kioto y Osaka:** se geocodifican al cargar. Si no hay resultado confiable, se usa la coordenada de respaldo, marcada como aproximada.
- **Skala:** no tiene ubicación pública. Aparece como **"Próximamente"** y no se dibuja en el mapa.
- **Distancias y tiempos:** son en línea recta y **estimados** (a pie 5 km/h, bici 15 km/h, carro 20 km/h).
- **Conteos de entorno:** dependen de lo registrado en OpenStreetMap.
- **Caché:** el entorno se guarda 24 horas en el navegador. Abrir el mapa una vez antes de la reunión hace que cargue rápido después.

## Servicios usados (sin claves de API)

- [MapLibre GL](https://maplibre.org) 4.7.1 con mapas vectoriales de [OpenFreeMap](https://openfreemap.org), sin llave, para el mapa 3D y la bienvenida
- CARTO, como mapa de respaldo. Exige una llave gratuita (`cartoKey` en `config.js`) que puedes restringir por dominio cuando publiques. Datos de © OpenStreetMap.
- Imágenes satelitales Esri World Imagery (con atribución; revisar sus términos para uso comercial)
- Nominatim, con un límite de 1 petición por segundo que el código respeta
- Overpass API, con un servidor de respaldo. Si ninguno responde en 12 segundos, el entorno se consulta en **Nominatim por categorías**: máximo 40 resultados por consulta, y si se llega al tope el conteo se muestra como "40+". La ficha indica qué fuente se usó.
