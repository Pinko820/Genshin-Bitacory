/* Fachada pública de sincronización opcional con Firebase. */
import { normalize } from '../domain/core.js';
import { firebaseConfig } from './firebase-config.js';
import { readImageMap, putStoredImage, fileToDataUrl } from './images.js';
import { createQueueManager } from './cloud/queue.js';
import { createFirestoreSync, fromFirestoreDoc } from './cloud/firestoreSync.js';
import { createAuthController } from './cloud/auth.js';
import { createImageStorage } from './cloud/imageStorage.js';

const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/11.10.0';

export function canonical(x) {
  const { conjuntosActivos, ...src } = normalize(x);
  return JSON.stringify(src);
}

export function isConfigured(config = firebaseConfig) {
  return Boolean(config?.apiKey && config.apiKey !== 'REEMPLAZAR' && config.projectId !== 'REEMPLAZAR');
}

export function buildDocId(character) {
  const slug = (character?.nombre || 'personaje')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'personaje';

  const shortId = String(character?.id || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 6)
    .toLowerCase();

  return shortId ? `${slug}_${shortId}` : slug;
}

export function createCloudService({ config = firebaseConfig } = {}) {
  const listeners = { status: new Set(), feedback: new Set(), user: new Set(), conflicts: new Set() };
  const emit = (evt, payload) => listeners[evt].forEach(fn => fn(payload));
  const status = msg => emit('status', msg);
  const feedback = msg => emit('feedback', msg);

  let bridge = null,
    authController = null,
    api = null,
    auth = null,
    db = null,
    firestoreSync = null,
    user = null,
    stopListener = null,
    stopImageListener = null,
    busy = false,
    rerun = false,
    remoteLoaded = false,
    queueTimer = null;

  const imageStorage = createImageStorage({
    readImageMap,
    putStoredImage,
    fileToDataUrl,
    onWarn: (message, err) => console.warn(message, err)
  });

  function schedule() {
    clearTimeout(queueTimer);
    queueTimer = setTimeout(sync, 250);
  }

  const queue = createQueueManager({
    canonical,
    getCharacters: () => bridge?.get() || [],
    applyCharacters: next => bridge?.apply(next),
    parseDocument: fromFirestoreDoc,
    buildDocId,
    feedback,
    schedule,
    onConflicts: items => emit('conflicts', items),
    storage: globalThis.localStorage
  });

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
      queue.setUser(null);
      status('Modo local');
      return;
    }

    queue.setUser(u.uid);
    queue.markChanges(bridge.get());
    status('Conectando…');

    const col = api.collection(db, 'users', u.uid, 'characters');
    stopListener = api.onSnapshot(
      col,
      snap => {
        remoteLoaded = true;
        queue.applyRemote(snap.docs);
        status(navigator.onLine ? 'Conectado · sincronización activa' : 'Sin conexión · datos locales');
        schedule();
      },
      err => {
        remoteLoaded = false;
        status('Error de sincronización');
        feedback(err.message);
      }
    );

    stopImageListener = imageStorage.subscribeMetadata(u.uid);

    await imageStorage.resumePending(u.uid);
  }

  async function sync() {
    if (busy) {
      rerun = true;
      return;
    }
    const state = queue.getState();
    if (!user || !state || !remoteLoaded || !navigator.onLine) return;
    busy = true;

    try {
      await firestoreSync.sync({ state, user });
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

  function syncNow() {
    if (bridge) queue.markChanges(bridge.get());
    schedule();
  }

  function setOnline(online) {
    if (!user) return;
    if (online) {
      status('Reconectando…');
      schedule();
    } else status('Sin conexión · datos locales');
  }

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
      api = { ...authentication, ...firestore };
      const firebaseApp = app.initializeApp(config);
      auth = authentication.getAuth(firebaseApp);
      db = firestore.getFirestore(firebaseApp);
      const storageDb = storageMod.getStorage(firebaseApp);
      imageStorage.setSdk({ api, db, storageApi: storageMod, storageDb });
      firestoreSync = createFirestoreSync({
        api,
        db,
        canonical,
        buildDocId,
        onStateChange: queue.saveState,
        onConflicts: items => emit('conflicts', items)
      });
      authController = createAuthController({
        authApi: authentication,
        auth,
        onUser: connectSession,
        onAuthError: err => feedback(formatError(err))
      });
      authController.listen();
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

  const notReady = () => Promise.resolve();

  return {
    on,
    init,
    onLocalSave: chars => queue.markChanges(chars),
    syncNow,
    setOnline,
    signIn: (email, password) => authController ? authController.signIn(email, password) : notReady(),
    register: (email, password) => authController ? authController.register(email, password) : notReady(),
    signInWithGoogle: () => authController ? authController.signInWithGoogle() : notReady(),
    resetPassword: email => authController ? authController.resetPassword(email) : notReady(),
    signOut: () => authController ? authController.signOut() : notReady(),
    getConflicts: () => queue.getConflicts(),
    resolveConflict: (id, choice) => queue.resolveConflict(id, choice),
    saveImage: (name, file) => imageStorage.saveImage(name, file, user),
    isSignedIn: () => Boolean(user)
  };
}

export function formatError(err) {
  return (err?.code || 'Error') + ': ' + (err?.message || String(err));
}

export const cloud = createCloudService();
