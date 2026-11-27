# Implementation Plan — Rediseño Visual Evergreen · Kinku Geovisor

> **Reglas de oro**: No tocar ningún archivo `.js`. No renombrar IDs ni clases que el JS referencia. El proyecto permanece 100 % estático. Sin gradientes, sin `box-shadow` en ningún lugar.

---

## Inventario de IDs/clases críticos (el JS los usa — no renombrar, no eliminar)

`#map` `#panel` `#intro` `#introBar` `#introEnter` `#btnCompare` `#btnAll` `#fabWa`  
`#compareDlg` `#filters` `#projectList` `#overview` `#detail` `#mtkToggle` `#mtkList`  
`#peekText` `#handle` `#panelScroll` `#introStatus` `#hudCaption` `#hudCoords`  
`#introSkip` `#introChips` `#intro3d` `#introPins` `.intro-screen` `.intro-content`  
`.intro-stats` `.intro-chips` `.intro-progress` `.pcard` `.chip` `.pthumb` `.pill`  
`.st-venta` `.st-lanzamiento` `.st-entregado` `.switch` `.spin` `#toast` `.panel`  
`.handle` `.bar` `.peek` `.chev` `.intro-bar` `#introBar` `.b3d` `.b3d-tag` `.b3d-stem`  
`.kpoi` `.kpoi-lbl` `.pm` `.pm-label` `.poi` `.dest` `.mtk` `.ring-lbl` `.map-tools`  
`.seg` `.tool` `.cmp` `.mlist` `.kp` `.kp-ic` `.trip` `.trip-grid` `.trip-res`  
`.stats` `.timeline` `.tm` `.cat` `.dot` `.cat-name` `.cats` `.rings` `.facts`  
`.summary` `.d-head` `.d-tags` `.d-desc` `.loc` `.badge` `.actions` `.eyebrow`  
`.h-up` `.hl` `.lead` `.muted` `.small` `.note` `.pinfo` `.plist` `.card`

---

## Tokens del sistema Evergreen (referencia para toda tarea de implementación)

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#edede2` | Fondo de página |
| `--card` | `#fffff3` | Fondo de tarjetas |
| `--black` | `#000000` | Botón primario, titulares H1/H2, barra de anuncio |
| `--ink` | `#333333` | Texto secundario, iconos, cuerpo |
| `--accent` | `#beedc0` | Sage mint — SOLO wash de acento (avatares, tags, halos) |
| `--white` | `#ffffff` | Texto sobre botones oscuros |
| Headline font | `Playfair Display` 600, 54–74 px, line-height 1.4–1.49 | Titulares grandes |
| Body/UI font | `Rubik` 400/500/600/700, 12–30 px | Todo lo demás |

---

## Paso 1 — Variables CSS y fuentes en `styles.css`

**Qué hacer:** Reemplazar el bloque `:root { … }` completo y la carga de fuentes en `index.html`.

### 1a. `index.html` — bloque `<head>`

Reemplazar la línea de Google Fonts (actualmente carga `Jost`) por:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">
```

También cambiar el `<meta name="theme-color" content="#00A389">` por `content="#000000"`.

### 1b. `styles.css` — bloque `:root`

Reemplazar el `:root` actual por:

```css
:root {
  /* Paleta Evergreen */
  --bg:      #edede2;   /* linen canvas — fondo de página */
  --card:    #fffff3;   /* bone card — fondo de tarjetas */
  --black:   #000000;   /* botón primario, titulares, barra de anuncio */
  --ink:     #333333;   /* texto secundario, iconos */
  --accent:  #beedc0;   /* sage mint — solo wash de acento */
  --white:   #ffffff;

  /* Alias necesarios para el CSS existente (el JS no los usa directamente) */
  --teal:      #000000;  /* todos los usos de --teal pasan a negro */
  --teal-2:    #beedc0;
  --teal-d:    #333333;
  --teal-soft: #f0f0e8;
  --teal-line: #d4d4c8;
  --gray:      #666666;
  --line:      #d8d8cc;

  /* Radio, sombra → se elimina la sombra */
  --r:    10px;
  --sh:   none;        /* sin box-shadow — regla Evergreen */
  --sh-s: none;

  /* Topbar, peek */
  --peek: 124px;
  --top:  72px;

  /* Tipografía */
  --font-head: 'Playfair Display', Georgia, serif;
  --font:      'Rubik', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}
```

**Archivos:** `index.html`, `assets/css/styles.css`

**Verificar:** Abrir `index.html` en el navegador (con el servidor local en `python -m http.server 8000` según README). La página debe cargar sin errores JS en la consola. El fondo de la página debe ser `#edede2` (beige cálido) en lugar del verde pálido anterior.

---

## Paso 2 — Topbar: marca y botones

**Qué hacer:** Reescribir la sección `/* ---------- Encabezado ---------- */` y `/* ---------- Botones ---------- */` en `styles.css`. El `<header class="topbar">` en `index.html` conserva todos sus IDs y clases; sólo cambia cómo se ve la letra K del logo.

### 2a. `styles.css` — `.topbar`, `.brand`, `.logo-k`, `.logo-word`, `.title`

