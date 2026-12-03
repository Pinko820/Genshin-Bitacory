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
	},
	{
		nombre: 'Compañía Dorada',
		aliases: ['Golden Troupe'],
		bonos: {
			2: 'Aumenta el daño de la Habilidad Elemental en un 20%.',
			4: 'Aumenta el daño de la Habilidad Elemental en un 25%. Además, cuando el personaje está en tu equipo pero no en combate, dicho daño aumenta en un 25% adicional.'
		}
	},
	{
		nombre: 'Doncella Amada',
		aliases: ['Maiden Beloved'],
		bonos: {
			2: 'Efectividad de curación de personaje +15%.',
			4: 'El uso de una Habilidad Elemental o Definitiva aumenta la curación recibida por todos los miembros del equipo en un 20% durante 10 s.'
		}
	},
	{
		nombre: 'Nómada del Invierno',
		aliases: ['Blizzard Strayer'],
		bonos: {
			2: 'Bono de Daño Cryo +15%.',
			4: 'Aumenta en un 20% la Prob. CRIT contra enemigos afectados por Cryo, y en un 20% adicional si están Congelados.'
		}
	},
	{
		nombre: 'Ritual Antiguo de la Nobleza',
		aliases: ['Noblesse Oblige'],
		bonos: {
			2: 'Daño de Habilidad Definitiva +20%.',
			4: 'Después de lanzar una Habilidad Definitiva, aumenta el ATQ de todos los miembros del equipo en un 20% durante 12 s. Este efecto no puede acumularse.'
		}
	},
	{
		nombre: 'Dádiva Celestial',
		aliases: ['Celestial Gift'],
		bonos: {
			2: 'Aumenta la Recarga de Energía en un 20%.',
			4: 'Con «Lecciones del Aquelarre» completada, al usar la Habilidad Elemental otorga 20% de Bono de Daño Elemental (del elemento del portador) al equipo durante 20 s, incluso fuera de combate. Con «taumaturgia: rito secreto», aumenta a 40% para el elemento del portador y del personaje en uso (no acumulable).'
		}
	},
	{
		nombre: 'Fragmento de la Armonía Fantasiosa',
		aliases: ['Fragment of Harmonic Whimsy'],
		bonos: {
			2: 'ATQ +18%.',
			4: 'Cuando el valor de un pacto vital aumenta o disminuye, el daño que inflige el personaje aumenta en un 18% durante 6 s. Este efecto puede acumularse hasta 3 veces.'
		}
	},
	{
		nombre: 'Exiliado',
		aliases: ['The Exile'],
		bonos: {
			2: 'Recarga de Energía +20%.',
			4: 'Al usar una Habilidad Definitiva, regenera 2 pts. de Energía Elemental para todos los miembros del equipo (a excepción del portador) cada 2 s durante 6 s. Este efecto no puede acumularse.'
		}
	},
	{
		nombre: 'Sombra Verde Esmeralda',
		aliases: ['Viridescent Venerer'],
		bonos: {
			2: 'Bono de Daño Anemo +15%.',
			4: 'Aumenta el daño de Torbellino en un 60% y el de Torbellino Estelar en un 20%. Reduce la RES Elemental del enemigo al elemento imbuido en el Torbellino en un 40% durante 10 s. Al provocar un Torbellino Estelar sobre el enemigo, también reduce su RES Cryo en un 40%. Las reducciones de RES del mismo tipo elemental no se acumulan.'
		}
	},
	{
		nombre: 'Recuerdos del Bosque',
		aliases: ['Deepwood Memories'],
		bonos: {
			2: 'Bono de Daño Dendro +15%.',
			4: 'Tras golpear a un enemigo con una Habilidad Elemental o Definitiva, su RES Dendro se reduce en un 30% durante 8 s. Este efecto puede activarse incluso cuando el personaje está en tu equipo pero no en combate.'
		}
	},
	{
		nombre: 'Tenacidad de la Geoarmada',
		aliases: ['Tenacity of the Millelith'],
		bonos: {
			2: 'Vida +20%.',
			4: 'Cuando una Habilidad Elemental golpea a un enemigo, el ATQ de todos los personajes cercanos del equipo aumenta en un 20% y su Protección de Escudo aumenta en un 30% durante 3 s. Este efecto puede activarse una vez cada 0.5 s e incluso cuando el portador está en tu equipo pero no en combate.'
		}
	},
	{
		nombre: 'Desilusión Congelada en las Sombras',
		aliases: ['Frozen Delusion in the Shadows'],
		bonos: {
			2: 'ATQ +18%.',
			4: 'El daño infligido por la reacción de Superconductor aumenta en un 80%, y el de la reacción de Superconductor Estelar aumenta en un 40%. Cuando el portador de este conjunto de artefactos ataca a un enemigo afectado por Superconductor o Superconductor Estelar, la Prob. CRIT de dicho ataque aumenta en un 16%.'
		}
	},
	{
		nombre: 'Cazador Fantasmal',
		aliases: ['Marechaussee Hunter'],
		bonos: {
			2: 'Daño de Ataque Normal y Cargado +15%.',
			4: 'Cuando la Vida actual aumenta o disminuye, la Prob. CRIT aumenta en un 12% durante 5 s. Este efecto puede acumularse hasta 3 veces.'
		}
	},
	{
		nombre: 'Bruja Carmesí en Llamas',
		aliases: ['Crimson Witch of Flames'],
		bonos: {
			2: 'Bono de Daño Pyro +15%.',
			4: 'Aumenta el daño causado por Sobrecarga y Quemadura en un 40%, y el de Vaporización y Derretido en un 15%. El uso de una Habilidad Elemental aumenta los efectos del conjunto de 2 piezas en un 50% durante 10 s. Puede acumularse hasta 3 veces.'
		}
	},
	{
		nombre: 'Final del Gladiador',
		aliases: ["Gladiator's Finale"],
		bonos: {
			2: 'ATQ +18%.',
			4: 'Aumenta el daño de Ataque Normal en un 35% si el personaje usa una espada ligera, mandoble o lanza.'
		}
	},
	{
		nombre: 'Reminiscencia de la Purificación',
		aliases: ["Shimenawa's Reminiscence"],
		bonos: {
			2: 'ATQ +18%.',
			4: 'Si el personaje tiene 15 pts. de Energía Elemental o más, al lanzar una Habilidad Elemental perderá 15 pts. de Energía y el daño de sus Ataques Normales, Cargados y Descendentes aumentará en un 50% durante 10 s. Este efecto no puede volver a activarse mientras dure.'
		}
	},
	{
		nombre: 'Emblema del Destino',
		aliases: ['Emblem of Severed Fate'],
		bonos: {
			2: 'Recarga de Energía +20%.',
			4: 'Aumenta el daño de la Habilidad Definitiva en una cantidad equivalente al 25% de la Recarga de Energía. Se puede obtener un aumento máximo del 75% de esta manera.'
		}
	}
];
