// node --test tests/
// v4.9.5: estado único (js/state/store.js) y acciones (js/state/actions.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, store, selectActive, selectVisible, selectSelected } from '../js/state/store.js';
import * as actions from '../js/state/actions.js';
import { normalize } from '../js/domain/core.js';

const ch = (id, nombre, elemento = 'Electro', rareza = 4) => normalize({ id, nombre, elemento, rareza, nivel: '90/90' });

test('setState avisa solo a los suscriptores de las claves que cambian', () => {
	const s = createStore({ a: 1, b: 1 });
	const calls = { all: 0, a: 0, b: 0 };
	s.subscribe(() => calls.all++);
	s.subscribe(() => calls.a++, ['a']);
	const off = s.subscribe(() => calls.b++, 'b');
	s.setState({ a: 2 });
	s.setState({ a: 2 }); // sin cambios → sin aviso
	s.setState(st => ({ b: st.b + 1 }));
	off();
	s.setState({ b: 5 });
	assert.deepEqual(calls, { all: 3, a: 1, b: 1 });
	assert.ok(Object.isFrozen(s.getState()));
});

test('acciones: selección, filtros y personaje activo', () => {
	actions.hydrate({ characters: [ch('a', 'Razor'), ch('b', 'Bennett', 'Pyro')], history: {}, activeId: 'zzz', selectedIds: ['b', 'fantasma'] });
	let st = store.getState();
	assert.equal(st.activeId, 'a', 'activo inexistente → primero');
	assert.deepEqual([...st.selectedIds], ['b'], 'se descartan ids que ya no existen');
	actions.selectCharacter('b');
	assert.equal(selectActive(store.getState()).nombre, 'Bennett');
	actions.toggleElementFilter('Pyro');
	assert.deepEqual(selectVisible(store.getState()).map(c => c.id), ['b']);
	actions.setVisibleSelected(false);
	assert.equal(store.getState().selectedIds.size, 0);
	actions.toggleElementFilter('Pyro');
	assert.equal(store.getState().filters.element, '', 'segundo clic quita el filtro');
	actions.setVisibleSelected(true);
	assert.equal(selectSelected(store.getState()).length, 2);
});

test('acciones: guardar, historial, restaurar, borrar y aviso a la nube', () => {
	const sent = [];
	const off = actions.onLocalChange(chars => sent.push(chars.length));
	actions.hydrate({ characters: [ch('a', 'Razor')], history: {} });
	const before = store.getState().characters;
	actions.saveCharacter({ ...ch('a', 'Razor 2') });
	assert.notEqual(store.getState().characters, before, 'nuevo array, sin mutar');
	assert.equal(store.getState().history.a.length, 1);
	actions.restoreVersion('a', 0);
	assert.equal(store.getState().characters[0].nombre, 'Razor');
	assert.equal(store.getState().history.a.length, 2);
	actions.saveCharacter(ch('c', 'Xiangling', 'Pyro'));
	assert.equal(store.getState().activeId, 'c');
	actions.deleteCharacter('c');
	assert.equal(store.getState().activeId, 'a');
	actions.applyRemoteCharacters([ch('a', 'Remoto')]);
	assert.equal(store.getState().characters[0].nombre, 'Remoto');
	assert.deepEqual(sent, [1, 1, 2, 1], 'los cambios remotos no se reenvían a la nube');
	off();
});
