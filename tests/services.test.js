// node --test tests/
// v4.9.4: los servicios (js/services/*) no tocan el DOM y exporter.js es testeable sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { normalize } from '../js/domain/core.js';
import {
	createQueueState, markChanges, applyRemote, resolveConflict
} from '../js/services/cloud/queue.js';

// Stub mínimo de localStorage para Node (el servicio guarda el patrón de exportación).
const mem = new Map();
globalThis.localStorage = {
	getItem: k => (mem.has(k) ? mem.get(k) : null),
	setItem: (k, v) => mem.set(k, String(v)),
	removeItem: k => mem.delete(k)
};
const { buildAIExport, extensionFor, parseImport, buildBackup, getExportPattern, setExportPattern, resolveExportFilename, renderSnapshotPNG } =
	await import('../js/services/exporter.js');
const images = await import('../js/services/images.js');

const strip = src => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('ningún servicio accede al DOM', () => {
	const dir = new URL('../js/services/', import.meta.url);
	for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) {
		const src = strip(readFileSync(new URL(f, dir), 'utf8'));
		assert.ok(!/\bdocument\b|\$\(|innerHTML|textContent|querySelector|getElementById/.test(src), `${f} toca el DOM`);
	}
});

const razor = () => normalize({ id: 'r1', nombre: 'Razor', elemento: 'Electro', nivel: '90/90' });

test('buildAIExport genera JSON v5 con análisis y Markdown', () => {
	const json = JSON.parse(buildAIExport([razor()], 'json', new Date('2026-01-02T00:00:00Z')));
	assert.equal(json.schema, 'genshin-bitacora');
	assert.equal(json.version, 5);
	assert.equal(json.exportedAt, '2026-01-02T00:00:00.000Z');
	assert.ok(json.personajes[0].analisis);
	const md = buildAIExport([razor(), razor()], 'md');
	assert.match(md, /Razor/);
	assert.match(md, /\n\n---\n\n/);
});

test('buildAIExport genera un JSON compatible con GOOD', () => {
	const character = razor();
	character.arma = { nombre: 'Arco de Favonius', nivel: '80/80', refinamiento: 3 };
	character.artefactos[0] = {
		ranura: 'Flor',
		nombre: 'Flor de prueba',
		nivel: 20,
		conjunto: 'Final del Gladiador',
		principal: { tipo: 'Vida', valor: '4,780' },
		secundarias: [
			{ tipo: 'Prob. CRIT %', valor: '3.9%' },
			{ tipo: 'ATQ %', valor: '5.8' }
		]
	};
	character.artefactos[1] = {
		ranura: 'Pluma',
		nombre: 'Pluma de prueba',
		nivel: 20,
		conjunto: 'Bruja Carmesí en Llamas',
		principal: { tipo: 'ATQ', valor: 311 },
		secundarias: []
	};

	const json = JSON.parse(buildAIExport([character], 'good'));
	assert.equal(json.format, 'GOOD');
	assert.equal(json.dbVersion, 26);
	assert.equal(json.source, 'Genshin-Bitacory');
	assert.equal(json.version, 3);
	assert.deepEqual(json.characters[0], {
		key: 'Razor',
		level: 90,
		ascension: 6,
		talent: { auto: 1, skill: 1, burst: 1 },
		constellation: 0,
		id: 'r1'
	});
	assert.deepEqual(json.weapons[0], {
		key: 'FavoniusWarbow',
		level: 80,
		ascension: 5,
		refinement: 3,
		location: 'Razor'
	});
	assert.deepEqual(json.artifacts[0], {
		setKey: 'GladiatorsFinale',
		rarity: 5,
		level: 20,
		slotKey: 'flower',
		mainStatKey: 'hp',
		substats: [
			{ key: 'critRate_', value: 3.9 },
			{ key: 'atk_', value: 5.8 }
		],
		location: 'Razor'
	});
	assert.equal(json.artifacts[1].setKey, 'CrimsonWitchOfFlames');
	for (const key of ['generatedBuildList', 'optConfigs', 'buildTcs', 'charMetas', 'builds', 'teamchars', 'teams', 'dbMeta'])
		assert.deepEqual(json[key], {});
	assert.equal(extensionFor('good'), 'json');
});

test('GOOD traduce los nombres españoles de armas a claves canónicas', () => {
	const character = razor();
	character.arma.nombre = 'Arco de Favonius';
	const weapon = JSON.parse(buildAIExport([character], 'good')).weapons[0];
	assert.equal(weapon.key, 'FavoniusWarbow');

	character.arma.nombre = 'Argento Estelar de las Nieves';
	const seededWeapon = JSON.parse(buildAIExport([character], 'good')).weapons[0];
	assert.equal(seededWeapon.key, 'SnowTombedStarsilver');
});

