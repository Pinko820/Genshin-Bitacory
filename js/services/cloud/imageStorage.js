/* Imágenes en Firebase Storage y metadatos de imágenes. */

export function createImageStorage({
  readImageMap,
  putStoredImage,
  fileToDataUrl,
  onWarn = () => {}
}) {
  let api = null,
    db = null,
    storageApi = null,
    storageDb = null;

  function setSdk({ api: nextApi, db: nextDb, storageApi: nextStorageApi, storageDb: nextStorageDb }) {
    api = nextApi;
    db = nextDb;
    storageApi = nextStorageApi;
    storageDb = nextStorageDb;
  }

  async function uploadToStorage(uid, name, dataUrl, updatedAt) {
    const path = `users/${uid}/images/${encodeURIComponent(name)}`;
    await storageApi.uploadString(storageApi.ref(storageDb, path), dataUrl, 'data_url');
    await api.setDoc(api.doc(db, 'users', uid, 'images', encodeURIComponent(name)), { name, path, updatedAt });
    const entry = {
      ...(readImageMap()[name] || {}),
      name,
      data: dataUrl,
      custom: true,
      updatedAt,
      storagePath: path
    };
    putStoredImage(name, entry);
    return path;
  }

  async function saveImage(name, file, user) {
    if (!file || !file.type?.startsWith('image/')) {
      throw new Error('Selecciona un archivo de imagen válido.');
    }
    const data = await fileToDataUrl(file);
    const updatedAt = new Date().toISOString();
    putStoredImage(name, { name, data, updatedAt, custom: true });
    const canUpload = Boolean(user && storageDb && storageApi && api && db);
    if (canUpload) await uploadToStorage(user.uid, name, data, updatedAt);
    return { data, uploaded: canUpload };
  }

  function subscribeMetadata(uid) {
    if (!api || !db) return null;
    const imageCol = api.collection(db, 'users', uid, 'images');
    return api.onSnapshot(
      imageCol,
      async snap => {
        for (const d of snap.docs) {
          const meta = d.data();
          if (readImageMap()[meta.name]?.custom) continue;
          try {
            const url = await storageApi.getDownloadURL(storageApi.ref(storageDb, meta.path));
            putStoredImage(meta.name, {
              name: meta.name,
              data: url,
              storagePath: meta.path,
              custom: true,
              updatedAt: meta.updatedAt
            });
          } catch (err) {
            onWarn('No se pudo recuperar imagen', err);
          }
        }
      },
      err => onWarn('Sincronización de metadatos de imágenes', err)
    );
  }

  async function resumePending(uid) {
    if (!api || !db || !storageApi || !storageDb) return;
    for (const [name, item] of Object.entries(readImageMap())) {
      if (!item?.custom || item.storagePath || !item.data?.startsWith('data:')) continue;
      try {
        await uploadToStorage(uid, name, item.data, item.updatedAt || new Date().toISOString());
      } catch (err) {
        onWarn('Subida de imagen pendiente', err);
      }
    }
  }

  return { setSdk, uploadToStorage, saveImage, subscribeMetadata, resumePending };
}
