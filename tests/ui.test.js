// node --test tests/
// v4.9.6: los módulos de UI usan delegación (addEventListener en contenedores), no handlers
// `elemento.onclick = …` repartidos, y solo la capa de UI toca el DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const strip = src => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const read = (dir, f) => strip(readFileSync(new URL(`../js/${dir}/${f}`, import.meta.url), 'utf8'));
const files = dir => readdirSync(new URL(`../js/${dir}/`, import.meta.url)).filter(f => f.endsWith('.js'));

test('UI: sin handlers por propiedad (.onclick/.onchange/.onsubmit =)', () => {
	for (const f of files('ui')) assert.ok(!/\.on(click|change|input|submit)\s*=/.test(read('ui', f)), `${f} usa .onX =`);
});

test('estado: store y acciones no tocan el DOM ni localStorage', () => {
	for (const f of files('state')) {
		assert.ok(!/\b(document|window|localStorage)\b/.test(read('state', f)), `${f} toca DOM/storage`);
	}
});
