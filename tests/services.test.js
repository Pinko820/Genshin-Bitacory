// node --test tests/
// v4.9.4: los servicios (js/services/*) no tocan el DOM y exporter.js es testeable sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { normalize } from '../js/domain/core.js';

// Stub mínimo de localStorage para Node (el servicio guarda el patrón de exportación).
const mem = new Map();
globalThis.localStorage = {
	getItem: k => (mem.has(k) ? mem.get(k) : null),
	setItem: (k, v) => mem.set(k, String(v)),
	removeItem: k => mem.delete(k)
};
const { buildAIExport, parseImport, buildBackup, getExportPattern, setExportPattern, resolveExportFilename, renderSnapshotPNG } =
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
