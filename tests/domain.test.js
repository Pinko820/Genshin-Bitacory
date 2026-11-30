// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { n, canonicalType, normalize, totalStats, formatExportFilename, slots } from '../js/domain/core.js';
import { cv, derived, quality, compareRows, markdown, mainStatText } from '../js/domain/analyzer.js';

const sample = () => normalize({
	nombre: 'Razor', elemento: 'Electro', rareza: 4, nivel: '90/90',
	atributos: { vida: { base: 1000, extra: 200 }, ataque: { base: 300, extra: 100 }, defensa: { base: 50, extra: 5 }, probCrit: 60, danoCrit: 120 },
	artefactos: [{ ranura: 'Flor', conjunto: 'X', secundarias: [{ tipo: 'Prob. CRIT %', valor: '3.9%' }, { tipo: 'Daño CRIT %', valor: 7 }, { tipo: 'ATQ %', valor: 5 }] }]
});

test('los módulos de dominio no tocan DOM ni almacenamiento', () => {
	for (const f of ['core', 'analyzer', 'filters']) {
		const src = readFileSync(new URL(`../js/domain/${f}.js`, import.meta.url), 'utf8')
			.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
		assert.ok(!/\b(document|localStorage|sessionStorage|window)\b/.test(src), `${f}.js usa DOM/storage`);
	}
});

test('n parsea números con coma, % y espacios', () => {
	assert.equal(n('12,5%'), 12.5);
	assert.equal(n(' 1 000 '), 1000);
	assert.equal(n('abc'), 0);
	assert.equal(n(null), 0);
});

test('canonicalType unifica nombres de estadísticas', () => {
	assert.equal(canonicalType('prob crit'), 'Prob. CRIT %');
	assert.equal(canonicalType('Daño Crítico'), 'Daño CRIT %');
	assert.equal(canonicalType('ataque', '10%'), 'ATQ %');
	assert.equal(canonicalType('Bono Pyro'), 'Bono de Daño Pyro');
});

test('normalize completa ranuras, recalcula conjuntosActivos y valida nombre', () => {
	const c = sample();
	assert.deepEqual(c.artefactos.map(a => a.ranura), slots);
	assert.equal(c.conjuntosActivos.version, 1);
	assert.throws(() => normalize({ nombre: ' ' }), /nombre/);
	assert.notEqual(normalize({ nombre: 'A', conjuntosActivos: { falso: true } }).conjuntosActivos.falso, true);
});

test('totalStats y derived: base + extra, CV, ratio y crítico esperado', () => {
	const c = sample();
	assert.deepEqual(totalStats(c), { vida: 1200, ataque: 400, defensa: 55 });
	const d = derived(c);
	assert.equal(d.cv, 2 * 3.9 + 7);
	assert.equal(d.ratio, 2);
	assert.equal(d.critExpected, 1 + (60 * 120) / 10000);
	assert.equal(derived({ atributos: { probCrit: 0 } }).ratio, null);
});

test('cv y quality (por perfil)', () => {
	const a = sample().artefactos[0];
	assert.equal(cv(a), 14.8);
	assert.ok(Math.abs(quality(a, 'personalizado') - 14.8) < 1e-9);
	assert.ok(Math.abs(quality(a, 'fisico') - (14.8 + 5 * 0.8)) < 1e-9);
	assert.equal(quality(a, 'inexistente'), quality(a, 'personalizado'));
});

test('mainStatText y compareRows', () => {
	assert.equal(mainStatText({}), 'Sin principal');
	assert.equal(mainStatText({ principal: { tipo: 'ATQ %', valor: 46.6 } }), 'ATQ % +46.6%');
	const rows = compareRows(sample(), sample());
	assert.equal(rows.at(-1)[0], 'Conjuntos');
	assert.equal(rows[0].length, 3);
});

test('markdown incluye nombre, CV y secciones', () => {
	const md = markdown(sample());
	assert.match(md, /^# Razor · Electro · 4★/);
	assert.match(md, /## Artefactos/);
	assert.match(md, /CV de subestadísticas: 14[.,]8/);
});

test('formatExportFilename es determinista con `now` y sanea caracteres', () => {
	const now = new Date(2026, 10, 29);
	const c = { nombre: 'Ká/zu:ha', nivel: '80/90', elemento: 'Anemo', constelacion: 2, artefactos: [] };
	assert.equal(formatExportFilename('{Personaje}_Nv{Nivel}_{Fecha}', c, 'json', now), 'Kazuha_Nv80-90_2026-11-29.json');
	assert.equal(formatExportFilename('', [c, c], '.md', now), 'Coleccion_2_personajes_NvVarios_2026-11-29.md');
	assert.equal(formatExportFilename('///', null, 'json', now), 'bitacora_genshin.json');
});
