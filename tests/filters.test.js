// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { filterCharacters, levelOf, matchesLevelBucket, selectionState } from '../js/domain/filters.js';
import { collectSetNames } from '../js/domain/core.js';
import { GSets } from '../js/sets.js';

const chars = [
	{ id: 'a', nombre: 'Razor', elemento: 'Electro', rareza: 4, nivel: '90/90', artefactos: [{ conjunto: 'Gladiador' }] },
	{ id: 'b', nombre: 'Ayaka', elemento: 'Cryo', rareza: 5, nivel: '80/90', artefactos: [{ conjunto: 'gladiador' }, { conjunto: 'Hado' }] },
	{ id: 'c', nombre: 'Bennett', elemento: 'Pyro', rareza: 4, nivel: '40/50' },
	{ id: 'd', nombre: 'Ñoño', elemento: 'Geo', rareza: 4, nivel: '1/20' }
];
const ids = list => list.map(c => c.id);

test('sin criterios devuelve todos (copia nueva)', () => {
	const r = filterCharacters(chars);
	assert.deepEqual(ids(r), ['a', 'b', 'c', 'd']);
	assert.notEqual(r, chars);
});

test('búsqueda por nombre sin distinguir mayúsculas', () => {
	assert.deepEqual(ids(filterCharacters(chars, { query: 'AYA' })), ['b']);
	assert.deepEqual(ids(filterCharacters(chars, { query: 'ñoÑ' })), ['d']);
	assert.deepEqual(ids(filterCharacters(chars, { query: 'zzz' })), []);
});

test('filtro por elemento y rareza (rareza como texto o número)', () => {
	assert.deepEqual(ids(filterCharacters(chars, { element: 'Cryo' })), ['b']);
	assert.deepEqual(ids(filterCharacters(chars, { rarity: '4' })), ['a', 'c', 'd']);
	assert.deepEqual(ids(filterCharacters(chars, { rarity: 5 })), ['b']);
});

test('filtro por rango de nivel', () => {
	assert.deepEqual(ids(filterCharacters(chars, { level: '1' })), ['d']);
	assert.deepEqual(ids(filterCharacters(chars, { level: '40' })), ['c']);
	assert.deepEqual(ids(filterCharacters(chars, { level: '70' })), ['b']);
	assert.deepEqual(ids(filterCharacters(chars, { level: '90' })), ['a']);
});

test('los criterios se combinan con AND', () => {
	assert.deepEqual(ids(filterCharacters(chars, { rarity: '4', level: '90', element: 'Electro' })), ['a']);
	assert.deepEqual(ids(filterCharacters(chars, { rarity: '5', element: 'Pyro' })), []);
});

test('levelOf lee el nivel actual y tolera datos raros', () => {
	assert.equal(levelOf({ nivel: '80/90' }), 80);
	assert.equal(levelOf({ nivel: 'abc' }), 0);
	assert.equal(levelOf({}), 0);
	assert.equal(matchesLevelBucket({ nivel: '10/20' }, ''), true);
});

test('entrada no-arreglo no rompe', () => {
	assert.deepEqual(filterCharacters(undefined, { query: 'x' }), []);
});

test('selectionState: marcado, indeterminado y vacío', () => {
	assert.deepEqual(selectionState([], new Set(['a'])), { checked: false, indeterminate: false });
	assert.deepEqual(selectionState(chars, new Set(ids(chars))), { checked: true, indeterminate: false });
	assert.deepEqual(selectionState(chars, new Set(['a'])), { checked: false, indeterminate: true });
	assert.deepEqual(selectionState(chars, new Set()), { checked: false, indeterminate: false });
});

test('collectSetNames deduplica por clave, respeta mayúsculas del primero y ordena en español', () => {
	const names = collectSetNames(chars, { artefactos: [{ conjunto: 'Zeta' }, { conjunto: '  hado ' }] }, GSets);
	assert.deepEqual(names, ['Gladiador', 'Hado', 'Zeta']);
});
