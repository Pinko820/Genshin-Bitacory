// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import {
	createQueueState,
	markChanges,
	applyRemote,
	saveQueueState,
	readQueueState
} from '../js/services/cloud/queue.js';
import { createFirestoreSync } from '../js/services/cloud/firestoreSync.js';

const canonical = value => JSON.stringify(value);

test('markChanges detecta altas, cambios y bajas locales', () => {
	const state = createQueueState();
	state.local.a = canonical({ id: 'a', nombre: 'Anterior' });
	state.known.a = state.local.a;

	assert.equal(markChanges(state, [{ id: 'a', nombre: 'Actual' }], canonical), true);
	assert.equal(state.pending.a.kind, 'upsert');
	assert.equal(state.pending.a.value.nombre, 'Actual');
	assert.equal(state.pending.a.base, state.known.a);

	assert.equal(markChanges(state, [], canonical), true);
	assert.equal(state.pending.a.kind, 'delete');
	assert.equal(state.pending.a.base, state.known.a);
	assert.deepEqual(state.local, {});
});

test('applyRemote aplica cambios remotos sin conflicto', () => {
	const state = createQueueState();
	const applied = [];

	applyRemote(state, [{ id: 'a', data: () => ({ id: 'a', nombre: 'Remoto' }) }], {
		getCharacters: () => [{ id: 'a', nombre: 'Local' }],
		applyCharacters: chars => applied.push(chars),
		canonical,
		parseDocument: raw => raw,
		buildDocId: parsed => parsed.id
	});

	assert.equal(applied.length, 1);
	assert.equal(applied[0][0].nombre, 'Remoto');
	assert.equal(state.known.a, canonical({ id: 'a', nombre: 'Remoto' }));
	assert.equal(state.local.a, state.known.a);
	assert.deepEqual(state.pending, {});
	assert.deepEqual(state.conflicts, {});
});

test('createFirestoreSync registra conflictos si local y remoto cambiaron', async () => {
	const state = createQueueState();
	const base = { id: 'a', nombre: 'Anterior' };
	const local = { id: 'a', nombre: 'Local' };
	const remote = {
		id: 'a',
		nombre: 'Remoto',
		elemento: 'Electro',
		rareza: 4,
		nivel: '90/90',
		perfil: 'personalizado',
		build: {}
	};
	state.known.a = canonical(base);
	markChanges(state, [local], canonical);

	const targetRef = { path: 'users/u/characters/a' };
	const targetSnap = {
		exists: () => true,
		data: () => remote,
		id: 'a'
	};
	const api = {
		doc: () => targetRef,
		serverTimestamp: () => 'timestamp',
		runTransaction: async (_db, fn) => fn({
			get: async () => targetSnap
		})
	};
	const conflicts = [];
	let saved = 0;
	const sync = createFirestoreSync({
		api,
		db: {},
		canonical,
		buildDocId: value => value.id,
		onStateChange: () => saved++,
		onConflicts: items => conflicts.push(items)
	});

	await sync.sync({ state, user: { uid: 'u' } });

	assert.equal(state.pending.a, undefined);
	assert.equal(state.conflicts.a.local.nombre, 'Local');
	assert.equal(state.conflicts.a.remote.nombre, 'Remoto');
	assert.equal(conflicts.length, 1);
	assert.equal(conflicts[0][0].id, 'a');
	assert.equal(saved, 1);
});

test('saveQueueState persiste pending y conflicts para recuperarlos', () => {
	const values = new Map();
	const storage = {
		getItem: key => values.has(key) ? values.get(key) : null,
		setItem: (key, value) => values.set(key, String(value))
	};
	const state = createQueueState();
	state.pending.a = {
		kind: 'upsert',
		value: { id: 'a', nombre: 'Local' },
		base: canonical({ id: 'a', nombre: 'Anterior' })
	};
	state.conflicts.a = {
		id: 'a',
		local: { id: 'a', nombre: 'Local' },
		remote: { id: 'a', nombre: 'Remoto' },
		detectedAt: '2026-12-12T00:00:00.000Z'
	};

	assert.equal(saveQueueState('u', state, storage), true);
	const recovered = readQueueState('u', storage);

	assert.deepEqual(recovered.pending.a, state.pending.a);
	assert.deepEqual(recovered.conflicts.a, state.conflicts.a);
	assert.deepEqual(recovered.local, {});
	assert.deepEqual(recovered.known, {});
	assert.deepEqual(recovered.docIds, {});
});
