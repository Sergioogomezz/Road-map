# Aliento · usa tu Mac con intención

App de bienestar digital para **macOS**, en español de España. No prohíbe por prohibir: pone una
**pausa consciente** antes de entrar en lo que te distrae, te deja **bloquear** lo que estorba en un
clic, enciende **rutinas** a su hora y te acompaña en un **reto de 21 días**.

Interfaz en **React 19 + TypeScript + Tailwind CSS 4 + Vite 8**, animaciones con **Motion**
(el antiguo Framer Motion), estado con **Zustand** e iconos **Lucide**. Lista para empaquetarse con
**Electron** como app de macOS: ventana principal con vibrancia, icono en la barra de menú con la
cuenta atrás y un popover compacto.

Al abrirla ya trae **cuatro semanas de uso de ejemplo** (con fechas relativas al día en que se abre):
vas por el día 13 del reto con 12 días seguidos y hoy ya has superado dos respiros, así que te falta
uno para completar el día.

## Probarla en 1 minuto

```bash
cd aliento
npm install
npm run dev        # http://localhost:5173
```

1. En **Inicio**, en el *Simulador de respiro*, pulsa **YouTube**: aparece el respiro a pantalla completa.
   Respira con el círculo y elige **Volver a lo mío**. Acabas de completar el día 13 del reto.
2. Pulsa **⌘K** (Ctrl+K fuera del Mac), escribe `90` y pulsa ↩: bloqueo de 1 h 30 min en dos segundos.
   Mira la isla negra arriba y la cuenta atrás en la barra de menú.
3. Vuelve al simulador y prueba **Instagram**: ahora sale el escudo de bloqueo.
4. En **Perfil** activa el **Modo compromiso** y luego intenta **Terminar antes** el bloqueo.

Como app de escritorio (en un Mac):

```bash
npm run electron:dev     # Vite + Electron con recarga en caliente
npm run electron:build   # DMG para Apple Silicon e Intel en release/
```

> Requisitos: Node 22.12 o superior. `npm run typecheck` comprueba la interfaz y el proceso de
> Electron; `npm test` ejecuta los tests de la lógica (rutinas que cruzan la medianoche, rachas del
> reto, prioridad de las intervenciones, datos de ejemplo…).

## Qué incluye

**Inicio**
- Saludo según la hora y **bloqueo rápido**: 25 min, 45 min, 1 h, 2 h o personalizado; redes sociales,
  entretenimiento, todo o una selección propia; y, si quieres, en qué te vas a centrar (⌘↩ para empezar).
- **Hoy**: índice de intención, respiros superados, tiempo recuperado, intentos bloqueados y foco.
- **Simulador de respiro**: una mini ventana de navegador para «intentar entrar» en una web o app (cuenta
  como un intento real). Si escribes un dominio que no está en tu lista, te ofrece añadirle un respiro.
- Reto de un vistazo, **rutinas de hoy** sobre una línea de 24 horas, actividad del día y tiempo recuperado
  de la semana.

**Respiros**
- Lista editable por web o app: **pausa de 5, 10 o 15 s**, **frase reflexiva** propia (con ideas) y
  **recordatorio si decides entrar** (al acabar, o cada 5, 10, 15 o 30 min para cortar el scroll infinito).
- Sugerencias listas (YouTube, X, Instagram, TikTok, Reddit, Twitch, WhatsApp Web y Noticias), más ideas
  (incluidas apps de macOS como Steam o Discord) y campo para añadir **dominios o apps propias**.
- **Pantalla de respiro**: halo que se expande y se contrae sincronizado con la cuenta atrás (2+3 s, 4+6 s o
  4+4+7 s según la pausa), la frase y cuántas veces has intentado entrar hoy. Al terminar: **Volver a lo mío**
  (destacado) o **Entrar igualmente (5 min)**, que pide elegir cuánto tiempo y, si quieres, para qué.

