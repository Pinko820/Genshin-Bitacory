# Bitácora Genshin 6.0.0 — arquitectura modular

Aplicación estática (HTML + módulos ES nativos, sin compilación) para llevar la bitácora de tus personajes de Genshin Impact: atributos, arma, talentos, artefactos con bonos de conjunto, historial de builds, comparador, exportación multi-formato (GOOD / JSON con opción de imágenes / Markdown para IA), captura PNG y sincronización opcional con Firebase.

Es **local-first**: toda edición se guarda primero en `localStorage`; Firebase es un transporte asíncrono opcional. Lee los esquemas de datos v1–v5 sin cambios.

> Para trabajar sobre el proyecto con una IA, comienza por [ARCHITECTURE.md](./ARCHITECTURE.md). Ese documento funciona como mapa de contexto: indica qué módulos leer según la tarea y evita recorrer todo el repositorio.

## Cómo ejecutarla

Sirve la carpeta con cualquier servidor estático (los módulos ES no funcionan con `file://`):

```bash
npx serve .            # o: python3 -m http.server 8080
npm test               # pruebas unitarias con node --test (Node 20+)
```

`index.html` carga un único script: `js/main.js`.

## Mapa de carpetas

```
index.html                 Estructura de la página y diálogos
css/                       tokens.css · base.css · layout.css · components/{sidebar,hero,modals}.css
data/
  razor.js                 Personaje semilla (primer arranque)
  sets.js                  Catálogo de conjuntos de artefactos
  goodNames.js             Claves GOOD de personajes y conjuntos
  weapons.js               Claves GOOD de armas
js/
  main.js                  Orquestador: carga datos, monta la UI, suscribe vistas, arranca la nube
  version.js               Versión visible (cabecera de la captura PNG)
  sets.js                  Motor puro de bonos de conjunto (GSets)
  domain/                  PURO: sin DOM, sin almacenamiento
    core.js                normalize, defaults, formato, nombres de archivo, conjuntos
    analyzer.js            CV, puntuación, stats derivadas, comparador, Markdown
    filters.js             filtros de la lista y estado de «Seleccionar visibles»
  state/                   PURO: sin DOM, sin almacenamiento
    store.js               estado único: getState / setState / subscribe + selectores
    actions.js             única vía para cambiar el estado
  services/                Efectos externos, SIN DOM (devuelven datos, Promesas o eventos)
    storage.js             localStorage: colección, historial, preferencias
    exporter.js            exportación multi-formato (GOOD, JSON configurable, Markdown), importación, respaldo, captura PNG
    goodExporter.js        conversión hacia/desde el formato GOOD
    images.js              caché local de imágenes, lectura de archivos
    cloud.js               Firebase Auth + Firestore + Storage, cola, conflictos
    cloud/
      queue.js             estado, persistencia y resolución de la cola local
      firestoreSync.js     transacciones, sincronización y migración de documentos
      auth.js              ciclo de vida de Firebase Auth
      imageStorage.js      subida, descarga y resolución de imágenes
    firebase-config.js     configuración Web pública de Firebase
  ui/                      Lo único que toca el DOM
    dom.js                 utilidades compartidas: $, toast, download, avatar, iconos
    sidebar.js             lista/cuadrícula, filtros, selección, botones exportar/comparar
    characterView.js       ficha Hero, stats, Build Analyzer, arma, artefactos, PNG
    editorModal.js         coordinador del modal: ciclo de vida, validación, guardado y listeners
    editor/
      formMarkup.js        campos, píldoras, filas dinámicas y HTML del formulario
      draft.js             controlador del borrador y lectura de [data-path]
      livePreview.js       vista previa en vivo y resúmenes de acordeones
      images.js            carga, validación, caché y subida de imágenes
    compareModal.js        comparador de 2 personajes
    exportModal.js         diálogo «Exportar» (GOOD / JSON con opción de imágenes / Markdown)
    importModal.js         diálogo «Importar JSON»
    historyModal.js        historial de builds (snapshot / restaurar)
    cloudPanel.js          sesión, sincronización, conflictos, gestor de imágenes
tests/                     node --test: dominio, conjuntos, filtros, servicios, store, UI
firestore.rules · storage.rules
```

## Diagrama de la arquitectura