```css
.topbar {
  flex: 0 0 auto;
  height: var(--top);
  background: var(--black);   /* barra negra */
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 0 28px;
  z-index: 1100;
  /* sin box-shadow */
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  flex: 0 0 auto;
}
.logo-k {
  width: 36px;
  height: 36px;
  border-radius: 4px;
  background: var(--accent);  /* sage mint */
  color: var(--black);
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 20px;
  font-family: var(--font-head);
  /* sin box-shadow */
}
.logo-word {
  font-family: var(--font-head);
  font-weight: 600;
  font-size: 24px;
  color: var(--white);
  letter-spacing: .5px;
  line-height: 1;
}
.title {
  min-width: 0;
  flex: 1;
  padding-left: 20px;
  border-left: 1px solid rgba(255,255,255,.18);
}
.title h1 {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  font-family: var(--font);
  color: rgba(255,255,255,.85);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.title p {
  margin: 2px 0 0;
  font-size: 12px;
  color: rgba(255,255,255,.5);
}
.top-actions {
  display: flex;
  gap: 10px;
  flex: 0 0 auto;
}
```

### 2b. `styles.css` — botones

Reescribir el bloque completo `/* ---------- Botones ---------- */`:

```css
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  border-radius: 4px;
  padding: 11px 18px;
  font-family: var(--font);
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  text-decoration: none;
  transition: opacity .15s, background .15s;
  line-height: 1.15;
  text-align: center;
  /* sin box-shadow */
}
.btn:active { opacity: .82; }

/* Botón primario negro */
.btn-grad {
  background: var(--black);
  color: var(--white);
}
.btn-grad:hover { background: #222; }

/* Botón outline — sobre la barra negra */
.btn-outline {
  background: transparent;
  color: var(--white);
  border: 1.5px solid rgba(255,255,255,.45);
}
.btn-outline:hover {
  border-color: var(--white);
  background: rgba(255,255,255,.08);
}

/* Botón oscuro (dentro del panel, fondo claro) */
.btn-dark {
  background: var(--black);
  color: var(--white);
}
.btn-dark:hover { background: #222; }

/* Botón suave (sage mint wash) */
.btn-soft {
  background: var(--accent);
  color: var(--black);
}
.btn-soft:hover { opacity: .85; }

.btn-sm { padding: 8px 14px; font-size: 13px; }

.icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: var(--card);
  cursor: pointer;
  font-size: 15px;
  color: var(--ink);
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  /* sin box-shadow */
}
.icon-btn:hover { background: var(--accent); border-color: var(--accent); }
```

**Archivos:** `assets/css/styles.css`

**Verificar:** La barra superior debe ser negra con texto blanco. `Comparar entornos` y `Ver todos los proyectos` deben mostrar los estilos nuevos. No debe haber sombras visibles. No hay errores JS en consola.

---

## Paso 3 — Panel lateral y tipografía del panel

**Qué hacer:** Reescribir las reglas de layout, panel, tipografía y tarjetas manteniendo todos los IDs/clases existentes.

### 3a. Layout y panel

```css
/* ---------- Layout ---------- */
.layout {
  flex: 1;
  display: grid;
  grid-template-columns: 400px 1fr;
  min-height: 0;
  position: relative;
}
#map {
  grid-column: 2;
  grid-row: 1;
  height: 100%;
  background: #d8d4c8;
}
.panel {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--bg);
  border-right: 1px solid var(--line);
  z-index: 900;
  /* sin box-shadow */
}
.handle { display: none; }
.panel-scroll {
  flex: 1;
  overflow: auto;
  padding: 24px 20px 14px;
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;
}
.panel-foot {
  flex: 0 0 auto;
  padding: 10px 20px;
  font-size: 11px;
  color: var(--gray);
  border-top: 1px solid var(--line);
  text-align: center;
  background: var(--bg);
}
.intro { margin-bottom: 18px; }
.intro .h-up { font-size: 28px; }
```

### 3b. Tipografía

Reemplazar el bloque `/* ---------- Tipografía tipo Kinku ---------- */`:

```css
/* ---------- Tipografía Evergreen ---------- */
.eyebrow {
  margin: 0 0 4px;
  color: var(--ink);
  font-family: var(--font);
  font-weight: 600;
  letter-spacing: 2px;
  text-transform: uppercase;
  font-size: 11px;
  opacity: .6;
}
.eyebrow.sm { font-size: 10px; letter-spacing: 1.8px; }

/* Titulares grandes → Playfair Display */
.h-up {
  margin: 0;
  font-family: var(--font-head);
  font-weight: 600;
  letter-spacing: .2px;
  line-height: 1.25;
  color: var(--black);
  /* sin text-transform uppercase — Playfair Display se lee mejor en sentence case */
}

/* El span .hl ya no tiene fondo de color — se usa una línea inferior como acento */
.hl {
  display: inline;
  color: var(--black);
  padding: 0;
  border-radius: 0;
  background: none;
  text-decoration: underline;
  text-decoration-color: var(--accent);
  text-decoration-thickness: 3px;
  text-underline-offset: 4px;
}

.lead {
  margin: 8px 0 0;
  color: var(--ink);
  line-height: 1.6;
  font-size: 14px;
  font-family: var(--font);
}
.muted { color: var(--gray); }
.small { font-size: 13px; line-height: 1.5; margin: 4px 0 0; }
.note  { font-size: 12px; color: var(--gray); line-height: 1.5; margin: 10px 0 0; }
```

