/* Bitácora Genshin 4.9.3 — dominio: modelo de personaje, stats y bonos de conjunto.
 *
 * Módulo PURO: no usa `document`, `window` ni `localStorage`. Todo lo que entra son argumentos
 * y todo lo que sale es un valor de retorno, así que se puede probar con `node --test`.
 * La persistencia (patrón de exportación en localStorage) vive en js/core.js.
 */
import { GSets } from '../sets.js';

export const slots = ['Flor', 'Pluma', 'Reloj', 'Cáliz', 'Tiara'];
export const elements = ['Anemo', 'Geo', 'Electro', 'Dendro', 'Hydro', 'Pyro', 'Cryo'];
export const DEFAULT_EXPORT_PATTERN = '{Personaje}_Nv{Nivel}_{Fecha}';

export const subtypes = [
	'Vida', 'Vida %', 'DEF', 'DEF %', 'ATQ', 'ATQ %',
	'Maestría Elemental', 'Recarga de Energía %', 'Prob. CRIT %', 'Daño CRIT %'
];

export const mainTypes = [
	...subtypes,
	'Bono de Daño Pyro', 'Bono de Daño Hydro', 'Bono de Daño Electro',
	'Bono de Daño Cryo', 'Bono de Daño Anemo', 'Bono de Daño Geo',
	'Bono de Daño Dendro', 'Bono de Daño Físico', 'Bono de Curación %'
];

/* ---------- Utilidades numéricas / texto ---------- */

export const esc = v =>
	String(v ?? '').replace(/[&<>"']/g, c => ({
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;'
	}[c]));

export const n = v => {
	if (typeof v === 'string')
		v = v.trim().replace(/%/g, '').replace(/\s/g, '').replace(',', '.');
	return v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : 0;
};

export const fmt = v => n(v).toLocaleString('es-MX', { maximumFractionDigits: 1 });

export const uid = () =>
	globalThis.crypto?.randomUUID?.() ||
	('c-' + Date.now() + '-' + Math.random().toString(36).slice(2));

export const clone = v => JSON.parse(JSON.stringify(v));

/* ---------- Bonos de conjunto (envoltorio sobre js/sets.js) ---------- */

export const computeSets = arts => GSets.compute(arts, slots);

/** Acepta un personaje o una lista de artefactos. */
export const calcularConjuntos = c => computeSets(Array.isArray(c) ? c : c?.artefactos);

/** Estado de conjuntos ya guardado en la ficha o, si falta, recalculado desde sus artefactos. */
export const setsStateOf = c => c?.conjuntosActivos || computeSets(c?.artefactos || []);

/** Texto corto «Gladiador (2p) + Hado (2p)» del estado de conjuntos de un personaje. */
export const setSummaryOf = c => GSets.summary(setsStateOf(c));

/**
 * Nombres de conjunto para el autocompletado: los usados en la colección y en el borrador,
 * normalizados al nombre canónico del catálogo cuando existe.
 * Los nombres se deduplican por clave normalizada (sin acentos/mayúsculas) y se ordenan en español.
 */
export function collectSetNames(chars = [], draft = null, Sets = GSets) {
	const found = new Map();
	const add = raw => {
		const name = String(raw ?? '').replace(/\s+/g, ' ').trim();
		if (!name) return;
		const canonical = Sets.lookup(name)?.nombre || name;
		const k = Sets.keyOf(canonical);
		if (k && !found.has(k)) found.set(k, canonical);
	};
	chars.forEach(c => (c.artefactos || []).forEach(a => add(a?.conjunto)));
	(draft?.artefactos || []).forEach(a => add(a?.conjunto));
	return [...found.values()].sort((a, b) => a.localeCompare(b, 'es'));
}

/* ---------- Tipos de estadística ---------- */

export function canonicalType(tipo, valor) {
	let t = String(tipo || '').trim(),
		pct = typeof valor === 'string' && valor.includes('%');
	if (!t) return '';
	const lower = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
	if (lower.includes('prob') && lower.includes('crit')) return 'Prob. CRIT %';
	if (lower.includes('crit') && lower.includes('dan')) return 'Daño CRIT %';
	if (lower.includes('recarga')) return 'Recarga de Energía %';
	if (lower.includes('maestr')) return 'Maestría Elemental';
	if (lower.includes('curaci')) return 'Bono de Curación %';
	if (lower.includes('bono') && lower.includes('fisic')) return 'Bono de Daño Físico';
	if (lower.includes('bono')) {
		const el = elements.find(e => lower.includes(e.toLowerCase()));
		if (el) return 'Bono de Daño ' + el;
	}
	if (lower === 'vida' || lower === 'vida %' || lower === 'hp' || lower === 'hp%')
		return 'Vida' + (pct || lower.includes('%') ? ' %' : '');
	if (lower === 'def' || lower === 'defensa' || lower === 'def %' || lower === 'defensa %')
		return 'DEF' + (pct || lower.includes('%') ? ' %' : '');
	if (lower === 'atq' || lower === 'ataque' || lower === 'atq %' || lower === 'ataque %')
		return 'ATQ' + (pct || lower.includes('%') ? ' %' : '');
	return t;
}

