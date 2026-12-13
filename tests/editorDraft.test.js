// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, slots } from '../js/domain/core.js';
import {
	setPath,
	readFormInto,
	syncDraftFromForm,
	createDraftController
} from '../js/ui/editor/draft.js';

const control = (path, value, type = 'text') => ({
	dataset: { path },
	type,
	value: String(value),
	trim: () => String(value).trim()
});

const formFields = controls => ({
	querySelectorAll: () => controls
});

test('setPath escribe rutas anidadas y crea arrays por índices', () => {
	const obj = {};
	setPath(obj, 'arma.subestadistica.tipo', 'ATQ %');
	setPath(obj, 'artefactos.2.principal.tipo', 'Vida');

	assert.equal(obj.arma.subestadistica.tipo, 'ATQ %');
	assert.ok(Array.isArray(obj.artefactos));
	assert.equal(obj.artefactos[2].principal.tipo, 'Vida');
});

test('readFormInto sincroniza arma, talentos y los cinco slots', () => {
	const draft = defaults();
	const controls = [
		control('arma.nombre', 'Arco de Favonius'),
		control('arma.nivel', '80/90'),
		control('arma.refinamiento', '3', 'number'),
		control('arma.ataqueBase', '510', 'number'),
		control('arma.subestadistica.tipo', 'ATQ %'),
		control('arma.subestadistica.valor', '41.3', 'number'),
		control('talentos.normal', '9', 'number'),
		control('talentos.elemental', '10', 'number'),
		control('talentos.definitiva', '11', 'number')
	];

	slots.forEach((slot, i) => {
		controls.push(
			control(`artefactos.${i}.nombre`, `Artefacto ${i}`),
			control(`artefactos.${i}.nivel`, String(i * 4), 'number'),
			control(`artefactos.${i}.conjunto`, 'Final del Gladiador'),
			control(`artefactos.${i}.principal.tipo`, i === 0 ? 'Vida' : i === 1 ? 'ATQ' : 'ATQ %'),
			control(`artefactos.${i}.principal.valor`, String(i + 1), 'number')
		);
	});

	readFormInto(draft, formFields(controls));

	assert.equal(draft.arma.nombre, 'Arco de Favonius');
	assert.equal(draft.arma.refinamiento, 3);
	assert.equal(draft.arma.subestadistica.valor, 41.3);
	assert.deepEqual(
		[draft.talentos.normal, draft.talentos.elemental, draft.talentos.definitiva],
		[9, 10, 11]
	);
	assert.deepEqual(draft.artefactos.map(a => a.ranura), slots);
	assert.deepEqual(draft.artefactos.map(a => a.nivel), [0, 4, 8, 12, 16]);
	assert.deepEqual(draft.artefactos.map(a => a.conjunto), Array(5).fill('Final del Gladiador'));
});

test('syncDraftFromForm actualiza el borrador y recalcula conjuntos', () => {
	const draft = defaults();
	const controls = slots.flatMap((_, i) => [
		control(`artefactos.${i}.conjunto`, 'Final del Gladiador'),
		control(`artefactos.${i}.principal.tipo`, i === 0 ? 'Vida' : i === 1 ? 'ATQ' : 'ATQ %'),
		control(`artefactos.${i}.principal.valor`, String(i + 1), 'number')
	]);

	const result = syncDraftFromForm(draft, formFields(controls));

	assert.equal(result, draft);
	assert.equal(draft.conjuntosActivos.tipo, 'cuatro_piezas');
	assert.equal(draft.conjuntosActivos.conjuntos[0].nombre, 'Final del Gladiador');
	assert.deepEqual(draft.artefactos.map(a => a.ranura), slots);
});

test('createDraftController aisla el estado entre aperturas y cierres', () => {
	const controller = createDraftController();
	const first = defaults();
	const second = defaults();
	first.nombre = 'Primero';
	second.nombre = 'Segundo';

	controller.set(first);
	controller.setImage('data:image/png;base64,uno');
	assert.equal(controller.get(), first);
	assert.equal(controller.get().imagen, 'data:image/png;base64,uno');

	controller.clear();
	assert.equal(controller.get(), null);

	controller.set(second);
	assert.equal(controller.get(), second);
	assert.equal(controller.get().nombre, 'Segundo');
	assert.equal(controller.get().imagen, undefined);
	controller.clearImage();
	assert.equal(controller.get().imagen, undefined);
});