**Archivos:** `assets/css/styles.css`

**Verificar:** El encabezado del panel ("Mapa de **proyectos**") debe usar Playfair Display. La barra debajo de la palabra resaltada debe ser verde menta (`#beedc0`). El fondo del panel es `#edede2`. Sin sombras.

---

## Paso 4 — Tarjetas (`.card`, `.pcard`)

**Qué hacer:** Reescribir el bloque `/* ---------- Tarjetas ---------- */`. El fondo cambia de blanco (`#fff`) a `#fffff3`. Sin sombra, borde sutil con radio reducido a 8px para un look más editorial.

```css
/* ---------- Tarjetas ---------- */
.card {
  background: var(--card);        /* #fffff3 */
  border-radius: 8px;
  border: 1px solid var(--line);
  padding: 18px;
  margin-bottom: 14px;
  /* sin box-shadow */
}
.card h3 {
  margin: 0 0 8px;
  font-family: var(--font-head);
  font-size: 18px;
  font-weight: 600;
  color: var(--black);
}
.row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

/* Lista de proyectos */
.plist {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
}
.pcard {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
  background: var(--card);
  border: 1.5px solid var(--line);
  border-radius: 8px;
  padding: 12px;
  cursor: pointer;
  color: inherit;
  transition: border-color .15s, background .15s;
  /* sin box-shadow */
}
.pcard:hover {
  border-color: var(--ink);
  background: #f7f7ea;
}
.pcard.active {
  border-color: var(--black);
  background: var(--card);
  /* sin box-shadow */
}

/* Thumbnail del proyecto — fondo negro, letra sage mint */
.pthumb {
  width: 38px;
  height: 38px;
  border-radius: 6px;
  background: var(--black);
  color: var(--accent);
  display: grid;
  place-items: center;
  font-family: var(--font-head);
  font-weight: 600;
  font-size: 17px;
  flex: 0 0 auto;
}
.pcard.soon .pthumb {
  background: var(--ink);
  color: rgba(255,255,255,.5);
}
.pinfo {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.pinfo b {
  font-size: 14.5px;
  font-weight: 600;
  font-family: var(--font);
  color: var(--black);
}
.pinfo small {
  color: var(--gray);
  font-size: 12.5px;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

**Archivos:** `assets/css/styles.css`

**Verificar:** Las tarjetas de proyectos en el panel deben mostrar fondo `#fffff3`, bordes finos sin sombra. El thumbnail negro con la inicial del proyecto en verde menta. Al seleccionar una tarjeta, el borde se vuelve negro sólido.

---

## Paso 5 — Pills de estado, chips de filtro, badges y tags

**Qué hacer:** Reescribir los bloques de pills/chips. Los colores ahora son: "en venta" = negro, "lanzamiento" = tono medio, "entregado" = accent mint.

```css
/* ---------- Pills de estado ---------- */
.pill {
  display: inline-block;
  font-family: var(--font);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: .8px;
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;
  text-transform: uppercase;
}
.st-venta       { background: var(--black); color: var(--white); }
.st-lanzamiento { background: var(--ink);   color: var(--white); }
.st-entregado   { background: var(--accent); color: var(--black); }
.pill.ghost     { background: transparent; color: var(--ink); border: 1px solid var(--line); }

/* ---------- Chips de filtro ---------- */
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 14px;
}
.chip {
  border: 1.5px solid var(--black);
  background: var(--black);
  color: var(--white);
  border-radius: 999px;
  padding: 6px 15px;
  font-family: var(--font);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background .15s, color .15s;
}
.chip:hover { background: var(--ink); border-color: var(--ink); }
.chip[aria-pressed="true"] {
  background: var(--card);
  color: var(--black);
  border-color: var(--black);
}

/* ---------- Badges ---------- */
.badge {
  display: inline-block;
  font-family: var(--font);
  font-size: 11.5px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 999px;
}
.badge.warn { background: #fff4dd; color: #7a4a00; }
.badge.ok   { background: var(--accent); color: var(--black); }

/* ---------- Tag DEMO / EJEMPLO ---------- */
.tag {
  display: inline-block;
  font-family: var(--font);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .8px;
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--black);
  color: var(--white);
  vertical-align: middle;
}
.tag.ex {
  background: var(--accent);
  color: var(--black);
}
```

**Archivos:** `assets/css/styles.css`

**Verificar:** Los filtros de la parte superior del panel deben mostrar fondo negro/texto blanco. El chip activo muestra fondo card/texto negro. Las pills `En venta` son negras, `Entregado` es mint.

---

## Paso 6 — Ficha de proyecto (detail) y sección de entorno

**Qué hacer:** Reescribir los bloques de ficha (`.d-head`, `.facts`, `.actions`, `.summary`, `.loc`, `.stats`, `.timeline`, `.kp`, `.trip`). El objetivo es remover sombras y adaptar colores.

