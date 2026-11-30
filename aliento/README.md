# Aliento · usa tu Mac con intención

App de bienestar digital para **macOS**, en español de España. No prohíbe por prohibir: pone una
**pausa consciente** antes de entrar en lo que te distrae, te deja **bloquear** lo que estorba en un
clic, enciende **rutinas** a su hora y te propone **retos** de 24 h, 48 h, 7, 21 y 30 días.

El diseño sigue la estética de las apps de bienestar de iPhone: fondo negro con esferas concéntricas,
tarjetas muy redondeadas, cifras grandes, verde para lo productivo, rojo para lo improductivo, dorado
para los récords, botón principal blanco y una barra de pestañas flotante («Rutina · Inicio») con el
botón **+** del bloqueo rápido. Nombre, marca e iconos son propios: no usa logotipos de terceros.

Interfaz en **React 19 + TypeScript + Tailwind CSS 4 + Vite 8**, animaciones con **Motion** (el
antiguo Framer Motion), estado con **Zustand**, iconos **Lucide** y tipografía **Figtree**. Lista para
empaquetarse con **Electron** como app de macOS: ventana principal, icono en la barra de menú con la
cuenta atrás y un popover compacto.

Al abrirla ya trae **cuatro semanas de uso de ejemplo** (con fechas relativas al día en que se abre):
uso de apps por horas, respiros, bloqueos y rutinas que cuadran entre sí; vas por el día 13 del reto
de 21 días y hoy te falta un respiro superado para completarlo.

## Probarla en 1 minuto

```bash
cd aliento
npm install
npm run dev        # http://localhost:5173
```

1. **Inicio**: mira el anillo de productividad y pulsa una app de la lista (por ejemplo, WhatsApp) para
   simular que la abres. Respira con el círculo y elige **Volver a lo mío**: día 13 del reto, completado.
2. Pulsa **+** (o la tecla N), elige **Estudiar** e **Iniciar Bloqueo Rápido**. Mira la isla negra de
   arriba, la cuenta atrás en la barra de menú y el brillo verde en «Rutina».
3. **Rutina → Crear Rutina**: emoji y nombre, **Seleccionar apps** por categorías, días, horario y
   **Modo estricto**.
4. En **Ajustes** activa el **Modo compromiso** y prueba a terminar el bloqueo antes de tiempo.

## Instalarla en tu Mac