```mermaid
flowchart TD
    HTML[index.html] --> MAIN[js/main.js<br/>orquestador]

    subgraph UI["js/ui/ (DOM)"]
        SB[sidebar.js]
        CV[characterView.js]
        ED[editorModal.js<br/>coordinador]
        EDF[editor/<br/>formMarkup · draft<br/>livePreview · images]
        CM[compareModal.js]
        MOD[export / import / history<br/>Modal.js]
        CP[cloudPanel.js]
    end

    subgraph STATE["js/state/ (puro)"]
        ACT[actions.js]
        STORE[(store.js<br/>estado único)]
    end

    subgraph SERVICES["js/services/ (sin DOM)"]
        STG[storage.js]
        EXP[exporter.js]
        IMG[images.js]
        CLD[cloud.js]
    end

    subgraph DOMAIN["js/domain/ + sets.js (puro)"]
        CORE[core.js]
        ANA[analyzer.js]
        FIL[filters.js]
    end

    MAIN -->|mount| UI
    ED --> EDF
    MAIN -->|subscribe| STORE
    UI -->|evento delegado| ACT
    ACT -->|setState| STORE
    STORE -->|render state| UI
    STORE -->|characters, history| STG
    ACT -->|onLocalChange| CLD
    CLD -->|applyRemoteCharacters| ACT
    CLD -. eventos status / user / conflicts .-> CP
    UI --> EXP
    UI --> IMG
    STATE --> DOMAIN
    SERVICES --> DOMAIN
    CLD <--> FB[(Firebase)]
    STG <--> LS[(localStorage)]
```

Versión en texto:

```
            ┌────────────── js/main.js (orquestador) ──────────────┐
            │ mount()                         subscribe(view, KEYS)│
            ▼                                                      ▼
   ┌──────────────────┐  evento DOM   ┌──────────────┐ setState ┌──────────────┐
   │ js/ui/*  (DOM)   │ ────────────► │ actions.js   │ ───────► │ store.js     │
   │ sidebar          │               └──────┬───────┘          │ estado único │
   │ characterView    │ ◄────────────────────┼───────────────── │              │
   │ editorModal …    │   render(state)      │ onLocalChange    └──────┬───────┘
   └────────┬─────────┘                      ▼                         │ characters,
            │ datos puros              ┌──────────────┐                │ history…
            ▼                          │ cloud.js     │                ▼
   ┌──────────────────┐                │ (Firebase)   │         ┌──────────────┐
   │ exporter.js      │                └──────┬───────┘         │ storage.js   │
   │ images.js        │   applyRemoteCharacters (sin reenviar)  │ localStorage │
   └──────────────────┘                       ▲                 └──────────────┘
            todos usan js/domain/* (puro) ────┘
```

### Reglas de dependencia

| Capa | Puede importar | No puede |
|------|----------------|----------|
| `domain/`, `sets.js` | solo `domain/` y `data/` | DOM, `localStorage`, `window` |
| `state/` | `domain/` | DOM, `localStorage` (lo comprueba `tests/ui.test.js`) |
| `services/` | `domain/`, `data/` | DOM (lo comprueba `tests/services.test.js`) |
| `ui/` | todo lo anterior | handlers `elemento.onclick = …` (se usa delegación) |
| `main.js` | todo | — |

## Flujo de datos

**Seleccionar un personaje**

1. Clic en una fila de la lista. El único listener de `<aside class="sidebar">` (delegación) encuentra `[data-open]`.
2. `sidebar.js` llama a `actions.selectCharacter(id)`.
3. La acción hace `store.setState({ activeId: id })`.
4. El store compara claves: solo cambió `activeId`, así que avisa a quienes la escuchan: `sidebar.render` (resalta la fila) y `characterView.render` (pinta la ficha). `cloudPanel` no se repinta.
5. Un suscriptor de persistencia guarda `activeId` en `localStorage` (`bitacora_ui_state_v1`), por eso al recargar se abre el mismo personaje.

**Aplicar un filtro**

1. Clic en la píldora 🔥 → `actions.toggleElementFilter('Pyro')` (un segundo clic la quita).
2. `setState({ filters: { ...filters, element: 'Pyro' } })`.
3. `sidebar.render` recalcula la lista con el selector `selectVisible(state)` (que usa `domain/filters.js`) y marca la píldora activa leyendo el store. Los controles reflejan el estado: nunca al revés.

**Editar y guardar**

`editorModal.js` coordina el modal, pero el formulario se reparte en `js/ui/editor/`:

- `formMarkup.js` genera el HTML y las filas dinámicas.
- `draft.js` encapsula el borrador efímero y lee los controles `[data-path]`.
- `livePreview.js` calcula la vista previa y actualiza los acordeones.
- `images.js` valida, cachea y sube imágenes.

Al guardar, el coordinador valida con `normalize` y llama a `actions.saveCharacter(valid)`. Esa acción mueve la versión anterior al historial, actualiza `characters` y `activeId` y avisa a `onLocalChange`. Los suscriptores guardan en `localStorage` y la cola de `cloud.js` sube el cambio.

**Cambios que llegan de Firebase**

`cloud.js` llama al puente `apply` = `actions.applyRemoteCharacters(next)`. Actualiza el store (y por tanto la UI y `localStorage`) **sin** avisar a `onLocalChange`, para no reenviar a Firestore lo que acaba de llegar de Firestore.

## Configurar Firebase

1. Registra una aplicación Web en Firebase y copia `apiKey`, `authDomain`, `projectId` y `appId` en `js/services/firebase-config.js`.
2. Habilita Google y Email/Password en Authentication.
3. Crea Firestore y publica `firestore.rules`.
4. Crea Firebase Storage y publica `storage.rules` (imágenes en `users/{uid}/images/{nombre}`).
5. Agrega el dominio de GitHub Pages a los dominios autorizados de Firebase Authentication.