```css
/* ---------- Ficha ---------- */
.d-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.d-head .h-up { font-size: 26px; }
.d-tags { display: flex; gap: 6px; flex-wrap: wrap; margin: 8px 0 10px; }
.d-desc { margin: 0 0 10px; color: var(--ink); line-height: 1.5; font-size: 14px; }

.loc { display: flex; gap: 8px; font-size: 14px; line-height: 1.45; margin-bottom: 8px; }
.loc-ic { color: var(--ink); flex: 0 0 auto; }

/* Grid de datos clave — reemplaza el borde left turquesa por acento mint */
.facts {
  list-style: none;
  padding: 0;
  margin: 12px 0 16px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.facts li {
  background: var(--bg);
  border-radius: 6px;
  padding: 9px 10px;
  font-family: var(--font);
  font-size: 13px;
  line-height: 1.35;
  border-left: 3px solid var(--accent);
  /* sin box-shadow */
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.actions .btn { font-size: 13.5px; padding: 11px 10px; }
.actions .full { grid-column: 1 / -1; }

/* ---------- Resumen de entorno ---------- */
.summary {
  background: var(--accent);
  border-radius: 6px;
  padding: 11px 13px;
  font-family: var(--font);
  font-size: 14px;
  line-height: 1.5;
  margin: 0 0 12px;
  color: var(--black);
  /* sin box-shadow */
}
.summary.err {
  background: #fde8e8;
  color: #7a1f1f;
}

/* TransMilenio más cercano */
.tm {
  display: flex;
  gap: 10px;
  align-items: center;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 9px 12px;
  margin: 0 0 12px;
  font-size: 13.5px;
}

/* Categorías de entorno */
.cats { display: grid; }
.cat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 2px;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
}
.cat:last-child { border-bottom: 0; }
.dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--card);
  border: 2px solid var(--c);
  font-size: 14px;
  flex: 0 0 auto;
}
.cat-name { flex: 1; font-size: 14px; }
.cat-name b { font-weight: 600; }

.rings {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  font-size: 12.5px;
  color: var(--gray);
  margin-top: 12px;
}
.rings span { display: flex; align-items: center; gap: 6px; }
.rings i {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px dashed var(--ink);
  display: inline-block;
}

/* ---------- Puntos clave ---------- */
.kp { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.kp li { display: flex; gap: 10px; align-items: flex-start; }
.kp-ic {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--black);
  color: var(--accent);
  display: grid;
  place-items: center;
  font-size: 13px;
  flex: 0 0 auto;
}
.kp b { font-size: 14px; font-weight: 600; display: block; }
.kp small { font-size: 12.5px; color: var(--gray); line-height: 1.45; }

/* ---------- Trayecto ---------- */
.trip { display: flex; gap: 8px; margin-top: 10px; }
.trip input {
  flex: 1;
  min-width: 0;
  border: 1.5px solid var(--line);
  border-radius: 6px;
  padding: 10px 12px;
  font-family: var(--font);
  font-size: 14px;
  outline: none;
  background: var(--card);
  color: var(--black);
}
.trip input:focus {
  border-color: var(--black);
  /* sin box-shadow */
}
.trip-res { margin-top: 12px; font-size: 14px; line-height: 1.5; }
.trip-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 10px 0;
}
.trip-grid div {
  background: var(--bg);
  border-radius: 6px;
  padding: 9px;
  text-align: center;
}
.trip-grid b { display: block; font-size: 16px; font-weight: 700; color: var(--black); line-height: 1.1; }
.trip-grid span { font-size: 11.5px; color: var(--gray); }

/* ---------- Estadísticas (overview) ---------- */
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 10px 0 14px;
}
.stats div {
  background: var(--accent);
  border-radius: 6px;
  padding: 12px 6px;
  text-align: center;
}
.stats b { display: block; font-size: 26px; font-weight: 700; color: var(--black); line-height: 1.1; }
.stats span { font-size: 11.5px; color: var(--black); font-weight: 500; opacity: .7; }

/* ---------- Timeline ---------- */
.timeline {
  list-style: none;
  margin: 0;
  padding: 0 0 0 14px;
  border-left: 2px solid var(--line);
  display: grid;
  gap: 12px;
}
.timeline li { position: relative; font-size: 14px; line-height: 1.4; }
.timeline li::before {
  content: "";
  position: absolute;
  left: -21px;
  top: 4px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--black);
  border: 2px solid var(--bg);
}
.timeline li.soon::before { background: var(--ink); }
.timeline small { display: block; color: var(--gray); font-size: 12px; }
```

**Archivos:** `assets/css/styles.css`

**Verificar:** La ficha del proyecto Pekín debe mostrar: resumen de entorno en fondo mint (`#beedc0`), datos clave con borde izquierdo mint, timeline con puntos negros. Sin ninguna sombra visible. Los inputs de trayecto tienen borde gris y fondo `#fffff3`.

---

## Paso 7 — Switch, Métriku, spinner y toast

**Qué hacer:** Adaptar los colores del switch, lista de Métriku, spinner y toast para que usen los tokens Evergreen.

