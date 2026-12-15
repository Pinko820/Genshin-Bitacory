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
	// --- Conjuntos existentes en tu catálogo ---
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
	},

	// --- Conjuntos añadidos ---
	{
		nombre: 'Cáscara de Sueños Opulentos',
		aliases: ['Husk of Opulent Dreams'],
		bonos: {
			2: 'DEF +30%.',
			4: 'El personaje que equipe este conjunto de artefactos obtendrá el efecto de «curiosidad» en las siguientes circunstancias: al golpear a un enemigo con un ataque Geo, obtiene una carga, lo cual solo puede ocurrir una vez cada 0.3 s; mientras está en el equipo pero no en combate, obtiene una carga cada 3 s. Este efecto puede acumularse hasta 4 veces, y cada carga aumenta en un 6% la DEF y en un 6% el Bono de Daño Geo. Si el personaje no obtiene una carga de curiosidad en 6 s, perderá una acumulación.'
		}
	},
	{
		nombre: 'Orquesta del Errante',
		aliases: ["Wanderer's Troupe"],
		bonos: {
			2: 'Maestría Elemental +80 pts.',
			4: 'Aumenta el daño de Ataque Cargado en un 35% si el personaje usa catalizador o arco.'
		}
	},
	{
		nombre: 'Petra Arcaica',
		aliases: ['Archaic Petra'],
		bonos: {
			2: 'Bono de Daño Geo +15%.',
			4: 'Al obtener un fragmento creado a través de una reacción de Cristalización, todos los miembros del equipo obtienen un 35% de Bono de Daño Elemental del elemento correspondiente durante 10 s. Solo se puede obtener un tipo de Bono de Daño Elemental a la vez.'
		}
	},
	{
		nombre: 'Retroceso del Meteorito',
		aliases: ['Retracing Bolide'],
		bonos: {
			2: 'Protección de Escudo +35%.',
			4: 'Los Ataques Normales y Cargados obtienen un 40% de daño adicional mientras el personaje esté bajo la protección de un escudo.'
		}
	},
	{
		nombre: 'Furia del Trueno',
		aliases: ['Thundering Fury'],
		bonos: {
			2: 'Bono de Daño Electro +15%.',
			4: 'Aumenta en un 40% el daño infligido por Sobrecarga, Electrocargado, Superconductor y Sobreflorecimiento, y aumenta en un 20% el bono de daño de Intensificación. Al activar estas reacciones o Aceleración, el TdE de la Habilidad Elemental se reduce en 1 s (máximo una vez cada 0.8 s).'
		}
	},
	{
		nombre: 'Domador de Truenos',
		aliases: ['Thundersoother'],
		bonos: {
			2: 'RES Electro +40%.',
			4: 'Aumenta en un 35% el daño contra los enemigos afectados por Electro.'
		}
	},
	{
		nombre: 'Virtuoso Corredor de Lava',
		aliases: ['Lavawalker'],
		bonos: {
			2: 'RES Pyro +40%.',
			4: 'Aumenta en un 35% el daño contra los enemigos afectados por Pyro.'
		}
	},
	{
		nombre: 'Corazón de las Profundidades',
		aliases: ['Heart of Depth'],
		bonos: {
			2: 'Bono de Daño Hydro +15%.',
			4: 'Tras usar una Habilidad Elemental, aumenta el daño de Ataque Normal y Cargado en un 30% durante 15 s.'
		}
	},
	{
		nombre: 'Llamas Albinas',
		aliases: ['Pale Flame'],
		bonos: {
			2: 'Bono de Daño Físico +25%.',
			4: 'Al golpear a un enemigo con una Habilidad Elemental, el ATQ aumenta en un 9% durante 7 s (máximo 2 acumulaciones, cada 0.3 s). Al alcanzar 2 acumulaciones, el efecto de 2 piezas aumenta en un 100%.'
		}
	},
	{
		nombre: 'Deceso del Cinabrio',
		aliases: ['Vermillion Hereafter'],
		bonos: {
			2: 'ATQ +18%.',
			4: 'Tras usar la Habilidad Definitiva, otorga «luz latente» durante 16 s, aumentando el ATQ en un 8%. Cuando la Vida del personaje disminuye, su ATQ aumenta en un 10% adicional (máximo 4 veces, cada 0.8 s).'
		}
	},
	{
		nombre: 'Eco del Sacrificio',
		aliases: ['Echoes of an Offering'],
		bonos: {
			2: 'ATQ +18%.',
			4: 'Al golpear a un enemigo con un Ataque Normal, hay un 36% de probabilidad de activar «ritual del valle», aumentando el daño de Ataque Normal en un 70% del ATQ. Si no se activa, la probabilidad aumenta un 20% en el siguiente golpe.'
		}
	},
	{
		nombre: 'Perla Oceánica',
		aliases: ['Ocean-Hued Clam'],
		bonos: {
			2: 'Bono de Curación +15%.',
			4: 'Al curar a un personaje del equipo, crea una burbuja marina durante 3 s que registra la Vida regenerada (hasta 30 000 pts.). Al estallar, inflige un 90% de la Vida registrada como daño a los enemigos cercanos.'
		}
	},
	{
		nombre: 'Sueños Áureos',
		aliases: ['Gilded Dreams'],
		bonos: {
			2: 'Maestría Elemental +80 pts.',
			4: 'Tras causar una Reacción Elemental, el portador obtiene durante 8 s: ATQ +14% por cada miembro del equipo del mismo tipo elemental, y Maestría Elemental +50 pts. por cada miembro de distinto tipo elemental (hasta 3 personajes de cada tipo).'
		}
	},
	{
		nombre: 'Épica del Pabellón del Desierto',
		aliases: ['Desert Pavilion Chronicle'],
		bonos: {
			2: 'Bono de Daño Anemo +15%.',
			4: 'Al golpear a un enemigo con un Ataque Cargado, la Vel. de Ataque Normal aumenta en un 10% y el daño de Ataques Normales, Cargados y Descendentes aumenta en un 40% durante 15 s.'
		}
	},
	{
		nombre: 'Flor Olvidada del Paraíso',
		aliases: ['Flower of Paradise Lost'],
		bonos: {
			2: 'Maestría Elemental +80 pts.',
			4: 'Aumenta en un 40% el daño de Florecimiento, Sobreflorecimiento y Crepitar. Además, al activar estas reacciones, dicho bono aumenta en un 25% durante 10 s (máximo 4 acumulaciones, una vez por segundo).'
		}
	},
	{
		nombre: 'Sueño de la Ninfa',
		aliases: ["Nymph's Dream"],
		bonos: {
			2: 'Bono de Daño Hydro +15%.',
			4: 'Al golpear con Ataques Normales, Cargados, Descendentes, Habilidad Elemental o Definitiva, genera 1 carga de «ninfa reflejada» durante 8 s. Con 1/2/3+ cargas, el ATQ aumenta en 7%/16%/25% y el Bono de Daño Hydro en 4%/9%/15%.'
		}
	},
	{
		nombre: 'Fulgor de Vurukasha',
		aliases: ["Vourukasha's Glow"],
		bonos: {
			2: 'Vida +20%.',
			4: 'Aumenta el daño de Habilidad Elemental y Definitiva en un 10%. Tras recibir daño, este efecto aumenta en un 80% durante 5 s (máximo 5 acumulaciones, incluso fuera de combate).'
		}
	},
	{
		nombre: 'Son de Antaño',
		aliases: ['Song of Days Past'],
		bonos: {
			2: 'Bono de Curación +15%.',
			4: 'Al curar a un personaje, registra la curación durante 6 s (hasta 15 000 pts.) y luego otorga «oleaje de antaño» durante 10 s, aumentando el daño infligido en una cantidad equivalente al 8% de la curación registrada (hasta 5 activaciones).'
		}
	},
	{
		nombre: 'Murmullo del Bosque Reverberante',
		aliases: ['Nighttime Whispers in the Echoing Woods'],
		bonos: {
			2: 'ATQ +18%.',
			4: 'Tras usar una Habilidad Elemental, obtiene un 20% de Bono de Daño Geo durante 10 s. Si está protegido por un escudo de Cristalización, este efecto aumenta en un 150%.'
		}
	},
	{
		nombre: 'Ensoñación Inacabada',
		aliases: ['Unfinished Reverie'],
		bonos: {
			2: 'ATQ +18%.',
			4: 'Tras salir de combate durante 3 s, el daño infligido aumenta en un 50%. En combate, si no hay enemigos bajo Quemadura cerca por más de 6 s, el bono disminuye un 10% por segundo hasta llegar a 0%; si los hay, aumenta un 10% por segundo hasta el 50%.'
		}
	},
	{
		nombre: 'Pergamino del Héroe de la Ciudad de las Cenizas',
		aliases: ['Scroll of the Hero of Cinder City'],
		bonos: {
			2: 'Cuando un personaje cercano del equipo provoca una explosión noctámbula, el portador regenera 6 pts. de Energía Elemental.',
			4: 'Tras causar una reacción relacionada con su tipo elemental, otorga a todos los personajes cercanos de los tipos elementales involucrados un 12% de Bono de Daño Elemental durante 15 s. Si está en estado de bendición noctámbula, otorga un 28% adicional durante 20 s.'
		}
	},
	{
		nombre: 'Códice de Obsidiana',
		aliases: ['Obsidian Codex'],
		bonos: {
			2: 'Mientras el portador está en estado de bendición noctámbula y en combate, el daño que inflige aumenta en un 15%.',
			4: 'Cuando el portador consume 1 pt. de noctambulismo mientras está en combate, su Prob. CRIT aumenta en un 40% durante 6 s (máximo una vez cada 1 s).'
		}
	},
	{
		nombre: 'Serenata de la Luna de Seda',
		aliases: ["Silken Moon's Serenade"],
		bonos: {
			2: 'Recarga de Energía +20%.',
			4: 'Al infligir Daño Elemental, otorga el efecto de «luna refulgente: devoción» durante 8 s: cuando el presagio lunar del equipo es resplandor naciente o resplandor ascendente, aumenta la Maestría Elemental de todos los miembros del equipo en 60 o 120 pts. respectivamente (puede activarse incluso si el portador está en el equipo pero no en combate). Además, el daño de las Reacciones Lunares de todos los miembros del equipo aumenta en un 10% por cada efecto de «luna refulgente» distinto que tengan los personajes. Los efectos de «luna refulgente» no pueden acumularse.'
		}
	},
	{
		nombre: 'Instructor',
		aliases: ['Instructor'],
		bonos: {
			2: 'Maestría Elemental +80 pts.',
			4: 'Después de activar una Reacción Elemental, aumenta la Maestría Elemental de todos los miembros del equipo en 120 pts. durante 8 s.'
		}
	}
];