Sin configuración, o si Firebase no carga, la app funciona en modo local.

## Sincronización y conflictos

- La cola de la nube guarda una huella por ficha (`genshin-cloud-v4-<uid>`). La huella excluye `conjuntosActivos` (campo derivado), así que es compatible con lo que guardaron las versiones 4.3–4.9.
- Si una escritura detecta que la nube cambió desde la versión conocida, no sobrescribe nada: crea un conflicto. En **⚠ Conflictos** eliges «Conservar local» o «Conservar nube»; antes de aplicar se escribe un punto de restauración `genshin-restore-<ts>`.
- **Sincronizar ahora** reintenta la cola; **Descargar respaldo JSON** exporta toda la colección.

## Claves de `localStorage`

| Clave | Contenido |
|-------|-----------|
| `genshin-bitacora-v2` (lee también `-v1`) | colección |
| `genshin-bitacora-history-v2` | historial de builds |
| `genshin-bitacora-images-v1` | caché de imágenes |
| `genshin-cloud-v4-<uid>` | cola y huellas de la nube |
| `bitacora_ui_state_v1` | personaje activo y selección (nuevo en 4.9.5) |
| `bitacora_list_view`, `genshin-theme`, `bitacora_export_pattern_v46` | preferencias |
| `genshin-corrupt-*`, `genshin-invalid-*`, `genshin-restore-*` | copias de seguridad automáticas |

## Bonos de conjuntos de artefactos

`js/sets.js` (`GSets`) agrupa las 5 piezas por conjunto (sin distinguir mayúsculas, acentos ni espacios; respeta alias) y calcula el campo derivado `conjuntosActivos` (`tipo`, `patron`, `conjuntos[]`, `bonosActivos[]`, `sueltas[]`, `sinConjunto[]`). Se recalcula siempre en `normalize`. Amplía el catálogo con `GSets.registerSet({ nombre, aliases, umbrales, bonos })` o en `data/sets.js`.

## Historial de la refactorización

| Versión | Cambio |
|---------|--------|
| 4.9.1–4.9.3 | CSS por componentes; lógica pura a `js/domain/`; sin puentes `window.*`; pruebas con `node --test`. |
| 4.9.4 | `firebase-config.js` y `cloud.js` pasan a `js/services/`. Nuevo `exporter.js` (JSON/IA, importación, respaldo, PNG) e `images.js`. Ningún servicio toca el DOM. |
| 4.9.5 | `js/state/store.js` (estado único) y `actions.js`. Se acaban las variables globales sueltas. Se recuerdan el personaje activo y la selección al recargar. |
| 4.9.6 | `app.js` se reparte en `js/ui/*` con delegación de eventos; `js/main.js` orquesta. |
| 5.0.0 | Se eliminan `js/app.js`, la fachada `js/core.js` (`G`), `css/styles.css` (no se cargaba), los `<select>` ocultos de compatibilidad, el puente `globalThis.RAZOR_SEED` y la API global `window.BitacoraImages`. `index.html` carga `js/main.js`. |
| 5.5.0 | Soporte para exportación en formato estándar GOOD (Genshin Open Object Data) compatible con herramientas como Genshin Optimizer. Botón y diálogo unificados bajo «Exportar». Nueva opción para incluir u omitir imágenes en la exportación JSON (omisión por defecto, para ahorrar tokens al compartir con modelos de IA). |
| 5.6.0 | Se refactoriza `exporter.js` para mantener la fachada pública de exportación/importación y extraer la conversión GOOD a `js/services/goodExporter.js`. Se crean `data/goodNames.js` (personajes y conjuntos) y `data/weapons.js` (armas), con nombres españoles e ingleses asociados a las claves estándar GOOD. |
| 5.7.0 | `editorModal.js` se divide en submódulos bajo `js/ui/editor/` para separar renderizado, borrador, vista previa e imágenes sin cambiar la interfaz ni las APIs públicas. |
| 5.8.0 | `cloud.js` se mantiene como fachada pública y sus responsabilidades se separan en `js/services/cloud/` para cola, Firestore, Auth y Storage. |
| 5.9.0 | Se añaden pruebas unitarias con `node:test` para el borrador del editor y la cola de nube, incluyendo cambios locales/remotos, conflictos y persistencia. |
| 6.0.0 | Se habilita la importación de archivos GOOD: se traducen personajes, viajero elemental, armas, conjuntos y estadísticas, conservando nombres españoles y metadatos inferidos. |

## Límites

La integración real de Firebase requiere credenciales y reglas desplegadas. `localStorage` tiene cuota limitada; con imágenes grandes, Storage es la copia remota y conviene optimizarlas. Los puntos de restauración automáticos viven en el navegador: exporta JSON periódicamente.