```css
/* ---------- Switch ---------- */
.switch { position: relative; display: inline-block; width: 42px; height: 24px; flex: 0 0 auto; cursor: pointer; }
.switch input { opacity: 0; width: 0; height: 0; position: absolute; }
.switch span { position: absolute; inset: 0; background: #ccc; border-radius: 24px; transition: .2s; }
.switch span::before {
  content: "";
  position: absolute;
  width: 18px;
  height: 18px;
  left: 3px;
  top: 3px;
  background: var(--white);
  border-radius: 50%;
  transition: .2s;
  /* sin box-shadow */
}
.switch input:checked + span { background: var(--black); }
.switch input:checked + span::before { transform: translateX(18px); }
.switch input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }

/* ---------- Métriku ---------- */
.mlist {
  list-style: none;
  padding: 0;
  margin: 12px 0 0;
  display: none;
  gap: 6px;
}
.mlist.on { display: grid; }
.mlist button {
  width: 100%;
  text-align: left;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 9px 11px;
  font-family: var(--font);
  font-size: 13px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  color: inherit;
}
.mlist button:hover { border-color: var(--black); background: var(--card); }

/* ---------- Spinner ---------- */
.spin {
  display: inline-block;
  width: 13px;
  height: 13px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: sp .8s linear infinite;
  vertical-align: -2px;
  margin-right: 6px;
  opacity: .6;
}
@keyframes sp { to { transform: rotate(360deg); } }

/* ---------- Toast ---------- */
#toast {
  position: fixed;
  left: 50%;
  top: calc(var(--top) + 12px);
  transform: translate(-50%, -16px);
  background: var(--black);
  color: var(--white);
  padding: 12px 18px;
  border-radius: 6px;
  font-family: var(--font);
  font-size: 14px;
  max-width: min(92vw, 480px);
  opacity: 0;
  pointer-events: none;
  transition: .25s;
  z-index: 3000;
  line-height: 1.4;
  /* sin box-shadow */
}
#toast.show  { opacity: 1; transform: translate(-50%, 0); }
#toast.warn  { background: #7a4b00; }
#toast.ok    { background: var(--ink); }
```

**Archivos:** `assets/css/styles.css`

**Verificar:** Activar el toggle de Métriku: el switch debe volverse negro al activarse. La lista de inmuebles aparece con fondo `#edede2` y borde gris.

---

## Paso 8 — FAB de WhatsApp y diálogo comparar

**Qué hacer:** Reescribir `.fab-wa` y el bloque del diálogo `.dlg`. El FAB pasa a ser negro sólido con icono mint; el diálogo usa fondo card y sin sombra en sus celdas internas.

```css
/* ---------- WhatsApp flotante ---------- */
.fab-wa {
  position: absolute;
  right: 22px;
  bottom: 30px;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background: var(--black);
  color: var(--accent);
  display: grid;
  place-items: center;
  z-index: 950;
  transition: opacity .2s;
  /* sin box-shadow */
}
.fab-wa:hover { opacity: .82; }

/* ---------- Diálogo comparar ---------- */
.dlg {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 24px;
  width: min(860px, 94vw);
  max-height: 88vh;
  font-family: var(--font);
  color: var(--black);
  background: var(--card);
  /* sin box-shadow */
}
.dlg::backdrop { background: rgba(0,0,0,.45); }
.dlg-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}
.dlg-head .h-up { font-size: 22px; }
.dlg-body { overflow: auto; }

/* Tabla comparativa */
.cmp {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font);
  font-size: 14px;
  min-width: 620px;
}
.cmp th, .cmp td {
  padding: 10px 8px;
  text-align: center;
  border-bottom: 1px solid var(--line);
}
.cmp th {
  font-weight: 600;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: .8px;
  color: var(--gray);
}
.cmp td:first-child, .cmp th:first-child { text-align: left; }
.cmp td.best { color: var(--black); font-weight: 700; }
.cmp td.best::after { content: " ★"; font-size: 11px; }
.cmp .pn { font-weight: 600; }
```

**Archivos:** `assets/css/styles.css`

**Verificar:** Hacer clic en "Comparar entornos". El diálogo debe abrirse con fondo `#fffff3`, sin sombra. El FAB de WhatsApp debe ser negro con el icono en verde menta.

---

## Paso 9 — Mapa: herramientas y marcadores

**Qué hacer:** Reescribir los bloques de mapa (`.map-tools`, `.pm`, `.poi`, `.ring-lbl`, `.kpoi`, `.dest`, `.mtk`). Los colores del mapa siguen siendo oscuros en modo noche; en modo claro/satélite las herramientas usan el fondo `var(--card)`.

