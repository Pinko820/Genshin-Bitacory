/* Cola local de sincronización: estado, persistencia y resolución de conflictos. */

export function createQueueState() {
  return { local: {}, known: {}, pending: {}, conflicts: {}, docIds: {} };
}

export function queueKey(uid) {
  return `genshin-cloud-v4-${uid}`;
}

export function readQueueState(uid, storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(queueKey(uid));
    const parsed = raw ? JSON.parse(raw) : null;
    const base = createQueueState();
    if (!parsed || typeof parsed !== 'object') return base;
    for (const key of Object.keys(base)) {
      if (parsed[key] && typeof parsed[key] === 'object') base[key] = parsed[key];
    }
    return base;
  } catch {
    return createQueueState();
  }
}

export function saveQueueState(uid, state, storage = globalThis.localStorage) {
  if (!uid || !state || !storage) return;
  try {
    storage.setItem(queueKey(uid), JSON.stringify(state));
  } catch {
    return false;
  }
  return true;
}

export function markChanges(state, chars, canonical) {
  if (!state) return false;
  const current = Object.fromEntries(chars.map(c => [c.id, canonical(c)]));
  let changed = false;

  for (const [id, json] of Object.entries(current)) {
    if (state.local[id] !== json) {
      state.pending[id] = {
        kind: 'upsert',
        value: JSON.parse(json),
        base: state.known[id] ?? null
      };
      changed = true;
    }
  }

  for (const id of Object.keys(state.local)) {
    if (!(id in current)) {
      state.pending[id] = {
        kind: 'delete',
        base: state.known[id] ?? null
      };
      changed = true;
    }
  }

  state.local = current;
  return changed;
}

export function applyRemote(state, snapDocs, {
  getCharacters,
  applyCharacters,
  canonical,
  parseDocument,
  buildDocId
}) {
  if (!state) return;
  const map = new Map(getCharacters().map(c => [c.id, c]));
  const remoteByCharId = new Map();

  for (const d of snapDocs) {
    const raw = d.data();
    const parsed = parseDocument(raw, d.id);
    if (!parsed?.id) continue;

    const expectedDocId = buildDocId(parsed);
    const isLegacy = d.id !== expectedDocId || Boolean(raw?.data && !raw?.nombre);
    const prev = remoteByCharId.get(parsed.id);
    if (!prev || (prev.isLegacy && !isLegacy)) {
      remoteByCharId.set(parsed.id, { docId: d.id, raw, char: parsed, isLegacy });
    }
  }

  for (const id of Object.keys(state.known)) {
    if (!remoteByCharId.has(id) && !state.pending[id]) {
      map.delete(id);
      delete state.known[id];
      delete state.docIds[id];
    }
  }

  for (const [id, remoteEntry] of remoteByCharId) {
    state.docIds[id] = remoteEntry.docId;
    if (state.pending[id]) continue;

    const remoteJSON = canonical(remoteEntry.char);
    if (state.known[id] !== remoteJSON || !map.has(id)) {
      map.set(id, JSON.parse(remoteJSON));
    }
    state.known[id] = remoteJSON;

    if (remoteEntry.isLegacy) {
      state.pending[id] = {
        kind: 'upsert',
        value: JSON.parse(remoteJSON),
        base: remoteJSON
      };
    }
  }

  const arr = [...map.values()];
  applyCharacters(arr);
  state.local = Object.fromEntries(arr.map(c => [c.id, canonical(c)]));
}

export function getConflicts(state) {
  return Object.values(state?.conflicts || {});
}

export function resolveConflict(state, id, choice, {
  getCharacters,
  applyCharacters,
  canonical,
  writeBackup,
  saveState,
  schedule
}) {
  const conflict = state?.conflicts?.[id];
  if (!conflict) return { ok: false, message: '' };

  const backup = {
    schema: 'genshin-bitacora-backup',
    version: 43,
    reason: 'pre-conflict-resolution',
    createdAt: new Date().toISOString(),
    characters: getCharacters(),
    cloudState: state
  };
  if (!writeBackup(backup)) {
    return { ok: false, message: 'No se pudo crear el respaldo. No se aplicó la resolución.' };
  }

  const all = getCharacters().filter(x => x.id !== id);
  if (choice === 'local' && conflict.local) {
    all.push(conflict.local);
    state.pending[id] = {
      kind: 'upsert',
      value: conflict.local,
      base: conflict.remote ? canonical(conflict.remote) : null
    };
  } else if (choice === 'remote' && conflict.remote) {
    all.push(conflict.remote);
    delete state.pending[id];
  } else if (choice === 'local' && !conflict.local) {
    state.pending[id] = {
      kind: 'delete',
      base: conflict.remote ? canonical(conflict.remote) : null
    };
  } else if (choice === 'remote' && !conflict.remote) {
    delete state.pending[id];
  }

  delete state.conflicts[id];
  applyCharacters(all);
  state.local = Object.fromEntries(all.map(x => [x.id, canonical(x)]));
  saveState();
  schedule();
  return { ok: true, message: 'Resolución aplicada. Se creó un punto de restauración previo.' };
}

export function createQueueManager({
  canonical,
  getCharacters,
  applyCharacters,
  parseDocument,
  buildDocId,
  feedback,
  schedule,
  onConflicts = () => {},
  storage = globalThis.localStorage
}) {
  let uid = null;
  let state = null;

  const saveState = () => {
    if (!uid || !state) return;
    if (saveQueueState(uid, state, storage) === false) {
      feedback('No se pudo guardar la cola local. Exporta un respaldo JSON.');
    }
  };

  const setUser = nextUid => {
    uid = nextUid;
    state = nextUid ? readQueueState(nextUid, storage) : null;
  };

  const mark = chars => {
    if (!state || !uid) return;
    markChanges(state, chars, canonical);
    saveState();
    schedule();
  };

  const apply = docs => {
    if (!state) return;
    applyRemote(state, docs, {
      getCharacters,
      applyCharacters,
      canonical,
      parseDocument,
      buildDocId
    });
    saveState();
  };

  const resolve = (id, choice) => {
    if (!state) return { ok: false, message: '' };
    const result = resolveConflict(state, id, choice, {
      getCharacters,
      applyCharacters,
      canonical,
      writeBackup: backup => {
        try {
          storage.setItem(`genshin-restore-${Date.now()}`, JSON.stringify(backup));
          return true;
        } catch {
          return false;
        }
      },
      saveState,
      schedule
    });
    onConflicts(getConflicts(state));
    return result;
  };

  return {
    setUser,
    markChanges: mark,
    applyRemote: apply,
    resolveConflict: resolve,
    getConflicts: () => getConflicts(state),
    getState: () => state,
    saveState
  };
}
