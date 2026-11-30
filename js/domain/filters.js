/* Bitácora Genshin 4.9.3 — dominio: búsqueda y filtrado de personajes.
 * Módulo PURO: recibe la colección y los criterios, devuelve un arreglo nuevo. Sin DOM ni storage.
 */
import { n } from './core.js';

/** Nivel actual del personaje a partir de «80/90» → 80. */
export const levelOf = c => n(String(c?.nivel ?? '').split('/')[0]);

/** Rango de nivel por la clave del <select> (1: <40, 40: 40–69, 70: 70–89, 90: ≥90). */
export function matchesLevelBucket(c, bucket) {
	if (!bucket) return true;
	const lv = levelOf(c);
	if (bucket === '1') return lv < 40;
	if (bucket === '40') return lv >= 40 && lv < 70;
	if (bucket === '70') return lv >= 70 && lv < 90;
	return lv >= 90;
}

/**
 * @param {Array} chars
 * @param {{query?:string, element?:string, rarity?:string|number, level?:string}} [criteria]
 *   Todos opcionales; vacío = sin filtro. `query` busca por nombre sin distinguir mayúsculas.
 */
export function filterCharacters(chars, { query = '', element = '', rarity = '', level = '' } = {}) {
	const q = String(query ?? '').toLocaleLowerCase();
	return (Array.isArray(chars) ? chars : []).filter(
		c =>
			String(c.nombre ?? '').toLocaleLowerCase().includes(q) &&
			(!element || c.elemento === element) &&
			(!rarity || String(c.rareza) === String(rarity)) &&
			matchesLevelBucket(c, String(level ?? ''))
	);
}

/** Estado del checkbox «Seleccionar visibles»: {checked, indeterminate}. */
export function selectionState(visible, selected) {
	const checked = visible.length > 0 && visible.every(x => selected.has(x.id));
	return { checked, indeterminate: !checked && visible.some(x => selected.has(x.id)) };
}