```css
/* ---------- Herramientas del mapa ---------- */
.map-tools {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 5;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  max-width: calc(100% - 70px);
}
.map-tools .seg {
  display: flex;
  background: rgba(255,255,255,.95);
  border-radius: 6px;
  padding: 3px;
  /* sin box-shadow */
}
.map-tools .seg button {
  border: 0;
  background: transparent;
  padding: 7px 12px;
  border-radius: 4px;
  font-family: var(--font);
  font-weight: 500;
  font-size: 13px;
  color: var(--gray);
  cursor: pointer;
}
.map-tools .seg button[aria-pressed="true"] {
  background: var(--black);
  color: var(--white);
}
.map-tools .tool {
  border: 0;
  background: rgba(255,255,255,.95);
  color: var(--black);
  padding: 9px 13px;
  border-radius: 6px;
  font-family: var(--font);
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: background .15s;
  /* sin box-shadow */
}
.map-tools .tool:hover { background: #fff; }
.map-tools .tool.hl { background: var(--black); color: var(--white); }
.map-tools .tool.on { background: var(--black); color: var(--accent); outline: 2px solid var(--accent); outline-offset: 1px; }

/* Modo noche: herramientas con fondo oscuro */
#map[data-theme="dark"] .map-tools .seg,
#map[data-theme="dark"] .map-tools .tool:not(.hl):not(.on) {
  background: rgba(10,10,10,.88);
  color: #d4f4e8;
  border: 1px solid rgba(190,237,192,.2);
}
#map[data-theme="dark"] .map-tools .seg button { color: #a0c8b8; }
#map[data-theme="dark"] .map-tools .seg button[aria-pressed="true"] { background: #fff; color: #000; }

/* ---------- Marcadores de proyecto ---------- */
.pm { position: relative; width: 40px; height: 50px; }
.pm svg { display: block; transition: transform .2s; transform-origin: 50% 100%; }
.pm.active svg { transform: scale(1.22); }
.pm-label {
  position: absolute;
  top: 53px;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  background: var(--card);
  border-radius: 999px;
  padding: 3px 4px 3px 10px;
  font-family: var(--font);
  font-weight: 600;
  font-size: 12px;
  color: var(--black);
  display: flex;
  align-items: center;
  gap: 6px;
  /* sin box-shadow */
}
.pm-label b {
  font-size: 9px;
  padding: 2px 7px;
  border-radius: 999px;
  letter-spacing: .3px;
  font-weight: 600;
}

/* POI en el mapa */
.poi {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--card);
  border: 2px solid;
  display: grid;
  place-items: center;
  font-size: 13px;
  /* sin box-shadow */
}
.poi.tm { width: 30px; height: 30px; outline: 3px solid rgba(0,0,0,.12); }

.ring-lbl {
  white-space: nowrap;
  background: var(--black);
  color: var(--white);
  font-family: var(--font);
  font-weight: 500;
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 999px;
}
.kpoi {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--black);
  color: var(--accent);
  border: 2.5px solid var(--card);
  display: grid;
  place-items: center;
  font-size: 14px;
  /* sin box-shadow */
}
.kpoi-lbl {
  position: absolute;
  left: 34px;
  top: 5px;
  white-space: nowrap;
  background: var(--card);
  color: var(--black);
  font-family: var(--font);
  font-weight: 600;
  font-size: 12px;
  padding: 3px 9px;
  border-radius: 999px;
  /* sin box-shadow */
}
.dest {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--card);
  border: 3px solid var(--black);
  display: grid;
  place-items: center;
  font-size: 15px;
  /* sin box-shadow */
}
.mtk {
  position: relative;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: var(--ink);
  color: var(--white);
  display: grid;
  place-items: center;
  font-family: var(--font);
  font-weight: 700;
  font-size: 14px;
  border: 2px solid var(--card);
  /* sin box-shadow */
}
.mtk em {
  position: absolute;
  top: -10px;
  left: 50%;
  transform: translateX(-50%);
  font-family: var(--font);
  font-size: 8.5px;
  font-style: normal;
  font-weight: 700;
  background: var(--accent);
  color: var(--black);
  padding: 1px 5px;
  border-radius: 4px;
  letter-spacing: .3px;
}

/* Modo noche para etiquetas */
#map[data-theme="dark"] .ring-lbl { background: rgba(0,0,0,.8); border: 1px solid rgba(190,237,192,.4); color: #e8fff0; }
#map[data-theme="dark"] .pm-label { background: rgba(0,0,0,.85); color: #fff; border: 1px solid rgba(190,237,192,.35); }
#map[data-theme="dark"] .kpoi-lbl { background: rgba(0,0,0,.85); color: #beedc0; border: 1px solid rgba(190,237,192,.4); }
#map[data-theme="dark"] .kpoi { background: var(--accent); color: var(--black); }
#map[data-theme="dark"] .poi { background: #0e1a16; }

/* Popups MapLibre */
.kg-pop .maplibregl-popup-content {
  border-radius: 10px;
  padding: 14px 16px;
  font-family: var(--font);
  background: var(--card);
  color: var(--black);
  /* sin box-shadow */
}
.kg-pop .maplibregl-popup-close-button { font-size: 17px; padding: 2px 8px; color: var(--gray); }
.maplibregl-ctrl-group { border-radius: 6px !important; }
.maplibregl-ctrl-attrib { font-family: var(--font); }

/* Pop HTML antiguo (por si acaso) */
.pop h4 { margin: 8px 0 3px; font-family: var(--font-head); font-size: 17px; font-weight: 600; letter-spacing: .2px; }
.pop p  { margin: 3px 0; font-size: 13px; color: var(--ink); line-height: 1.4; }
.pop-actions { display: flex; gap: 6px; margin-top: 10px; }
.pop-actions a {
  flex: 1;
  text-align: center;
  text-decoration: none;
  font-family: var(--font);
  font-weight: 600;
  font-size: 13px;
  padding: 8px 6px;
  border-radius: 6px;
  background: var(--black);
  color: var(--white) !important;
}
.pop-actions a.dark { background: var(--ink); }
```