Necesitas **Node.js 22.12 o superior** (el instalador LTS de [nodejs.org](https://nodejs.org)). Si al usar
`git` el Mac te pide instalar las herramientas de desarrollo, acepta.

```bash
git clone --branch claude/busy-mccarthy-j0b3wu https://github.com/Sergioogomezz/Road-map.git
cd Road-map/aliento
npm install
npm run electron:app
```

Al terminar, abre en Finder `release/mac-arm64/` (Mac con chip Apple) o `release/mac/` (Mac con Intel),
arrastra **Aliento.app** a **Aplicaciones** y ábrela. Aparece en el Dock y en la barra de menú. Si macOS
pide confirmación, ve a **Ajustes del Sistema → Privacidad y seguridad → Abrir igualmente**.

La app se firma de forma local (firma *ad hoc*): sirve para tu Mac. Para pasársela a otras personas hay
que firmarla y notarizarla con una cuenta de Apple Developer.

Otros comandos de escritorio:

```bash
npm run electron:dev     # Vite + Electron con recarga en caliente, para hacer cambios
npm run electron:build   # DMG para Apple Silicon e Intel en release/
```

> Requisitos: Node 22.12 o superior. `npm run typecheck` comprueba la interfaz y el proceso de
> Electron; `npm test` ejecuta los tests de la lógica (rutinas que cruzan la medianoche o de todo el
> día, uso por horas, mejor detox, rachas del reto, prioridad de las intervenciones, datos de ejemplo…).

## Qué incluye

**Inicio**
- Navegador de días **‹ hoy ›** (hasta dos meses atrás).
- **Anillo de productividad** (verde productivo, gris neutral, rojo improductivo) con el **tiempo
  improductivo** y el **tiempo total**.
- Tarjetas: **tiempo sin distracciones** (y % del día), **rutina o bloqueo activo** con lo que falta,
  **mejor detox del día** con tu récord entre laureles y **uso por horas** (arriba lo productivo y neutral,
  abajo lo improductivo).
- **Respiros de hoy** con tu índice de intención y el **reto** en curso.
- **Lista de apps** con su tiempo y su etiqueta **Productiva / Neutral / Improductiva**, que cambias ahí
  mismo. Pulsar una app simula abrirla: verás su respiro o su bloqueo.

**Rutina**
- **Crear Rutina** y **Programadas**, **rutinas activas** con su franja y su progreso, y **retos**:
  24 Horas y 48 Horas (desconexión total en modo estricto) y 7, 21 y 30 Días (hábito diario).
- Hoja de **crear rutina**: emoji y nombre, **seleccionar apps** (Social, Juegos, Entretenimiento, Compras
  y comida… con búsqueda y webs propias), sugeridas, días L–D, **todo el día** u horario de 24 h y
  **modo estricto** (sin descansos) o con respiros.
- **Programadas**: todas tus rutinas con su interruptor, la línea de 24 h de hoy y plantillas de un clic.

**Botón +: bloqueo rápido**
- Plantillas **Focus**, **Estudiar** y **Gym** (y las tuyas con **+ Plantilla**), duración de 25 min a 2 h
  e **Iniciar Bloqueo Rápido**. Con un bloqueo en marcha, la hoja muestra la cuenta atrás, +15 min y
  terminar.

**Respiros**
- Por app: pausa de **5, 10 o 15 s**, **frase reflexiva** y **recordatorio si decides entrar**.
- Pantalla de respiro con el halo verde que crece y encoge con la cuenta atrás; al terminar,
  **Volver a lo mío** o **Entrar igualmente (5 min)**, que pide tiempo y, si quieres, motivo.

**Reto, perfil y ajustes**
- **Reto**: cuadrícula de días, objetivo de hoy, rachas, hitos y **tarjeta para compartir** en PNG
  (descargar o copiar).
- **Perfil**: índice de intención, tiempo recuperado, top de distracciones interceptadas, foco y
  bloqueos recientes, por hoy, 7 o 30 días.
- **Ajustes**: respiros, **modo compromiso** (pausa de 30 s + frase para saltarte un bloqueo o desactivar
  una rutina), tema oscuro (por defecto), claro o del sistema, acento, estimaciones, barra de menú,
  atajos y tus datos (exportar, ejemplo, borrar).

**En toda la app**
- **⌘K**: lanzador al estilo Spotlight; abrirlo y pulsar ↩ repite tu último bloqueo, entiende duraciones
  (`45`, `1h30`), busca secciones, apps para simular y retos.
- Isla de actividad negra arriba con la cuenta atrás; en la web, una **barra de menú de macOS simulada**
  cuyo icono abre el mismo popover que tendrá la app de escritorio.
- Se adapta del Mac al móvil: en pantallas estrechas se ve como la app del iPhone.

## Arquitectura

```
aliento/
├─ electron/            proceso principal (main.cts) y preload (preload.cts) de macOS
├─ shared/bridge.d.ts   contrato entre la interfaz y Electron (window.aliento)
├─ scripts/             generador de iconos (bandeja e icono de la app)
└─ src/
   ├─ domain/           modelo de datos, catálogo, lógica pura (+ tests) y datos de ejemplo
   ├─ store/            app.ts (persistido) y ui.ts (capas, avisos)
   ├─ features/         una carpeta por pantalla u hoja + acciones compartidas (actions.ts)
   ├─ hooks/            motor, reloj compartido, rutas, atajos, tema y datos derivados
   ├─ layout/           barra de menú simulada, cabecera, fondo de esferas y barra de pestañas
   ├─ ui/               componentes base (botón, interruptor, segmentado, modal, gráficas…)
   ├─ platform/         puente con Electron y su equivalente web
   └─ lib/              tiempo, duraciones, almacenamiento seguro, aleatorio con semilla
```

### Modelo de datos (`src/domain/types.ts`)

| Tipo | Qué guarda |
|---|---|
| `DistractionTarget` | Web o app: nombre, dominios o bundle id, categoría, productividad y tono de su icono. |
| `UsageSession` | Tiempo pasado en una app o web (lo registraría el rastreador del Mac). |
| `BreathRule` | Respiro de una web o app: pausa (5/10/15 s), frase, recordatorio y si está activo. |
| `Allowance` | Permiso temporal tras «Entrar igualmente», con su próximo recordatorio. |
| `BlockSession` | Bloqueo: plantilla o reto, apps, inicio, fin, duración, estado y si exige compromiso. |
| `QuickTemplate` | Plantilla de bloqueo rápido: emoji, nombre, apps y duración. |
| `Routine` | Emoji, días (0 = lunes), todo el día o franja `HH:MM`, apps, modo estricto o con respiros. |
| `ChallengeProgress` | Reto de hábito: día 1, duración (7, 21 o 30) y objetivo diario. |
| `ActivityLog` | Cada decisión: volver, entrar, choque con un bloqueo, bloqueo empezado, completado o terminado. |

Las estadísticas, el panel de Inicio y el estado de cada día del reto **no se guardan**: se derivan del
registro de actividad y del uso (`src/domain/logic.ts`), así nunca se desincronizan.

### Cómo decide Aliento

`resolveIntervention()` responde qué pasa si ahora intentas abrir algo, en este orden: bloqueo manual,
rutina de bloqueo, permiso de «entrar igualmente», respiro propio y rutina de respiro. Lo usan la lista de apps de Inicio (para simular aperturas),
el lanzador ⌘K y, en Electron, la interceptación real.

El **motor** (`src/hooks/useEngine.ts`) corre una vez por segundo en la ventana principal: cierra los bloqueos
que terminan, lanza los recordatorios de «entrar igualmente», avisa cuando empieza una rutina y actualiza la
barra de menú y el título de la ventana.

## App de escritorio (Electron)

- `electron/main.cts`: ventana con barra de título integrada (`hiddenInset`) sobre el fondo negro;
  cerrarla no cierra la app, que sigue en la barra de menú. Icono de bandeja con la cuenta atrás en cifras
  monoespaciadas (`tray.setTitle`) y un popover sin marco que carga la ruta `#menubar`. Menú nativo en
  castellano y guardado de archivos con el diálogo de macOS.
- `electron/preload.cts`: expone `window.aliento` (aislamiento de contexto y *sandbox* activados).
- La ventana principal y el popover comparten estado por `localStorage` y se sincronizan con el evento `storage`.
- `npm run icons` regenera `electron/assets/trayTemplate(@2x).png` y `build/icon.png`.
- Sin certificado, la app se firma *ad hoc* (`"identity": "-"` en `package.json`). Para distribuirla hay que
  quitar esa línea, activar `hardenedRuntime`, y firmar y notarizar con una cuenta de Apple Developer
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
  bundle id; Aliento puede ocultar la app mientras dure el bloqueo. El mismo *helper* registraría el
  tiempo de cada app en primer plano como `UsageSession`, que es lo que pinta el panel de Inicio.
- **Modo estricto de verdad**: un filtro de red (*Network Extension*) o `/etc/hosts` con permisos de
  administrador.

Aliento es un proyecto propio inspirado en la idea de las pausas conscientes; no está afiliado a ninguna
otra app.
