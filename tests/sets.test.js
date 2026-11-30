// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { GSets } from '../js/sets.js';
import { computeSets, calcularConjuntos, setsStateOf, setSummaryOf, slots } from '../js/domain/core.js';

// Conjuntos de prueba propios: los tests no dependen del contenido de data/sets.js.
GSets.registerSet({
	nombre: 'Test Alfa', aliases: ['Alpha Test'],
	bonos: { 2: 'Bono 2p alfa', 4: 'Bono 4p alfa' }
});
GSets.registerSet({ nombre: 'Test Beta', umbrales: [2], bonos: { 2: 'Bono 2p beta' } });

const arts = names => slots.map((ranura, i) => ({ ranura, conjunto: names[i] ?? '' }));

test('GSets.keyOf ignora acentos, mayúsculas, signos y espacios dobles', () => {
	assert.equal(GSets.keyOf('  Caballería   Sanguinaria! '), 'caballeria sanguinaria');
	assert.equal(GSets.keyOf(null), '');
});

test('4 piezas del mismo conjunto activan los bonos de 2 y 4', () => {
	const s = computeSets(arts(['Test Alfa', 'Test Alfa', 'Test Alfa', 'Test Alfa', 'Otro']));
	assert.equal(s.tipo, 'cuatro_piezas');
	assert.deepEqual(s.conjuntos[0].bonosActivos, [2, 4]);
	assert.equal(s.patron, '4+1');
	assert.equal(s.equipadas, 5);
});

test('los alias del catálogo se agrupan con el nombre canónico', () => {
	const s = computeSets(arts(['Test Alfa', 'alpha test', 'ALPHA   TEST']));
	assert.equal(s.conjuntos.length, 1);
	assert.equal(s.conjuntos[0].nombre, 'Test Alfa');
	assert.equal(s.conjuntos[0].piezas, 3);
	assert.equal(s.sinConjunto.length, 2);
});

test('2+2 con conjuntos distintos', () => {
	const s = computeSets(arts(['Test Alfa', 'Test Alfa', 'Test Beta', 'Test Beta', '']));
	assert.equal(s.tipo, 'dos_mas_dos');
	assert.equal(s.bonosActivos.length, 2);
	assert.equal(setSummaryOf({ artefactos: arts(['Test Alfa', 'Test Alfa', 'Test Beta', 'Test Beta']) }),
		'Test Alfa (2p) + Test Beta (2p)');
});

test('una sola pieza no activa bonos; queda como suelta', () => {
	const s = computeSets(arts(['Test Alfa']));
	assert.equal(s.tipo, 'sin_bono');
	assert.deepEqual(s.sueltas, [{ ranura: 'Flor', conjunto: 'Test Alfa' }]);
	assert.equal(s.conjuntos[0].faltanParaSiguiente, 1);
});

test('un conjunto fuera del catálogo usa los umbrales por defecto', () => {
	const s = computeSets(arts(['Inventado', 'Inventado']));
	assert.equal(s.conjuntos[0].catalogo, false);
	assert.equal(s.conjuntos[0].activo, true);
});

test('compute con slots ignora ranuras desconocidas y duplicadas', () => {
	const s = computeSets([
		{ ranura: 'Flor', conjunto: 'Test Alfa' },
		{ ranura: 'Flor', conjunto: 'Test Alfa' },
		{ ranura: 'Anillo', conjunto: 'Test Alfa' }
	]);
	assert.equal(s.equipadas, 1);
});

test('compute tolera entradas inválidas', () => {
	assert.equal(computeSets(undefined).tipo, 'sin_bono');
	assert.equal(computeSets([null, 5, 'x']).equipadas, 0);
});

test('el resultado es JSON-seguro (apto para Firestore)', () => {
	const s = computeSets(arts(['Test Alfa', 'Test Alfa']));
	assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

test('calcularConjuntos acepta personaje o lista; setsStateOf prefiere el estado guardado', () => {
	const lista = arts(['Test Alfa', 'Test Alfa']);
	assert.deepEqual(calcularConjuntos(lista), calcularConjuntos({ artefactos: lista }));
	const guardado = { conjuntos: [], tipo: 'sin_bono', marca: 1 };
	assert.equal(setsStateOf({ conjuntosActivos: guardado, artefactos: lista }), guardado);
	assert.equal(setsStateOf({ artefactos: lista }).tipo, 'dos_piezas');
});

test('withDescriptions y formatBonuses leen las descripciones del catálogo', () => {
	const estado = computeSets(arts(['Test Alfa', 'Test Alfa', 'Test Alfa', 'Test Alfa']));
	const desc = GSets.withDescriptions(estado);
	assert.deepEqual(desc.map(b => b.descripcion), ['Bono 2p alfa', 'Bono 4p alfa']);
	const f = GSets.formatBonuses(estado);
	assert.equal(f.items[0].badgeClass, 'p4');
	assert.equal(f.items[0].texto, '2p: Bono 2p alfa · 4p: Bono 4p alfa');
});

test('renderHTML escapa HTML y muestra el aviso cuando no hay bonos', () => {
	GSets.registerSet({ nombre: '<b>X</b>', umbrales: [2], bonos: { 2: '<i>y</i>' } });
	const html = GSets.renderHTML({ artefactos: arts(['<b>X</b>', '<b>X</b>']) });
	assert.ok(!html.includes('<b>X</b>') && !html.includes('<i>y</i>'));
	assert.match(GSets.renderHTML([]), /Equipa 2 o 4 piezas/);
});

test('registerSet exige nombre', () => {
	assert.throws(() => GSets.registerSet({ nombre: '  ' }), /nombre/);
});
