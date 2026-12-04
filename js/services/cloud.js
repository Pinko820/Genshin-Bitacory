/* Bitácora Genshin 5.0.0 — servicio de sincronización opcional con Firebase.
 *
 * Sin DOM. El servicio no conoce botones ni diálogos:
 *  - recibe datos (personajes) a través de un `bridge` { get(), apply(next) } que le pasa la UI;
 *  - devuelve Promesas en las acciones (login, resolver conflicto, subir imagen…);
 *  - avisa de los cambios con eventos: on('status' | 'feedback' | 'user' | 'conflicts', fn).
 * La UI se suscribe a esos eventos y decide cómo pintarlos.
 *
 * El editor local nunca depende de Firebase: si no hay configuración o la red falla,
 * la colección sigue funcionando solo con localStorage.
 */
import { normalize } from '../domain/core.js';
import { firebaseConfig } from './firebase-config.js';
import { readImageMap, putStoredImage, fileToDataUrl } from './images.js';

const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/11.10.0';

/** Huella estable de una ficha. Excluye `conjuntosActivos` (campo derivado, se recalcula al
 * normalizar): así las huellas guardadas por versiones ≤4.5 siguen coincidiendo y no se generan
 * conflictos falsos ni subidas masivas. */
export function canonical(x) {
  const { conjuntosActivos, ...src } = normalize(x);
  return JSON.stringify(src);
}

export function isConfigured(config = firebaseConfig) {
  return Boolean(config?.apiKey && config.apiKey !== 'REEMPLAZAR' && config.projectId !== 'REEMPLAZAR');
}

const storeKey = uid => `genshin-cloud-v4-${uid}`;
const readJSON = key => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