**Bloqueos**
- Bloqueo activo con anillo de cuenta atrás, ampliar 15 min, simular un acceso o terminar antes.
- **Isla de actividad**: píldora negra al estilo Live Activity con la cuenta atrás; al pulsarla se despliega.
- **Escudo de bloqueo** sobrio con lo que falta; rojo desaturado solo cuando el bloqueo es estricto.
- Grupos en un clic, **modo compromiso** e historial con el foco de la semana.

**Rutinas**
- Crear, editar, desactivar y borrar rutinas: días (L–D), franja horaria (también de noche, como 23:00–07:30),
  webs y apps, y tipo de intervención: **Respiro** o **Bloqueo total**.
- Plantillas de un clic: *Mañanas de foco profundo*, *Tarde sin redes*, *Desconexión nocturna* y
  *Fin de semana presente*. Aviso cuando una rutina empieza.

**Reto 21 días**
- Cuadrícula de 21 días (completado, hoy, sin completar, por llegar), racha actual y mejor racha, objetivo de
  hoy (3 respiros superados **o** 25 min de foco) e hitos en los días 3, 7, 14 y 21.
- **Compartir mi progreso**: tarjeta 1080 × 1350 dibujada en canvas, en oscuro o claro, para **descargar en PNG**
  o **copiar** al portapapeles. No incluye tu nombre ni qué webs evitas.
- Un día sin completar no borra lo construido: el historial se queda y la racha vuelve a empezar.

**Perfil**
- Estadísticas filtrables (hoy, 7 o 30 días): índice de intención con su evolución, tiempo estimado
  recuperado por día, top de distracciones interceptadas y resumen de foco.
- Preferencias: tema (oscuro por defecto, claro o sistema), acento (pizarra, salvia o índigo), modo compromiso
  con su frase y pausa (bloqueadas mientras está activo, para que no haya atajos), minutos por distracción
  evitada, cuenta atrás en la barra de menú y atajos de teclado.
- Exportar todo en JSON, restaurar los datos de ejemplo o empezar de cero. Todo se guarda en local.

**En toda la app**
- **⌘K**: lanzador al estilo Spotlight. Abrirlo y pulsar ↩ repite tu último bloqueo. Entiende duraciones
  escritas (`45`, `1h30`, `2 horas`), busca secciones, webs para simular y acciones.
- **N** abre un bloqueo nuevo y **1–6** cambian de sección. En Electron, además, el menú nativo con ⌘N, ⌘K,
  ⌘1…⌘6 y ⌘,.
- En la web, una **barra de menú de macOS simulada** con el icono de la app (y su cuenta atrás) que abre el
  mismo popover que tendrá la app de escritorio.
- Barra lateral translúcida desde 1024 px, carril de iconos en tableta y barra de pestañas en el móvil.

## Diseño

- **Colores** como variables CSS (`src/index.css`): carbón `#0F1115` con tarjetas `#171A21` y bordes
  `rgba(255,255,255,.08)` en oscuro; piedra cálida `#F7F7F5` con tarjetas blancas en claro. Acentos sobrios:
  pizarra, salvia e índigo apagado, cada uno con versión clara y oscura; rojo desaturado solo para el bloqueo
  estricto y las acciones destructivas.
- **Tipografía** del sistema de Apple (SF Pro) con Inter como respaldo; cifras tabulares solo en lo que cambia
  cada segundo (temporizadores, ejes).
- **Patrones de macOS**: hojas que bajan desde arriba, controles segmentados, interruptores, popovers de
  cristal, notificaciones arriba a la derecha y cursor de flecha en los controles.
- **Movimiento** con Motion: transiciones de 200 ms, muelles suaves y respeto a «reducir movimiento».

## Arquitectura

```
aliento/
├─ electron/            proceso principal (main.cts) y preload (preload.cts) de macOS
├─ shared/bridge.d.ts   contrato entre la interfaz y Electron (window.aliento)
├─ scripts/             generador de iconos (bandeja e icono de la app)
└─ src/
   ├─ domain/           modelo de datos, catálogo, lógica pura (+ tests) y datos de ejemplo
   ├─ store/            app.ts (persistido) y ui.ts (capas, avisos)
   ├─ features/         una carpeta por sección + acciones compartidas (actions.ts)
   ├─ hooks/            motor, reloj compartido, rutas, atajos, tema y datos derivados
   ├─ layout/           barra de menú, barra lateral, barra de herramientas y pestañas
   ├─ ui/               componentes base (botón, interruptor, segmentado, modal, gráficas…)
   ├─ platform/         puente con Electron y su equivalente web
   └─ lib/              tiempo, duraciones, almacenamiento seguro, aleatorio con semilla
```