test('GOOD convierte nombres de personajes a claves canónicas y ubicación compatible', () => {
	const character = razor();
	character.arma.nombre = 'Arco de Favonius';
	character.nombre = 'Alhacén';
	const alhaitham = JSON.parse(buildAIExport([character], 'good'));
	assert.equal(alhaitham.characters[0].key, 'Alhaitham');
	assert.equal(alhaitham.weapons[0].location, 'Alhaitham');

	character.nombre = 'Éter';
	character.elemento = 'Anemo';
	const traveler = JSON.parse(buildAIExport([character], 'good'));
	assert.equal(traveler.characters[0].key, 'TravelerAnemo');
	assert.equal(traveler.weapons[0].location, 'Traveler');
});

test('GOOD rechaza nombres que no tienen una clave reconocida', () => {
	const character = razor();
	character.arma.nombre = 'Arma personalizada';
	assert.throws(() => buildAIExport([character], 'good'), /No se reconoce el arma/);

	character.arma.nombre = '';
	character.nombre = 'Personaje personalizado';
	assert.throws(() => buildAIExport([character], 'good'), /No se reconoce el personaje/);

	character.nombre = 'Razor';
	character.artefactos[0] = {
		ranura: 'Flor',
		nombre: 'Flor de prueba',
		nivel: 20,
		conjunto: 'Conjunto personalizado',
		principal: { tipo: 'Vida', valor: 4780 },
		secundarias: []
	};
	assert.throws(() => buildAIExport([character], 'good'), /No se reconoce el conjunto/);
});

test('buildAIExport incluye o omite imagen según la opción', () => {
	const character = { nombre: 'Test', elemento: 'Pyro', rareza: 5, nivel: '90/90', imagen: 'data:image/png;base64,abc123' };
	const jsonDefault = buildAIExport([character], 'json');
	const parsedDefault = JSON.parse(jsonDefault);
	assert.ok(!('imagen' in parsedDefault.personajes[0]), 'imagen debe omitirse por defecto');
	const jsonWithImage = buildAIExport([character], 'json', new Date(), { includeImages: true });
	const parsedWithImage = JSON.parse(jsonWithImage);
	assert.equal(parsedWithImage.personajes[0].imagen, 'data:image/png;base64,abc123', 'imagen debe incluirse cuando la opción lo indica');
});

test('buildAIExport para GOOD incluye o omite imagen según la opción', () => {
	const character = { nombre: 'Diona', elemento: 'Cryo', rareza: 4, nivel: '90/90', imagen: 'data:image/png;base64,abc123' };
	const goodDefault = buildAIExport([character], 'good');
	const parsedGoodDefault = JSON.parse(goodDefault);
	assert.ok(!('imagen' in parsedGoodDefault.characters[0]), 'imagen debe omitirse por defecto en GOOD');
	const goodWithImage = buildAIExport([character], 'good', new Date(), { includeImages: true });
	const parsedGoodWithImage = JSON.parse(goodWithImage);
	assert.equal(parsedGoodWithImage.characters[0].imagen, 'data:image/png;base64,abc123', 'imagen debe incluirse en GOOD cuando la opción lo indica');
});

test('parseImport valida, fusiona, añade y reemplaza', () => {
	const current = [razor()];
	const raw = JSON.stringify({ schema: 'genshin-bitacora', personajes: [{ id: 'r1', nombre: 'Razor v2', imagen: 'x.png' }] });
	const merged = parseImport(raw, { mode: 'merge', current });
	assert.equal(merged.characters.length, 1);
	assert.equal(merged.characters[0].nombre, 'Razor v2');
	assert.equal(merged.characters[0].imagen, 'x.png');
	assert.equal(merged.activeId, 'r1');
	const appended = parseImport(raw, { mode: 'append', current });
	assert.equal(appended.characters.length, 2);
	assert.notEqual(appended.characters[1].id, 'r1');
	assert.equal(parseImport(raw, { mode: 'replace', current }).characters.length, 1);
	assert.equal(current.length, 1, 'no muta la colección de entrada');
	assert.throws(() => parseImport('{"schema":"otro"}'), /Esquema/);
	assert.throws(() => parseImport('[]'), /No hay personajes/);
	assert.throws(() => parseImport('{malo'));
});

