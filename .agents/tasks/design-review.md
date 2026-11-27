# Revisión de diseño visual — Sistema Evergreen

Revisión de los archivos `index.html` y `assets/css/styles.css` contra los criterios obligatorios y deseables del rediseño Evergreen. Los archivos `.js` no fueron modificados (todos muestran fecha 23/11/2026 09:09; `styles.css` e `index.html` tienen fechas 10:54 y 10:52 respectivamente).

**Verdict**: CHANGES_REQUESTED

---

## Resumen de criterios

### Obligatorios — resultado por criterio

| # | Criterio | Resultado |
|---|----------|-----------|
| 1 | `index.html` importa Playfair Display desde Google Fonts | ✅ PASA |
| 2 | `styles.css` sin ningún `box-shadow` | ✅ PASA |
| 3 | `styles.css` sin gradientes (`linear-gradient`, `radial-gradient`, `conic-gradient`) | ❌ FALLA |
| 4 | `:root` define `--color-bg`, `--color-card`, `--color-black`, `--color-mint`, `--radius-btn`, `--radius-card`, `--radius-chip` | ❌ FALLA |
| 5 | Todos los IDs requeridos presentes en el HTML | ✅ PASA |
| 6 | `body` usa `font-family: 'Rubik', sans-serif` | ✅ PASA |
| 7 | `.intro-title` y títulos de panel usan Playfair Display | ❌ FALLA (`.intro-title` parcial) |
| 8 | Ningún archivo `.js` fue modificado | ✅ PASA |
| 9 | `#introEnter` tiene fondo negro y color blanco | ✅ PASA |
| 10 | `#intro` tiene fondo claro (`#edede2`), no oscuro | ❌ FALLA |

### Deseables — resultado

| Criterio | Resultado |
|----------|-----------|
| Panel usa fondo `#fffff3` | ✅ PASA (`--card: #fffff3`) |
| Chips usan `#beedc0` o negro | ⚠️ PARCIAL (chips activos usan `--card` blanco hueso, inactivos negro) |
| Sin colores fuera de paleta Evergreen | ⚠️ MENOR (`.badge.warn: #fff4dd/#7a4a00` y `#toast.warn: #7a4b00` fuera de paleta) |

---

## Hallazgos detallados

### Criterio 3 — Gradientes presentes en `styles.css` ❌ BLOQUEANTE

El archivo contiene múltiples gradientes activos (no comentados):

```css
/* Línea 37 — variable en :root */
--grad: linear-gradient(135deg, #000 0%, #333 100%);

/* Líneas 934-935 — fondo de cuadrícula de intro */
background-image:
  linear-gradient(rgba(192,191,181,.12) 1px, transparent 1px),
  linear-gradient(90deg, rgba(192,191,181,.12) 1px, transparent 1px);
-webkit-mask-image: radial-gradient(circle at 65% 45%, #000 0%, transparent 70%);
mask-image: radial-gradient(circle at 65% 45%, #000 0%, transparent 70%);

/* Líneas 968-970 — scrim de intro */
background:
  linear-gradient(90deg, rgba(3,12,10,.94) ...),
  linear-gradient(0deg, rgba(3,12,10,.7) ...),
  radial-gradient(120% 90% at 70% 50%, ...);

/* Línea 1152 — tallo de etiqueta 3D */
background: linear-gradient(var(--accent), rgba(190,237,192,0));

/* Línea 1158 — scrim mobile */
linear-gradient(0deg, rgba(3,12,10,.96) ...);
```

Todos estos gradientes pertenecen a la pantalla de intro (`#intro` / `.intro-screen`). El criterio no hace excepción para la intro: dice "NO contiene gradientes". Si la intención del diseño es permitirlos dentro de la pantalla de bienvenida oscura, el criterio debería aclararlo explícitamente.

**Acción requerida**: Eliminar o reemplazar todos los gradientes. Para la cuadrícula (`intro-grid`) puede usarse un patrón SVG o `background-color` plano. Para los scrims (`intro-scrim`) puede usarse una capa con `opacity` y `background` sólido semi-transparente en lugar de múltiples gradientes apilados. Alternativamente, el criterio puede actualizarse para exceptuar explícitamente los elementos dentro de `.intro-screen`.

### Criterio 4 — Variables de `:root` con nombres incorrectos ❌ BLOQUEANTE

El criterio exige estas variables exactas:
`--color-bg`, `--color-card`, `--color-black`, `--color-mint`, `--radius-btn`, `--radius-card`, `--radius-chip`

El `:root` actual define:
```css
--bg:     #edede2;
--card:   #fffff3;
--black:  #000000;
--accent: #beedc0;
--r:      10px;        /* un único radio, no tres separados */
--sh:     none;
--sh-s:   none;
```

Los nombres difieren del contrato esperado. No hay `--color-*` ni `--radius-*` con sufijo descriptivo. Esto rompe cualquier código externo o documentación que referencie los nombres canónicos del sistema de diseño.

**Acción requerida**: Agregar (o renombrar) las variables al `:root` con los nombres exactos especificados. Los alias actuales (`--bg`, `--card`, etc.) pueden conservarse como referencias internas, pero las variables canónicas deben estar presentes:

```css
--color-bg:    #edede2;
--color-card:  #fffff3;
--color-black: #000000;
--color-mint:  #beedc0;
--radius-btn:  40px;
--radius-card: 8px;
--radius-chip: 999px;
```

