/* Bitácora Genshin 4.9.2 — datos puros de conjuntos de artefactos (sin lógica ni efectos).
 * Consumido por js/sets.js. Para añadir un conjunto, agrégalo a SET_CATALOG con datos verificados.
 */

export const DEFAULT_THRESHOLDS = [2, 4];
export const MAX_PIECES = 5;

export const TIPO_LABELS = {
	cuatro_piezas: 'Conjunto Completo (4 Piezas)',
	dos_mas_dos: 'Combinación Híbrida (2 + 2 Piezas)',
	dos_piezas: 'Bono Parcial (2 Piezas)',
	sin_bono: 'Sin bonos de conjunto activos'
};

// Solo se incluyen datos verificados con el material del proyecto.
export const SET_CATALOG = [
	{
		nombre: 'Caballería Sanguinaria',
		aliases: ['Bloodstained Chivalry'],
		bonos: {
			2: 'Bono de Daño Físico +25%.',
			4: 'Tras derrotar a un oponente, el ataque cargado no consume Aguante y su daño aumenta un 50% durante 10 s.'
		}
	}
];