export function createCloudService({ config = firebaseConfig } = {}) {
  const listeners = { status: new Set(), feedback: new Set(), user: new Set(), conflicts: new Set() };
  const emit = (evt, payload) => listeners[evt].forEach(fn => fn(payload));
  const status = msg => emit('status', msg);
  const feedback = msg => emit('feedback', msg);

  let bridge = null,
    authApi = null,
    api = null,
    auth = null,
    db = null,
    storageApi = null,
    storageDb = null,
    user = null,
    state = null,
    stopListener = null,
    stopImageListener = null,
    busy = false,
    rerun = false,
    remoteLoaded = false,
    queueTimer = null;

  /* ---------- Cola local ---------- */

  function saveState() {
    if (!user || !state) return;
    try {
      localStorage.setItem(storeKey(user.uid), JSON.stringify(state));
    } catch {
      feedback('No se pudo guardar la cola local. Exporta un respaldo JSON.');
    }
  }

  /** Compara la colección con la última huella local y encola altas/cambios/bajas. */
  function markChanges(chars) {
    if (!state || !user) return;
    const current = Object.fromEntries(chars.map(c => [c.id, canonical(c)]));
    for (const [id, json] of Object.entries(current))
      if (state.local[id] !== json)
        state.pending[id] = { kind: 'upsert', value: JSON.parse(json), base: state.known[id] ?? null };
    for (const id of Object.keys(state.local))
      if (!(id in current)) state.pending[id] = { kind: 'delete', base: state.known[id] ?? null };
    state.local = current;
    saveState();
    schedule();
  }

  function applyRemote(docs) {
    const map = new Map(bridge.get().map(c => [c.id, c]));
    // Documentos eliminados remotamente se quitan solo si estaban sincronizados y no hay edición local pendiente.
    for (const id of Object.keys(state.known))
      if (!docs.has(id) && !state.pending[id]) {
        map.delete(id);
        delete state.known[id];
      }
    for (const [id, doc] of docs) {
      if (state.pending[id]) continue;
      const remoteJSON = canonical(doc.data);
      if (state.known[id] !== remoteJSON || !map.has(id)) map.set(id, JSON.parse(remoteJSON));
      state.known[id] = remoteJSON;
    }
    // Actualiza huellas locales después de aplicar remoto; pendientes conservan su huella anterior.
    const arr = [...map.values()];
    bridge.apply(arr);
    state.local = Object.fromEntries(arr.map(c => [c.id, canonical(c)]));
    saveState();
  }

  /* ---------- Sesión ---------- */

  async function connectSession(u) {
    if (stopListener) {
      stopListener();
      stopListener = null;
    }
    if (stopImageListener) {
      stopImageListener();
      stopImageListener = null;
    }
    user = u;
    remoteLoaded = false;
    emit('user', u ? { email: u.email || 'Cuenta Google', uid: u.uid } : null);
    if (!u) {
      state = null;
      status('Modo local');
      return;
    }
    state = readJSON(storeKey(u.uid)) || { local: {}, known: {}, pending: {}, conflicts: {} };
    state.local ||= {};
    state.known ||= {};
    state.pending ||= {};
    state.conflicts ||= {};
    // Primer inicio en cada PC: las fichas locales son candidatas a fusión, no a reemplazo.
    markChanges(bridge.get());
    status('Conectando…');
    const col = api.collection(db, 'users', u.uid, 'characters');
    stopListener = api.onSnapshot(
      col,
      snap => {
        const docs = new Map(snap.docs.map(d => [d.id, d.data()]));
        // La primera descarga ocurre antes de subir cualquier cambio local.
        remoteLoaded = true;
        applyRemote(docs);
        status(navigator.onLine ? 'Conectado · sincronización activa' : 'Sin conexión · datos locales');
        schedule();
      },
      err => {
        remoteLoaded = false;
        status('Error de sincronización');
        feedback(err.message);
      }
    );
    const imageCol = api.collection(db, 'users', u.uid, 'images');
    stopImageListener = api.onSnapshot(
      imageCol,
      async snap => {
        for (const d of snap.docs) {
          const meta = d.data();
          if (readImageMap()[meta.name]?.custom) continue;
          try {
            const url = await storageApi.getDownloadURL(storageApi.ref(storageDb, meta.path));
            putStoredImage(meta.name, { name: meta.name, data: url, storagePath: meta.path, custom: true, updatedAt: meta.updatedAt });
          } catch (e) {
            console.warn('No se pudo recuperar imagen', e);
          }
        }
      },
      err => console.warn('Sincronización de metadatos de imágenes', err)
    );
    // Reanuda subidas locales que se hicieron antes de iniciar sesión.
    for (const [name, item] of Object.entries(readImageMap())) {
      if (!item?.custom || item.storagePath || !item.data?.startsWith('data:')) continue;
      try {
        await uploadToStorage(u.uid, name, item.data, item.updatedAt || new Date().toISOString());
      } catch (e) {
        console.warn('Subida de imagen pendiente', e);
      }
    }
  }

  /* ---------- Sincronización ---------- */

  function schedule() {
    clearTimeout(queueTimer);
    queueTimer = setTimeout(sync, 250);
  }

  async function sync() {
    if (busy) {
      rerun = true;
      return;
    }
    if (!user || !state || !remoteLoaded || !navigator.onLine) return;
    busy = true;
    try {
      const session = user.uid;
      for (const [id, entry] of Object.entries({ ...state.pending })) {
        if (!user || user.uid !== session) break;
        const ref = api.doc(db, 'users', session, 'characters', id);
        let conflict = null,
          applied = false,
          remoteValue = null;
        await api.runTransaction(db, async tx => {
          const snap = await tx.get(ref);
          const exists = snap.exists();
          const remote = exists ? canonical(snap.data().data) : null;
          remoteValue = remote;
          if (remote !== entry.base && !(entry.kind === 'upsert' && remote === canonical(entry.value))) {
            conflict = true;
            return;
          }
          if (entry.kind === 'delete') {
            if (exists) tx.delete(ref);
          } else tx.set(ref, { data: entry.value, updatedAt: api.serverTimestamp() });
          applied = true;
        });
        // Si hubo edición mientras se ejecutaba la transacción, no borrar la nueva operación.
        if (state.pending[id] !== entry) continue;
        if (conflict) {
          state.conflicts[id] = {
            id,
            kind: entry.kind,
            local: entry.kind === 'upsert' ? entry.value : null,
            remote: remoteValue === null ? null : JSON.parse(remoteValue),
            detectedAt: new Date().toISOString()
          };
          delete state.pending[id];
          if (remoteValue !== null) state.known[id] = remoteValue;
          else delete state.known[id];
          emit('conflicts', getConflicts());
        } else if (applied) {
          delete state.pending[id];
          if (entry.kind === 'delete') delete state.known[id];
          else state.known[id] = canonical(entry.value);
        }
        saveState();
      }
      status('Conectado · sincronización activa');
    } catch (err) {
      status('Pendiente de sincronizar');
      feedback('Cambios locales conservados. ' + err.message);
    } finally {
      busy = false;
      if (rerun) {
        rerun = false;
        schedule();
      }
    }
  }

  /* ---------- Conflictos ---------- */

  function getConflicts() {
    return Object.values(state?.conflicts || {});
  }

  /** Aplica la decisión del usuario. Devuelve { ok, message } para que la UI lo muestre. */
  function resolveConflict(id, choice) {
    const c = state?.conflicts?.[id];
    if (!c) return { ok: false, message: '' };
    // Punto de restauración obligatorio antes de mutar cualquier versión.
    const backup = {
      schema: 'genshin-bitacora-backup',
      version: 43,
      reason: 'pre-conflict-resolution',
      createdAt: new Date().toISOString(),
      characters: bridge.get(),
      cloudState: state
    };
    try {
      localStorage.setItem(`genshin-restore-${Date.now()}`, JSON.stringify(backup));
    } catch {
      return { ok: false, message: 'No se pudo crear el respaldo. No se aplicó la resolución.' };
    }
    const all = bridge.get().filter(x => x.id !== id);
    if (choice === 'local' && c.local) {
      all.push(c.local);
      state.pending[id] = { kind: 'upsert', value: c.local, base: c.remote ? canonical(c.remote) : null };
    } else if (choice === 'remote' && c.remote) {
      all.push(c.remote);
      delete state.pending[id];
    } else if (choice === 'local' && !c.local) {
      state.pending[id] = { kind: 'delete', base: c.remote ? canonical(c.remote) : null };
    } else if (choice === 'remote' && !c.remote) {
      delete state.pending[id];
    }
    delete state.conflicts[id];
    bridge.apply(all);
    state.local = Object.fromEntries(all.map(x => [x.id, canonical(x)]));
    saveState();
    emit('conflicts', getConflicts());
    schedule();
    return { ok: true, message: 'Resolución aplicada. Se creó un punto de restauración previo.' };
  }

  /* ---------- Imágenes (Storage) ---------- */

  async function uploadToStorage(uid, name, dataUrl, updatedAt) {
    const path = `users/${uid}/images/${encodeURIComponent(name)}`;
    await storageApi.uploadString(storageApi.ref(storageDb, path), dataUrl, 'data_url');
    await api.setDoc(api.doc(db, 'users', uid, 'images', encodeURIComponent(name)), { name, path, updatedAt });
    const entry = { ...(readImageMap()[name] || {}), name, data: dataUrl, custom: true, updatedAt, storagePath: path };
    putStoredImage(name, entry);
    return path;
  }

  /**
   * Guarda una imagen personalizada en local y, si hay sesión, la sube a Storage.
   * Devuelve { data, uploaded }.
   */
  async function saveImage(name, file) {
    if (!file || !file.type?.startsWith('image/')) throw new Error('Selecciona un archivo de imagen válido.');
    const data = await fileToDataUrl(file);
    const updatedAt = new Date().toISOString();
    putStoredImage(name, { name, data, updatedAt, custom: true });
    const canUpload = Boolean(user && storageDb);
    if (canUpload) await uploadToStorage(user.uid, name, data, updatedAt);
    return { data, uploaded: canUpload };
  }

  /* ---------- Autenticación ---------- */

  const ready = () => Boolean(auth);
  const notReady = () => Promise.resolve();

  function signIn(email, password) {
    return ready() ? authApi.signInWithEmailAndPassword(auth, email, password) : notReady();
  }
  function register(email, password) {
    return ready() ? authApi.createUserWithEmailAndPassword(auth, email, password) : notReady();
  }
  async function signInWithGoogle() {
    if (!ready()) return;
    try {
      await authApi.signInWithPopup(auth, new authApi.GoogleAuthProvider());
    } catch (err) {
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')
        return authApi.signInWithRedirect(auth, new authApi.GoogleAuthProvider());
      throw err;
    }
  }
  function resetPassword(email) {
    return ready() ? authApi.sendPasswordResetEmail(auth, email) : notReady();
  }
  function signOut() {
    return ready() ? authApi.signOut(auth) : notReady();
  }

  /* ---------- Ciclo de vida ---------- */

  /** Fuerza comparar la colección actual y reintentar la cola. */
  function syncNow() {
    if (bridge) markChanges(bridge.get());
    schedule();
  }

  /** La UI avisa de cambios de conectividad (eventos online/offline del navegador). */
  function setOnline(online) {
    if (!user) return;
    if (online) {
      status('Reconectando…');
      schedule();
    } else status('Sin conexión · datos locales');
  }

  /**
   * Arranca el servicio. `bridgeImpl` = { get(): Personaje[], apply(next: Personaje[]) }.
   * Nunca rechaza: los errores se informan con los eventos status/feedback.
   */
  async function init(bridgeImpl) {
    bridge = bridgeImpl;
    if (!bridge) return;
    if (!isConfigured(config)) {
      status('Modo local · configura Firebase');
      feedback('Configura js/services/firebase-config.js para activar la nube.');
      return;
    }
    try {
      const [app, authentication, firestore, storageMod] = await Promise.all([
        import(`${FIREBASE_SDK}/firebase-app.js`),
        import(`${FIREBASE_SDK}/firebase-auth.js`),
        import(`${FIREBASE_SDK}/firebase-firestore.js`),
        import(`${FIREBASE_SDK}/firebase-storage.js`)
      ]);
      authApi = authentication;
      api = { ...authentication, ...firestore };
      storageApi = storageMod;
      const firebaseApp = app.initializeApp(config);
      auth = authentication.getAuth(firebaseApp);
      db = firestore.getFirestore(firebaseApp);
      storageDb = storageMod.getStorage(firebaseApp);
      authentication.onAuthStateChanged(auth, connectSession, err => feedback(formatError(err)));
      status('Esperando inicio de sesión');
    } catch (err) {
      status('Modo local · Firebase no disponible');
      feedback('La aplicación sigue funcionando sin conexión. ' + err.message);
    }
  }

  function on(evt, fn) {
    listeners[evt].add(fn);
    return () => listeners[evt].delete(fn);
  }

  return {
    on,
    init,
    onLocalSave: markChanges,
    syncNow,
    setOnline,
    signIn,
    register,
    signInWithGoogle,
    resetPassword,
    signOut,
    getConflicts,
    resolveConflict,
    saveImage,
    isSignedIn: () => Boolean(user)
  };
}

/** Texto legible de un error de Firebase. */
export function formatError(err) {
  return (err?.code || 'Error') + ': ' + (err?.message || String(err));
}

/** Instancia única usada por la aplicación. */
export const cloud = createCloudService();
