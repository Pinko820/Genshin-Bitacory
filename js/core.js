/* Bitácora Genshin 4.9.3 — fachada de compatibilidad + persistencia del patrón de exportación.
 *
 * La lógica pura vive en js/domain/{core,analyzer,filters}.js. Este archivo solo:
 *  1) guarda/lee el patrón de exportación en localStorage (efecto secundario → fuera del dominio), y
 *  2) expone el objeto `G` para quien aún lo importe (js/cloud.js).
 * Ya no se publica `globalThis.G`.
 */
import { GSets } from './sets.js';
import * as D from './domain/core.js';
import * as A from './domain/analyzer.js';

const EXPORT_PATTERN_KEY = 'bitacora_export_pattern_v46';

export function getExportPattern() {
	try {
		return localStorage.getItem(EXPORT_PATTERN_KEY) || D.DEFAULT_EXPORT_PATTERN;
	} catch {
		return D.DEFAULT_EXPORT_PATTERN;
	}
}

export function setExportPattern(pattern) {
	const clean = String(pattern ?? '').trim() || D.DEFAULT_EXPORT_PATTERN;
	try {
		localStorage.setItem(EXPORT_PATTERN_KEY, clean);
	} catch {}
	return clean;
}

const G = {
	slots: D.slots,
	elements: D.elements,
	subtypes: D.subtypes,
	mainTypes: D.mainTypes,
	canonicalType: D.canonicalType,
	esc: D.esc,
	n: D.n,
	fmt: D.fmt,
	uid: D.uid,
	clone: D.clone,
	defaults: D.defaults,
	normalize: D.normalize,
	cv: A.cv,
	derived: A.derived,
	quality: A.quality,
	markdown: A.markdown,
	conjuntos: GSets,
	calcularConjuntos: D.calcularConjuntos,
	DEFAULT_EXPORT_PATTERN: D.DEFAULT_EXPORT_PATTERN,
	getExportPattern,
	setExportPattern,
	formatExportFilename: (pattern, target, ext) =>
		D.formatExportFilename(String(pattern ?? '').trim() || getExportPattern(), target, ext)
};

export { G };
