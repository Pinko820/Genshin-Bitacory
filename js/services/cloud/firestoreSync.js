/* Sincronización con Firestore: transacciones y migración de documentos. */
import { normalize } from '../../domain/core.js';

const ROOT_KEYS = new Set(['id', 'nombre', 'elemento', 'rareza', 'nivel', 'perfil']);

export function toFirestoreDoc(character, serverTimestamp) {
  const { conjuntosActivos, ...clean } = normalize(character);
  const root = { updatedAt: serverTimestamp };
  const build = {};

  for (const [key, val] of Object.entries(clean)) {
    if (ROOT_KEYS.has(key)) root[key] = val;
    else build[key] = val;
  }

  root.build = build;
  return root;
}

export function fromFirestoreDoc(rawDoc, fallbackDocId) {
  if (!rawDoc || typeof rawDoc !== 'object') return null;

  if (rawDoc.data && typeof rawDoc.data === 'object' && !rawDoc.nombre) {
    return normalize({ id: fallbackDocId, ...rawDoc.data });
  }

  const { build, updatedAt, ...rootFields } = rawDoc;
  return normalize({
    id: fallbackDocId,
    ...(build && typeof build === 'object' ? build : {}),
    ...rootFields
  });
}

export function createFirestoreSync({
  api,
  db,
  canonical,
  buildDocId,
  onStateChange,
  onConflicts
}) {
  async function sync({ state, user }) {
    if (!state || !user || !api || !db) return;

    const session = user.uid;
    for (const [id, entry] of Object.entries({ ...state.pending })) {
      if (!user || user.uid !== session) break;

      const targetDocId =
        entry.kind === 'upsert'
          ? buildDocId(entry.value)
          : state.docIds[id] || id;

      const prevDocId = state.docIds[id];
      const targetRef = api.doc(db, 'users', session, 'characters', targetDocId);
      const legacyRef = prevDocId && prevDocId !== targetDocId
        ? api.doc(db, 'users', session, 'characters', prevDocId)
        : null;

      let conflict = null,
        applied = false,
        remoteValue = null;

      await api.runTransaction(db, async tx => {
        const targetSnap = await tx.get(targetRef);
        const legacySnap = legacyRef ? await tx.get(legacyRef) : null;
        const activeSnap = targetSnap.exists()
          ? targetSnap
          : legacySnap?.exists()
            ? legacySnap
            : null;

        const remote = activeSnap
          ? canonical(fromFirestoreDoc(activeSnap.data(), activeSnap.id))
          : null;
        remoteValue = remote;

        if (remote !== entry.base && !(entry.kind === 'upsert' && remote === canonical(entry.value))) {
          conflict = true;
          return;
        }

        if (entry.kind === 'delete') {
          if (targetSnap.exists()) tx.delete(targetRef);
          if (legacySnap?.exists()) tx.delete(legacyRef);
        } else {
          tx.set(targetRef, toFirestoreDoc(entry.value, api.serverTimestamp()));
          if (legacySnap?.exists()) tx.delete(legacyRef);
        }
        applied = true;
      });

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
        onConflicts(Object.values(state.conflicts));
      } else if (applied) {
        delete state.pending[id];
        if (entry.kind === 'delete') {
          delete state.known[id];
          delete state.docIds[id];
        } else {
          state.known[id] = canonical(entry.value);
          state.docIds[id] = targetDocId;
        }
      }
      onStateChange();
    }
  }

  return { sync };
}
