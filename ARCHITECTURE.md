# Arquitectura para agentes de IA

Este documento es el punto de entrada para entender el proyecto sin leer todos sus archivos. Lee primero las secciones que correspondan a la tarea; abre solo los módulos indicados.

## Resumen

Bitácora Genshin es una aplicación estática con módulos ES nativos. No usa bundler ni framework. La aplicación es local-first:

- `localStorage` conserva la colección, el historial y las preferencias.
- `js/state/store.js` contiene el estado de UI y datos.
- `js/state/actions.js` es la única vía para cambiar ese estado.
- Firebase es opcional y se comunica mediante `js/services/cloud.js`.
- `js/main.js` monta la UI, conecta suscripciones y arranca la nube.

## Reglas que no se deben romper

1. `domain/` y `js/sets.js` deben seguir siendo módulos puros: no usan DOM, `window` ni almacenamiento.
2. `state/` no debe tocar DOM ni `localStorage`.
3. `services/` no debe tocar DOM.
4. La UI debe usar delegación de eventos; no se deben crear handlers como `elemento.onclick`.
5. Las acciones son la única vía para cambiar el store.
6. Los cambios remotos de Firebase se aplican con `actions.applyRemoteCharacters`; no deben volver a enviarse a la nube.
7. Los selectores DOM de `index.html` y los contratos públicos de `main.js`/`tests/ui.test.js` deben conservarse.

## Lectura mínima según la tarea

| Tarea | Leer primero |
|-------|--------------|
| Cambiar el estado o una acción | `js/state/store.js`, `js/state/actions.js`, `tests/store.test.js` |
| Cambiar filtros o selección | `js/domain/filters.js`, `js/state/store.js`, `js/ui/sidebar.js` |
| Cambiar normalización o modelo | `js/domain/core.js`, `tests/domain.test.js` |
| Cambiar estadísticas o comparador | `js/domain/analyzer.js`, `tests/domain.test.js` |
| Cambiar conjuntos | `js/sets.js`, `data/sets.js`, `tests/sets.test.js` |
| Cambiar el editor | `js/ui/editorModal.js` y `js/ui/editor/*.js` |
| Cambiar exportación/importación | `js/services/exporter.js`, `js/services/goodExporter.js`, `tests/services.test.js` |
| Cambiar persistencia local | `js/services/storage.js`, `js/main.js`, `tests/services.test.js` |
| Cambiar Firebase/sincronización | `js/services/cloud.js`, `js/ui/cloudPanel.js`, `js/main.js` |
| Cambiar una vista de la UI | su archivo en `js/ui/`, `js/ui/dom.js`, `js/state/store.js` |
| Cambiar el arranque | `js/main.js`, `index.html`, `js/version.js` |

## Mapa de módulos

### Entrada y composición

- `index.html`: estructura, diálogos, IDs y selectores de la aplicación.
- `js/main.js`: carga datos, monta módulos, suscribe vistas y persistencia, y arranca Firebase.
- `js/version.js`: versión visible en cabecera y capturas.

### Dominio puro

- `js/domain/core.js`: utilidades, constantes, normalización, modelo de personaje y nombres de archivo.
- `js/domain/analyzer.js`: métricas derivadas, puntuación, comparador y Markdown.
- `js/domain/filters.js`: filtros y estado de selección visible.
- `js/sets.js`: motor `GSets` para bonos de conjunto.
- `data/sets.js`: catálogo de conjuntos.

### Estado

- `js/state/store.js`: `createStore`, instancia `store`, selectores y suscripciones por clave.
- `js/state/actions.js`: acciones de navegación, filtros, colección, historial y cambios remotos.

El store guarda referencias inmutables. Las acciones crean nuevos arrays/objetos/Sets y llaman a `store.setState`.

### Servicios

- `js/services/storage.js`: lectura/escritura de colección, historial, preferencias y UI.
- `js/services/exporter.js`: patrón de archivo, exportación, importación, respaldo y captura PNG.
- `js/services/goodExporter.js`: conversión hacia/desde GOOD.
- `js/services/images.js`: caché local y lectura de archivos.
- `js/services/cloud.js`: Firebase Auth, Firestore, Storage, cola, conflictos y eventos.
- `js/services/cloud/queue.js`: estado, persistencia y resolución de conflictos de la cola.
- `js/services/cloud/firestoreSync.js`: transacciones, sincronización y migración.
- `js/services/cloud/auth.js`: ciclo de vida de Firebase Auth.
- `js/services/cloud/imageStorage.js`: subida, descarga y metadatos de imágenes.
- `js/services/firebase-config.js`: configuración pública de Firebase.

### UI

