/* Bitácora Genshin 4.9.3 — dominio: Build Analyzer.
 *
 * Métricas descriptivas (no simulación de daño): CV de substats, crítico esperado, ratio y
 * puntuación ponderada por perfil. Módulo PURO (sin DOM ni almacenamiento).
 */
import { n, fmt, canonicalType, totalStats, setsStateOf } from './core.js';
import { GSets } from '../sets.js';

/** Pesos por perfil para la puntuación ponderada de substats. */
export const QUALITY_WEIGHTS = {
	fisico: {
		'Prob. CRIT %': 2,
		'Daño CRIT %': 1,
		'ATQ %': 0.8,
		'Recarga de Energía %': 0.35
	},
	elemental: {
		'Prob. CRIT %': 2,
		'Daño CRIT %': 1,
		'ATQ %': 0.7,
		'Maestría Elemental': 0.12,
		'Recarga de Energía %': 0.4
	},
	soporte: {
		'Recarga de Energía %': 1.3,
		'Vida %': 0.7,
		'DEF %': 0.6,
		'Maestría Elemental': 0.1
	},
	personalizado: {
		'Prob. CRIT %': 2,
		'Daño CRIT %': 1
	}
};

/** Crit Value de un artefacto: 2 × Prob. CRIT + Daño CRIT de sus substats. */
export function cv(a) {
	return (a?.secundarias || []).reduce(
		(s, t) =>
			s +
			(/prob\.?\s*crit/i.test(t.tipo)
				? 2 * n(t.valor)
				: /da[ñn]o\s*crit/i.test(t.tipo)
				? n(t.valor)
				: 0),
		0
	);
}

/** CV que nunca lanza (para vistas previas con borradores incompletos). */
export function safeCv(a) {
	try {
		return cv(a);
	} catch {
		return 0;
	}
}

/** Puntuación ponderada de las substats de un artefacto según el perfil. */
export function quality(a, profile = 'personalizado') {
	const w = QUALITY_WEIGHTS[profile] || QUALITY_WEIGHTS.personalizado;
	return (a?.secundarias || []).reduce(
		(s, t) => s + n(t.valor) * (w[canonicalType(t.tipo, t.valor)] || 0),
		0
	);
}

/** Stats totales + métricas del Analyzer (CV total, ratio daño/prob., crítico esperado). */
export function derived(c) {
	const a = c.atributos || {},
		arts = c.artefactos || [];
	return {
		...totalStats(c),
		cv: arts.reduce((s, t) => s + cv(t), 0),
		ratio: n(a.probCrit) ? n(a.danoCrit) / n(a.probCrit) : null,
		critExpected: 1 + (n(a.probCrit) * n(a.danoCrit)) / 10000
	};
}

/** Texto de la estadística principal de un artefacto: «ATQ % +46.6%» o «Sin principal». */
export function mainStatText(t) {
	const tipo = t?.principal?.tipo || '';
	if (!tipo) return 'Sin principal';
	return `${tipo} +${fmt(t.principal.valor)}${/%/.test(tipo) ? '%' : ''}`;
}

/** Filas {etiqueta, a, b} del comparador de dos builds (valores ya formateados como texto). */
export function compareRows(a, b) {
	const da = derived(a),
		db = derived(b);
	return [
		['Nivel', a.nivel, b.nivel],
		['Elemento', a.elemento, b.elemento],
		['Vida', fmt(da.vida), fmt(db.vida)],
		['ATQ', fmt(da.ataque), fmt(db.ataque)],
		['DEF', fmt(da.defensa), fmt(db.defensa)],
		['Maestría', fmt(a.atributos.maestria), fmt(b.atributos.maestria)],
		['Prob. CRIT', fmt(a.atributos.probCrit) + '%', fmt(b.atributos.probCrit) + '%'],
		['Daño CRIT', fmt(a.atributos.danoCrit) + '%', fmt(b.atributos.danoCrit) + '%'],
		['Recarga', fmt(a.atributos.recarga) + '%', fmt(b.atributos.recarga) + '%'],
		['CV substats', fmt(da.cv), fmt(db.cv)],
		['Conjuntos', GSets.summary(setsStateOf(a)), GSets.summary(setsStateOf(b))]
	];
}