**Archivos:** `assets/css/styles.css`

**Verificar:** Seleccionar el proyecto Pekín en el mapa. El marcador debe escalar al activarse. Las etiquetas de los anillos (500 m / 1 km) deben aparecer con fondo negro y texto blanco. Los POI de entorno mantienen su color de categoría en el borde. No hay sombras.

---

## Paso 10 — Pantalla de bienvenida (intro)

**Qué hacer:** La intro tiene su propio universo visual (fondo negro de cine, texto blanco, turquesa) definido en la última sección de `styles.css`. Los ajustes son mínimos porque el JS la gestiona completamente. Solo se cambian:

1. El color del botón `.intro-enter` (de gradiente turquesa a negro sólido).
2. La barra de progreso `#introBar` (de turquesa a mint).
3. El `.intro-logo` conserva su fondo blanco pero pierde el `box-shadow`.
4. Las `.intro-stats div` y `.intro-chips li` pierden sus `box-shadow` explícitos (ya tienen `backdrop-filter`).
5. El `.intro-enter.ready` animation `pulse` se reescribe sin `box-shadow`.

Cambios concretos en el bloque de intro de `styles.css`:

```css
/* Reemplazar solo estas reglas dentro del bloque intro existente */

/* Botón de entrada */
.intro-enter { font-size: 16px; padding: 14px 28px; border-radius: 6px; }
.intro-enter:disabled { opacity: .35; cursor: default; filter: grayscale(.5); }
/* Sin animación pulse con box-shadow — se reemplaza por opacidad */
.intro-enter.ready { animation: introReady 2s ease-in-out infinite; }
@keyframes introReady {
  0%, 100% { opacity: 1; }
  50% { opacity: .78; }
}
.intro-enter:focus { outline: 3px solid var(--accent); outline-offset: 3px; }

/* Barra de progreso: color mint */
.intro-progress i {
  display: block;
  height: 100%;
  width: 0;
  border-radius: 5px;
  background: var(--accent);   /* #beedc0 */
  transition: width .5s ease;
  /* sin box-shadow glow */
}

/* Logo sin sombra */
.intro-logo {
  background: rgba(255,255,255,.97);
  border-radius: 14px;
  padding: 14px 22px;
  margin-bottom: 24px;
  /* sin box-shadow */
}

/* Skip button */
.intro-skip {
  position: absolute;
  top: 18px;
  right: 20px;
  z-index: 3;
  border: 1px solid rgba(255,255,255,.18);
  background: rgba(10,10,10,.55);
  color: rgba(255,255,255,.75);
  font-family: var(--font);
  font-size: 13px;
  font-weight: 500;
  padding: 8px 15px;
  border-radius: 999px;
  cursor: pointer;
  backdrop-filter: blur(6px);
}
.intro-skip:hover { color: #fff; border-color: rgba(190,237,192,.6); }
```

**Importante:** no tocar las secciones `.intro-screen`, `.intro-bg`, `.radar`, `.intro-scrim`, `.intro-hud`, `.b3d`, ni las animaciones `gridDrift`, `ring`, `pinDrop`, `rec`. Esas son controladas por `intro.js`.

**Archivos:** `assets/css/styles.css`

**Verificar:** Al abrir `index.html` sin `?sinintro`, la bienvenida muestra la barra de progreso con color `#beedc0`. El botón "Explorar el mapa" es negro sólido cuando se activa. No hay halos de box-shadow.

---

## Paso 11 — Responsive (celular ≤ 820px)

**Qué hacer:** Reescribir el bloque `@media (max-width:820px)` para adaptar los cambios de Evergreen al panel deslizable inferior en móvil.

```css
@media (max-width: 820px) {
  :root { --top: 60px; }

  .topbar { padding: 0 14px; gap: 8px; }
  .title  { display: none; }
  .logo-k { width: 32px; height: 32px; font-size: 17px; }
  .logo-word { font-size: 21px; }
  .top-actions { margin-left: auto; gap: 6px; }
  .top-actions .btn { padding: 8px 11px; font-size: 13px; }
  .long { display: none; }

  .layout { display: block; }
  #map { position: absolute; inset: 0; }

  /* Panel deslizable inferior — handle y fondo */
  .panel {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    height: 62%;
    border-radius: 16px 16px 0 0;
    border-right: 0;
    background: var(--bg);
    transform: translateY(calc(100% - var(--peek)));
    transition: transform .3s ease;
    padding-bottom: env(safe-area-inset-bottom);
    /* sin box-shadow */
  }
  .panel.open { transform: none; }

  .handle {
    display: block;
    flex: 0 0 auto;
    padding: 8px 18px 12px;
    cursor: pointer;
    touch-action: none;
    user-select: none;
    background: var(--card);
    border-radius: 16px 16px 0 0;
    border-bottom: 1px solid var(--line);
  }
  .handle .bar {
    width: 44px;
    height: 4px;
    border-radius: 4px;
    background: var(--line);
    margin: 0 auto 10px;
  }
  .peek {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .peek b { font-size: 15px; font-weight: 600; color: var(--black); }
  .peek small { display: block; color: var(--gray); font-size: 12.5px; margin-top: 1px; }
  .peek .chev { transition: transform .3s; color: var(--ink); font-size: 18px; }
  .panel.open .peek .chev { transform: rotate(180deg); }

  .panel-scroll { padding-top: 14px; }
  .intro { display: none; }
  .facts { grid-template-columns: 1fr; }
  .fab-wa { display: none; }
  .dlg { padding: 16px; width: 96vw; }

  .map-tools { top: 10px; left: 10px; gap: 6px; }
  .map-tools .seg button { padding: 6px 9px; font-size: 12px; }
  .map-tools .tool { padding: 7px 10px; font-size: 12px; }
  .map-tools .tool span { display: none; }
  .map-tools .tool.hl span { display: inline; }
}
```