- `js/ui/dom.js`: helpers DOM comunes: `$`, `$$`, toast, download, avatar e iconos.
- `js/ui/sidebar.js`: lista, filtros, selección y acciones de exportar/comparar.
- `js/ui/characterView.js`: ficha del personaje activo.
- `js/ui/editorModal.js`: coordinador público del editor (`open`, `mount`).
- `js/ui/editor/formMarkup.js`: HTML de campos, píldoras y filas dinámicas.
- `js/ui/editor/draft.js`: controlador del borrador y lectura de controles `[data-path]`.
- `js/ui/editor/livePreview.js`: vista previa y resúmenes de acordeones.
- `js/ui/editor/images.js`: carga, caché y subida de imágenes.
- `js/ui/compareModal.js`, `exportModal.js`, `importModal.js`, `historyModal.js`, `cloudPanel.js`: diálogos específicos.

## Flujo de datos

```text
index.html
   -> js/main.js
      -> mount() de módulos UI
      -> subscribe() al store
      -> persistencia y cloud.init()

evento DOM
   -> listener delegado en js/ui/*
   -> actions.*
   -> store.setState()
   -> suscriptores con claves afectadas
      -> render(state)
      -> persistencia / cloud.onLocalSave()

Firebase snapshot
   -> cloud.applyRemote()
   -> actions.applyRemoteCharacters()
   -> store.setState()
   -> UI / localStorage
```

Los cambios locales deben avisar a `onLocalChange`; los cambios remotos no deben hacerlo.

## Contratos públicos importantes

`js/main.js` consume estas APIs:

- `editorModal.open(c)` y `editorModal.mount({ store, onOpenImageManager })`
- `sidebar.mount({ onExport, onCompare })`
- `characterView.mount({ store, onEdit, onHistory })`
- `compareModal.mount({ store })`
- `exportModal.mount({ store })`
- `importModal.mount({ store })`
- `historyModal.mount({ store })`
- `cloudPanel.mount({ store })`

Las vistas suscritas exportan `KEYS` y `render(state)`. `main.js` usa `KEYS` para suscribirse al store.

## Invariantes del editor

El editor conserva estos contratos:

- `editorModal.js` sigue exportando `open(c)` y `mount({ store, onOpenImageManager })`.
- Los IDs y selectores de `index.html` no cambian.
- Los controles usan `data-path` para representar el modelo.
- `draft.js` encapsula el borrador efímero; el borrador no vive en el store.
- `formMarkup.js` solo genera HTML y helpers de renderizado.
- `livePreview.js` no guarda personajes.
- `images.js` no valida ni normaliza el personaje.

Al modificar el editor, conserva el flujo:

```text
open()
  -> clone/defaults
  -> renderEditorMarkup()
  -> livePreview.render()

input/change
  -> syncPills()
  -> livePreview.schedule()
  -> draft.sync()
  -> livePreview.render()

submit
  -> draft.readInto()
  -> normalize()
  -> actions.saveCharacter()
```

## Dependencias permitidas

| Capa | Puede importar | No debe importar |
|------|----------------|------------------|
| `domain/`, `js/sets.js` | `domain/`, `data/` | DOM, `localStorage`, `window` |
| `state/` | `domain/` | DOM, `localStorage` |
| `services/` | `domain/`, `data/` | DOM |
| `ui/` | `domain/`, `state/`, `services/`, `ui/dom.js` | handlers por propiedad |
| `main.js` | todas las capas | lógica de negocio extensa |

## Pruebas y comandos

```bash
node --test "tests/*.test.js"
```

Las pruebas actuales cubren:

- `tests/domain.test.js`: modelo, normalización y métricas.
- `tests/filters.test.js`: filtros y selección.
- `tests/sets.test.js`: conjuntos y catálogo.
- `tests/services.test.js`: exportación, importación GOOD, imágenes y restricciones de servicios.
- `tests/store.test.js`: store y acciones.
- `tests/ui.test.js`: restricciones de UI y estado.
- `tests/editorDraft.test.js`: rutas, sincronización y aislamiento del borrador.
- `tests/cloudQueue.test.js`: cola local, cambios remotos, conflictos y persistencia.

Si una tarea cambia comportamiento, añade una prueba enfocada al archivo existente correspondiente. No cambies una prueba solo para aceptar una refactorización.

## Qué leer para cambios habituales

- **Nuevo campo de personaje:** `domain/core.js`, `ui/editor/formMarkup.js`, `ui/editor/draft.js`, `tests/domain.test.js`.
- **Nueva acción:** `state/actions.js`, `state/store.js`, `tests/store.test.js`.
- **Nuevo filtro:** `domain/filters.js`, `state/actions.js`, `ui/sidebar.js`, `tests/filters.test.js`.
- **Nuevo formato de exportación:** `services/exporter.js` o `goodExporter.js`, `ui/exportModal.js`, `tests/services.test.js`.
- **Nueva pantalla/modal:** `index.html`, `ui/<modal>.js`, `main.js`, `tests/ui.test.js`.
- **Cambio de sincronización:** `services/cloud.js`, `state/actions.js`, `ui/cloudPanel.js`, `main.js`.
- **Prueba de cola/Firestore:** `services/cloud/queue.js`, `services/cloud/firestoreSync.js`, `tests/services.test.js`.

Este archivo debe actualizarse cuando cambien las capas, los contratos públicos, los selectores de DOM o el flujo de datos principal.