/* ---------- Modelo de personaje ---------- */

export const defaults = () => ({
	id: uid(),
	nombre: '',
	nivel: '1/20',
	elemento: 'Anemo',
	rareza: 4,
	constelacion: 0,
	amistad: 1,
	aquelarres: [],
	atributos: {
		vida: { base: 0, extra: 0 },
		ataque: { base: 0, extra: 0 },
		defensa: { base: 0, extra: 0 },
		maestria: 0,
		probCrit: 5,
		danoCrit: 50,
		recarga: 100,
		bonos: []
	},
	arma: {
		nombre: '',
		nivel: '1/20',
		refinamiento: 1,
		ataqueBase: 0,
		subestadistica: { tipo: '', valor: 0 }
	},
	talentos: { normal: 1, elemental: 1, definitiva: 1 },
	artefactos: slots.map(ranura => ({
		ranura,
		nombre: '',
		nivel: 0,
		conjunto: '',
		principal: { tipo: '', valor: 0 },
		secundarias: []
	})),
	perfil: 'personalizado',
	conjuntosActivos: computeSets(slots.map(ranura => ({ ranura, conjunto: '' })))
});

export function normalize(input) {
	if (!input || typeof input !== 'object' || Array.isArray(input) || !String(input.nombre ?? '').trim())
		throw Error('Cada personaje necesita un nombre válido.');
	const x = input;
	const d = defaults();
	const validId = typeof x.id === 'string' && x.id.length >= 1 && x.id.length <= 200 &&
		!x.id.includes('/') && x.id !== '.' && x.id !== '..' &&
		!(x.id.startsWith('__') && x.id.endsWith('__'));
	d.id = validId ? x.id : uid();
	d.nombre = String(x.nombre).trim().slice(0, 100);
	d.nivel = String(x.nivel ?? '1/20').trim() || '1/20';
	d.elemento = elements.includes(x.elemento) ? x.elemento : 'Anemo';
	d.rareza = n(x.rareza) === 5 ? 5 : 4;
	d.constelacion = Math.max(0, Math.min(6, n(x.constelacion)));
	d.amistad = Math.max(0, Math.min(10, n(x.amistad)));
	d.perfil = ['personalizado', 'fisico', 'elemental', 'soporte'].includes(x.perfil) ? x.perfil : 'personalizado';

	const base = defaults().atributos;
	const da = x.atributos && typeof x.atributos === 'object' && !Array.isArray(x.atributos) ? x.atributos : {};
	const pair = v => ({ base: n(v?.base), extra: n(v?.extra) });
	d.atributos = {
		vida: pair(da.vida), ataque: pair(da.ataque), defensa: pair(da.defensa),
		maestria: da.maestria == null ? base.maestria : n(da.maestria),
		probCrit: da.probCrit == null ? base.probCrit : n(da.probCrit),
		danoCrit: da.danoCrit == null ? base.danoCrit : n(da.danoCrit),
		recarga: da.recarga == null ? base.recarga : n(da.recarga),
		bonos: Array.isArray(da.bonos) ? da.bonos.filter(b => b && typeof b === 'object' && typeof b.tipo === 'string' && b.tipo.trim())
			.slice(0, 10).map(b => ({ tipo: String(b.tipo).trim(), valor: n(b.valor) })) : []
	};
	const dw = x.arma && typeof x.arma === 'object' && !Array.isArray(x.arma) ? x.arma : {};
	const sub = dw.subestadistica && typeof dw.subestadistica === 'object' ? dw.subestadistica : {};
	d.arma = {
		nombre: String(dw.nombre ?? '').trim().slice(0, 120),
		nivel: String(dw.nivel ?? '1/20').trim() || '1/20',
		refinamiento: Math.max(1, Math.min(5, n(dw.refinamiento ?? 1))),
		ataqueBase: n(dw.ataqueBase),
		subestadistica: { tipo: typeof sub.tipo === 'string' ? sub.tipo.trim().slice(0, 100) : '', valor: n(sub.valor) }
	};
	const dt = x.talentos && typeof x.talentos === 'object' && !Array.isArray(x.talentos) ? x.talentos : {};
	d.talentos = {
		normal: n(dt.normal ?? 1), elemental: n(dt.elemental ?? 1), definitiva: n(dt.definitiva ?? 1)
	};
	const inferPassiveType = (name, rawType) => {
		if (rawType === 'aquelarre' || rawType === 'talento') return rawType;
		return /rito|taumaturg|bruja|aquelarre/i.test(String(name || '')) ? 'aquelarre' : 'talento';
	};

	const rawPassives = Array.isArray(x.aquelarres)
		? x.aquelarres
		: x.aquelarre?.nombre
		? [x.aquelarre]
		: [];

	d.aquelarres = rawPassives
		.filter(t => t && typeof t === 'object' && t.nombre)
		.map(t => ({
			tipo: inferPassiveType(t.nombre, t.tipo),
			nombre: String(t.nombre).slice(0, 120),
			nivel: n(t.nivel || 1),
			descripcion: String(t.descripcion || '')
		}));
	d.artefactos = slots.map(slot => {
		const a = (Array.isArray(x.artefactos) ? x.artefactos : []).find(t => t?.ranura === slot) || {};
		return {
			ranura: slot, nombre: String(a.nombre || ''), nivel: n(a.nivel), conjunto: String(a.conjunto || ''),
			principal: { tipo: canonicalType(a.principal?.tipo, a.principal?.valor), valor: n(a.principal?.valor) },
			secundarias: (Array.isArray(a.secundarias) ? a.secundarias : []).slice(0, 4)
				.filter(v => v && typeof v === 'object' && v.tipo)
				.map(v => ({ tipo: canonicalType(v.tipo, v.valor), valor: n(v.valor) }))
		};
	});
	// Campo DERIVADO: siempre se recalcula desde `artefactos`; cualquier valor entrante se descarta.
	d.conjuntosActivos = computeSets(d.artefactos);
	return d;
}