### Criterio 7 — `.intro-title` no hereda Playfair Display ❌ BLOQUEANTE

`.h-up` sí usa `font-family: var(--font-head)` (Playfair Display) y está aplicado en los títulos del panel. Sin embargo, `.intro-title` tiene su propia regla CSS que no incluye `font-family`:

```css
.intro-title {
  margin: 0;
  font-weight: 600;
  font-size: clamp(30px, 4.6vw, 54px);
  line-height: 1.1;
  color: #fff;
  /* ← sin font-family, hereda de body → Rubik */
}
```

Como `body { font-family: var(--font) }` (Rubik), `.intro-title` renderiza en Rubik, no en Playfair Display. El elemento no extiende ni aplica `.h-up`.

**Acción requerida**: Agregar `font-family: var(--font-head);` a la regla `.intro-title` en el CSS.

### Criterio 10 — `#intro` tiene fondo oscuro, no `#edede2` ❌ BLOQUEANTE

El elemento `<section id="intro" class="intro-screen">` recibe su fondo de `.intro-screen`:

```css
.intro-screen {
  background: #04100D;  /* verde muy oscuro, casi negro */
  color: #fff;
}
```

El criterio exige fondo claro `#edede2`. La pantalla de intro es intencionalmente oscura para el efecto cinematográfico de bienvenida; existe una tensión directa entre el criterio y el diseño implementado.

**Interpretación**: Si el criterio se refiere al fondo visible del sitio una vez que el usuario entra (el `body` y el panel lateral), ese fondo sí usa `--bg: #edede2`. El `body` tiene `background: var(--bg)` y el `.panel` hereda `background: var(--bg)`. En ese sentido el fondo principal es claro.

Si el criterio se refiere literalmente al elemento `#intro` (la pantalla de bienvenida), entonces falla porque su diseño es de fondo oscuro por decisión deliberada del rediseño.

**Acción requerida**: Aclarar si el criterio aplica a `#intro` como pantalla de bienvenida o al fondo del layout principal. Si aplica a la bienvenida, cambiar `background: #04100D` a `#edede2` en `.intro-screen` (lo que rompería el diseño cinematográfico). Si aplica al fondo general, el criterio pasa.

---

## Criterios que pasan — justificación

**Criterio 1 — Playfair Display importado**: La línea 12 del `index.html` importa explícitamente `family=Playfair+Display:wght@600;700` desde `fonts.googleapis.com`. ✅

**Criterio 2 — Sin box-shadow**: Búsqueda exhaustiva en `styles.css` no encontró ninguna ocurrencia de `box-shadow`. Las variables `--sh` y `--sh-s` están definidas como `none` y no se usan en propiedades reales. ✅

**Criterio 5 — IDs requeridos**: Todos los IDs verificados en el HTML:
`#map` ✅, `#panel` ✅, `#intro` ✅, `#introBar` ✅, `#introEnter` ✅, `#btnCompare` ✅, `#btnAll` ✅, `#fabWa` ✅, `#compareDlg` ✅, `#filters` ✅, `#projectList` ✅, `#overview` ✅, `#detail` ✅, `#mtkToggle` ✅, `#mtkList` ✅, `#peekText` ✅, `#handle` ✅

**Criterio 6 — body usa Rubik**: `body { font-family: var(--font) }` y `--font: 'Rubik', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`. ✅

**Criterio 7 (parcial) — Títulos de panel usan Playfair**: `.h-up { font-family: var(--font-head) }` aplica a todos los `<h2 class="h-up">` del panel, el diálogo de comparación y la ficha de proyecto. `.card h3 { font-family: var(--font-head) }` también. Solo falla `.intro-title`. ✅ para panel, ❌ para intro.

**Criterio 8 — JS sin modificar**: Todos los archivos en `assets/js/` tienen fecha de modificación 23/11/2026 09:09. `styles.css` tiene 10:54 e `index.html` tiene 10:52. Los JS son anteriores al rediseño y no fueron tocados. ✅

**Criterio 9 — `#introEnter` negro/blanco**: El elemento tiene clases `btn btn-grad`. La regla `.btn-grad { background: var(--black); color: var(--white); }` resuelve a `background: #000000; color: #ffffff`. ✅

---

## Deseables — detalle

**Panel fondo `#fffff3`**: `--card: #fffff3` y el panel en mobile usa `background: var(--card)`. En desktop el panel usa `background: var(--bg)` (`#edede2`), no `--card`. El diálogo `.dlg` y las tarjetas `.card` sí usan `--card`. La diferencia es menor. ✅ (parcial)

**Chips con `#beedc0` o negro**: Los chips inactivos (`.chip`) usan `background: var(--black)` con texto blanco. Los chips activos (`[aria-pressed="true"]`) usan `background: var(--card)` con borde negro. La paleta mint (`--accent: #beedc0`) no aparece en los chips del filtro, aunque sí en botones `.btn-soft`, `.st-entregado`, `.stats div`, y `.summary`. Nota menor. ⚠️

**Sin colores fuera de paleta**: `.badge.warn { background: #fff4dd; color: #7a4a00 }` y `#toast.warn { background: #7a4b00 }` usan amarillo/marrón fuera de la paleta Evergreen declarada. Son estados de advertencia secundarios y no afectan el aspecto principal, pero técnicamente salen de la paleta. ⚠️ menor.