/** Ficha en Markdown de un personaje (para exportar a IA). */
export function markdown(c) {
	const d = derived(c),
		a = c.atributos || {},
		estado = setsStateOf(c);

	const passives = c.aquelarres || [];
	const aquelarres = passives.filter(
		t => (t.tipo || (/rito|taumaturg|bruja|aquelarre/i.test(t.nombre) ? 'aquelarre' : 'talento')) === 'aquelarre'
	);
	const especiales = passives.filter(t => !aquelarres.includes(t));

	const formatPassiveList = list =>
		list.map(t => `- ${t.nombre} (Nv. ${t.nivel || 1}): ${t.descripcion}`).join('\n');

	const passiveSections = [
		aquelarres.length ? `## Aquelarre\n${formatPassiveList(aquelarres)}` : '',
		especiales.length ? `## Talentos especiales\n${formatPassiveList(especiales)}` : ''
	]
		.filter(Boolean)
		.join('\n\n');

	const weaponSubTipo = c.arma?.subestadistica?.tipo || '—';
	const weaponSubVal = c.arma?.subestadistica?.valor || 0;
	const weaponSubPct = /%/.test(weaponSubTipo) ? '%' : '';

	const formatStatVal = (tipo, valor) => {
		const val = valor ?? 0;
		const needsPct = /%|bono de da[ñn]o/i.test(tipo || '') && !/%/.test(String(val));
		return `${val}${needsPct ? '%' : ''}`;
	};

	const parts = [
		`# ${c.nombre} · ${c.elemento} · ${c.rareza}★`,
		`- Nivel: ${c.nivel} · C${c.constelacion} · Amistad ${c.amistad}\n` +
			`- Vida: ${fmt(d.vida)} (${fmt(a.vida?.base)} + ${fmt(a.vida?.extra)})\n` +
			`- ATQ: ${fmt(d.ataque)} (${fmt(a.ataque?.base)} + ${fmt(a.ataque?.extra)})\n` +
			`- DEF: ${fmt(d.defensa)} (${fmt(a.defensa?.base)} + ${fmt(a.defensa?.extra)})\n` +
			`- Maestría: ${fmt(a.maestria)} · Prob. CRIT: ${fmt(a.probCrit)}% · Daño CRIT: ${fmt(a.danoCrit)}% · Recarga: ${fmt(a.recarga)}%\n` +
			`- Bonos: ${(a.bonos || []).map(b => b.tipo + ' ' + b.valor + '%').join(', ') || '—'}\n` +
			`- CV de subestadísticas: ${fmt(d.cv)} (no incluye estadísticas principales)`,
		`## Arma\n${c.arma?.nombre || '—'} · Nv. ${c.arma?.nivel || '—'} · R${c.arma?.refinamiento || 1} · ATQ base ${c.arma?.ataqueBase || 0} · ${weaponSubTipo} ${weaponSubVal}${weaponSubPct}`,
		`## Talentos\nNormal ${c.talentos?.normal || 0} · Elemental ${c.talentos?.elemental || 0} · Definitiva ${c.talentos?.definitiva || 0}`,
		passiveSections,
		`## Conjuntos de artefactos\n${GSets.summary(estado)}\n${GSets.withDescriptions(estado)
			.map(b => `- ${b.conjunto} (${b.piezas} piezas)${b.descripcion ? ': ' + b.descripcion : ''}`)
			.join('\n')}`,
		`## Artefactos\n${(c.artefactos || [])
			.map(
				t => `### ${t.ranura} · ${t.nombre || 'Sin equipar'} (+${t.nivel})
- Conjunto: ${t.conjunto || '—'}
- Principal: ${t.principal?.tipo || '—'} ${formatStatVal(t.principal?.tipo, t.principal?.valor)}
- Substats: ${(t.secundarias || [])
					.map(s => `${s.tipo} +${s.valor}${/%/.test(s.tipo) ? '%' : ''}`)
					.join(' · ') || '—'}
- CV substats: ${fmt(cv(t))}`
			)
			.join('\n\n')}`
	].filter(Boolean);

	return parts.join('\n\n');
}