**Archivos:** `assets/css/styles.css`

**Verificar:** Redimensionar el navegador a 390 px de ancho. El panel debe deslizarse desde abajo, mostrarse con esquinas redondeadas sobre el mapa. La topbar es negra, compacta y sin título. No hay sombra en el panel.

---

## Paso 12 — Eliminar sombras residuales y limpiar propiedades huérfanas

**Qué hacer:** Búsqueda sistemática en `styles.css` de cualquier `box-shadow` o `filter:brightness` que haya quedado de la pasada anterior y eliminarlo o reemplazarlo por la regla Evergreen correspondiente.

Búsqueda de patrones a eliminar/reemplazar:
- `box-shadow:` → borrar el valor y dejar `/* sin sombra */` o quitar la propiedad.
- `background:var(--grad)` fuera de la intro → reemplazar por `background: var(--black)`.
- `filter:brightness` en botones → reemplazar por `opacity: .85`.
- `--grad` en `:root` → quitar la variable (ya no se usa fuera de la intro; dentro de la intro, `var(--grad)` puede conservarse para la animación de la barra y el `btn-grad` del intro-enter).
- `color:var(--teal)` o `color:var(--teal-d)` fuera del código de intro → reemplazar por `color: var(--black)` o `color: var(--ink)`.
- `border-color:var(--teal)` → reemplazar por `border-color: var(--black)` o `var(--line)`.
- `background:var(--teal-soft)` como fondo de tarjeta/panel → reemplazar por `var(--bg)` o `var(--card)`.

**Archivos:** `assets/css/styles.css`

**Verificar:** Buscar manualmente `box-shadow` en el CSS final: solo debe aparecer dentro del bloque de intro (`.intro-logo`, `.b3d-tag`, `.b3d.main`) y en ningún otro lugar fuera de él. El proyecto sigue cargando sin errores JS.

---

## Paso 13 — Intro: ajuste de `.hl` dentro de la intro

**Qué hacer:** Dentro de `.intro-screen` el `.hl` del título (`.intro-title .hl`) tiene su propio estilo con gradiente y `box-shadow` explícito. Reescribirlo para usar solo el background de la intro, sin `box-shadow`:

```css
/* Solo dentro de .intro-screen */
.intro-title .hl {
  display: inline-block;
  padding: 0 10px;
  border-radius: 6px;
  background: var(--accent);    /* #beedc0 sobre fondo negro → contraste suficiente */
  color: var(--black);
  text-decoration: none;         /* cancela la regla general de .hl */
  /* sin box-shadow */
}
```

Y en el `.intro-logo`:
```css
.intro-logo {
  background: rgba(255,255,255,.97);
  border-radius: 14px;
  padding: 14px 22px;
  margin-bottom: 24px;
  /* sin box-shadow */
}
.intro-content > .intro-logo {
  scale: .9;
  filter: blur(8px);
}
.intro-content > .intro-logo.show {
  scale: 1;
  filter: none;
  transition: opacity 1s ease, scale 1.3s cubic-bezier(.2,.8,.2,1), filter 1s ease, translate 1s ease;
}
```

**Archivos:** `assets/css/styles.css`

**Verificar:** En la pantalla de bienvenida, la palabra "vende" en el titular debe aparecer con fondo mint sobre el fondo oscuro. El logo Kinku aparece limpio sin ninguna sombra de luz.

---

## Notas de implementación para el coding agent

1. **Orden de ejecución:** los pasos 1 → 13 son secuenciales porque cada uno depende de los tokens del paso 1. No ejecutar en paralelo.
2. **El JS no se toca:** todos los IDs y clases listados al inicio del plan deben existir en el HTML exactamente como están.
3. **`--grad` en la intro:** la variable `--grad` puede mantenerse en `:root` como `--grad: linear-gradient(135deg,#000 0%,#333 100%)` para que el `intro-enter` y el respaldo 2D sigan funcionando. Las columnas de luz 3D las gestiona `intro.js` directamente con cadenas de color, no con variables CSS.
4. **Verificación final:** abrir `index.html?sinintro` para ver el mapa directo y revisar que el panel, las tarjetas y los botones tengan el estilo Evergreen. Luego abrir sin parámetros para verificar la intro. Abrir en DevTools con viewport de 390 px para verificar el móvil.
5. **Sin archivos nuevos:** todo el trabajo va en `index.html` (sólo la línea de fonts y theme-color) y `assets/css/styles.css` (reescritura de reglas existentes).