/**
 * Igual que `normalize`, pero conserva el campo opcional `imagen` (URL o Data URL), que el
 * esquema sincronizado no incluye. Se usa al cargar, importar, restaurar historial y aplicar
 * cambios remotos (antes estaba duplicado en cuatro sitios de app.js).
 */
export function normalizeWithImage(input) {
	const norm = normalize(input);
	if (input?.imagen) norm.imagen = String(input.imagen);
	return norm;
}

/* ---------- Stats totales ---------- */

/** Vida, ATQ y DEF totales (base + extra). */
export function totalStats(c) {
	const a = c?.atributos || {};
	return {
		vida: n(a.vida?.base) + n(a.vida?.extra),
		ataque: n(a.ataque?.base) + n(a.ataque?.extra),
		defensa: n(a.defensa?.base) + n(a.defensa?.extra)
	};
}

/* ---------- Nombre de archivo de exportación ---------- */

/**
 * Resuelve un patrón ({Personaje}_{Nivel}_{Elemento}_{Set}_{Fecha}) para un personaje o una lista.
 * Pura: el patrón y la fecha (`now`) se reciben por argumento; si el patrón está vacío se usa
 * DEFAULT_EXPORT_PATTERN (el patrón guardado por el usuario lo resuelve js/core.js).
 */
export function formatExportFilename(pattern, target, ext = 'json', now = new Date()) {
	const tpl = String(pattern ?? '').trim() || DEFAULT_EXPORT_PATTERN;
	const fecha = [
		now.getFullYear(),
		String(now.getMonth() + 1).padStart(2, '0'),
		String(now.getDate()).padStart(2, '0')
	].join('-');

	const list = Array.isArray(target) ? target : target ? [target] : [];
	const single = list.length === 1 ? list[0] : null;

	const personaje = single
		? (single.nombre || 'Personaje')
		: list.length > 1
		? `Coleccion_${list.length}_personajes`
		: 'Bitacora_Genshin';

	const nivel = single ? String(single.nivel || '1').replace(/\//g, '-') : 'Varios';
	const elemento = single ? (single.elemento || 'Elemento') : 'Varios';
	const constelacion = single ? `C${n(single.constelacion)}` : 'C0';

	let setNombre = 'SinSet';
	if (single) {
		const estado = setsStateOf(single);
		const activo = estado?.conjuntos?.find(g => g.activo) || estado?.conjuntos?.[0];
		if (activo?.nombre) setNombre = activo.nombre;
	} else if (list.length > 1) {
		setNombre = 'MultiSet';
	}

	const raw = tpl
		.replace(/\{Personaje\}/gi, personaje)
		.replace(/\{Nivel\}/gi, nivel)
		.replace(/\{Elemento\}/gi, elemento)
		.replace(/\{Constelacion\}/gi, constelacion)
		.replace(/\{Set\}/gi, setNombre)
		.replace(/\{Fecha\}/gi, fecha);

	const sanitized = raw
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
		.replace(/\s+/g, '_')
		.replace(/_+/g, '_')
		.replace(/^[_.-]+|[_.-]+$/g, '')
		.slice(0, 120);

	const cleanExt = String(ext || 'json').replace(/^\./, '');
	return `${sanitized || 'bitacora_genshin'}.${cleanExt}`;
}