### Modelo de datos (`src/domain/types.ts`)

| Tipo | Qué guarda |
|---|---|
| `DistractionTarget` | Web o app: nombre, dominios o bundle id, categoría y tono de su icono. |
| `BreathRule` | Respiro de una web o app: pausa (5/10/15 s), frase, recordatorio y si está activo. |
| `Allowance` | Permiso temporal tras «Entrar igualmente», con su próximo recordatorio. |
| `BlockSession` | Bloqueo: webs y apps, inicio, fin, duración, estado y si nació en modo compromiso. |
| `Routine` | Días (0 = lunes), franja `HH:MM`, webs y apps, modo (respiro o bloqueo) y activación. |
| `ChallengeProgress` | Día 1 del reto, duración y objetivo diario. |
| `ActivityLog` | Cada decisión: volver, entrar, choque con un bloqueo, bloqueo empezado, completado o terminado. |

Las estadísticas y el estado de cada día del reto **no se guardan**: se derivan del registro de actividad
(`src/domain/logic.ts`), así nunca se desincronizan.

### Cómo decide Aliento

`resolveIntervention()` responde qué pasa si ahora intentas abrir algo, en este orden: bloqueo manual,
rutina de bloqueo, permiso de «entrar igualmente», respiro propio y rutina de respiro. Lo usan el simulador,
el lanzador ⌘K y, en Electron, la interceptación real.

El **motor** (`src/hooks/useEngine.ts`) corre una vez por segundo en la ventana principal: cierra los bloqueos
que terminan, lanza los recordatorios de «entrar igualmente», avisa cuando empieza una rutina y actualiza la
barra de menú y el título de la ventana.

## App de escritorio (Electron)

- `electron/main.cts`: ventana con barra de título integrada (`hiddenInset`) y vibrancia de barra lateral;
  cerrarla no cierra la app, que sigue en la barra de menú. Icono de bandeja con la cuenta atrás en cifras
  monoespaciadas (`tray.setTitle`) y un popover sin marco que carga la ruta `#menubar`. Menú nativo en
  castellano y guardado de archivos con el diálogo de macOS.
- `electron/preload.cts`: expone `window.aliento` (aislamiento de contexto y *sandbox* activados).
- La ventana principal y el popover comparten estado por `localStorage` y se sincronizan con el evento `storage`.
- `npm run icons` regenera `electron/assets/trayTemplate(@2x).png` y `build/icon.png`.
- Para distribuir fuera del Mac de desarrollo hay que firmar y notarizar con una cuenta de Apple Developer
  (variables `CSC_LINK`, `APPLE_ID`… de electron-builder).

### Interceptación real (siguiente paso)

La web simula la interceptación. En la app de escritorio, el proceso principal ya escucha en
`127.0.0.1:47615` las peticiones de una extensión del navegador o de un *helper* nativo:

```bash
curl -X POST http://127.0.0.1:47615/intercept -H 'x-aliento-client: prueba' -d '{"kind":"web","value":"youtube.com"}'
```

- **Webs**: una extensión (Manifest V3, Chrome y Safari) que, al navegar a un dominio de la lista, avisa a
  Aliento y muestra el respiro o el escudo.
- **Apps**: un *helper* en Swift que observe `NSWorkspace.didActivateApplicationNotification` y mande el
  bundle id; Aliento puede ocultar la app mientras dure el bloqueo.
- **Modo estricto de verdad**: un filtro de red (*Network Extension*) o `/etc/hosts` con permisos de
  administrador.

Aliento es un proyecto propio inspirado en la idea de las pausas conscientes; no está afiliado a ninguna
otra app.