test('parseImport importa formato GOOD con nombres, metadatos y equipos', () => {
	const raw = JSON.stringify({
		format: 'GOOD',
		version: 3,
		characters: [
			{ key: 'TravelerCryo', level: 90, ascension: 6, constellation: 5, talent: { auto: 5, skill: 6, burst: 9 } },
			{ key: 'Clorinde', level: 80, ascension: 5, constellation: 0, talent: { auto: 2, skill: 6, burst: 6 } }
		],
		weapons: [
			{
				key: 'ExaiphanesBlade',
				level: 90,
				ascension: 6,
				refinement: 5,
				location: 'Traveler'
			}
		],
		artifacts: [
			{
				setKey: 'DisenchantmentInDeepShadow',
				slotKey: 'flower',
				level: 12,
				rarity: 5,
				mainStatKey: 'hp',
				location: 'Traveler',
				substats: [{ key: 'critRate_', value: 3.9 }]
			}
		]
	});

	const imported = parseImport(raw, { mode: 'replace' });
	const traveler = imported.characters[0];
	const clorinde = imported.characters[1];

	assert.equal(imported.characters.length, 2);
	assert.equal(traveler.nombre, 'Viajero Cryo');
	assert.equal(traveler.elemento, 'Cryo');
	assert.equal(traveler.rareza, 5);
	assert.equal(traveler.arma.nombre, 'Hoja de Exáifanes');
	assert.equal(traveler.artefactos[0].conjunto, 'Desilusión Congelada en las Sombras');
	assert.equal(traveler.artefactos[0].principal.tipo, 'Vida');
	assert.equal(traveler.artefactos[0].secundarias[0].tipo, 'Prob. CRIT %');
	assert.equal(clorinde.elemento, 'Electro');
	assert.equal(clorinde.rareza, 5);
});

test('patrón de exportación persistente y nombre de archivo', () => {
	assert.equal(getExportPattern(), '{Personaje}_Nv{Nivel}_{Fecha}');
	setExportPattern('{Personaje}_X');
	assert.equal(getExportPattern(), '{Personaje}_X');
	assert.match(resolveExportFilename('', razor(), 'png'), /^Razor_X\.png$/);
	setExportPattern('');
	assert.equal(getExportPattern(), '{Personaje}_Nv{Nivel}_{Fecha}');
});

test('buildBackup devuelve contenido y nombre', () => {
	const { payload, filename } = buildBackup([razor()], new Date('2026-03-04T10:00:00Z'));
	assert.equal(filename, 'genshin-bitacora-respaldo-2026-03-04.json');
	assert.equal(JSON.parse(payload).personajes.length, 1);
});

test('renderSnapshotPNG dibuja con un lienzo inyectado y devuelve el blob', async () => {
	const calls = [];
	const ctx = new Proxy({}, { get: (_, k) => (k in ctx ? undefined : (...a) => calls.push([k, ...a])), set: () => true });
	const fake = { getContext: () => ctx, convertToBlob: async () => 'BLOB' };
	const blob = await renderSnapshotPNG(razor(), { createCanvas: () => fake });
	assert.equal(blob, 'BLOB');
	assert.ok(calls.some(([k, t]) => k === 'fillText' && t === 'Razor'));
});

test('caché de imágenes tolera los dos formatos históricos', () => {
	images.cacheImage('Razor', 'data:a');
	assert.equal(images.getCachedImage('RAZOR'), 'data:a');
	images.putStoredImage('bennett', { name: 'bennett', data: 'data:b', custom: true });
	assert.equal(images.getCachedImage('Bennett'), 'data:b', 'nunca devuelve un objeto');
	images.removeCachedImage('razor');
	assert.equal(images.getCachedImage('Razor'), '');
	assert.equal(images.resolveCharacterImage({ nombre: 'X', imagen: 'u' }), 'u');
});

test('cola de nube: markChanges, applyRemote y resolución reciben dependencias', () => {
	const canonical = c => JSON.stringify(c);
	const state = createQueueState();
	state.local.a = canonical({ id: 'a', nombre: 'Anterior' });
	state.known.a = state.local.a;

	markChanges(state, [{ id: 'a', nombre: 'Actual' }], canonical);
	assert.equal(state.pending.a.kind, 'upsert');
	assert.equal(state.pending.a.value.nombre, 'Actual');
	assert.equal(state.pending.a.base, state.known.a);

	delete state.pending.a;
	const applied = [];
	applyRemote(state, [{ id: 'a', data: () => ({ id: 'a', nombre: 'Remoto' }) }], {
		getCharacters: () => [{ id: 'a', nombre: 'Actual' }],
		applyCharacters: chars => applied.push(chars),
		canonical,
		parseDocument: raw => raw,
		buildDocId: () => 'a'
	});
	assert.equal(applied[0][0].nombre, 'Remoto');

	const remote = { id: 'a', nombre: 'Remoto' };
	state.conflicts.a = {
		id: 'a',
		local: { id: 'a', nombre: 'Local' },
		remote
	};
	let backup;
	let scheduled = false;
	const result = resolveConflict(state, 'a', 'local', {
		getCharacters: () => [{ id: 'a', nombre: 'Actual' }],
		applyCharacters: chars => applied.push(chars),
		canonical,
		writeBackup: value => (backup = value, true),
		saveState: () => {},
		schedule: () => scheduled = true
	});
	assert.equal(result.ok, true);
	assert.equal(backup.characters[0].nombre, 'Actual');
	assert.equal(applied.at(-1)[0].nombre, 'Local');
	assert.equal(state.pending.a.base, canonical(remote));
	assert.equal(scheduled, true);
});
