const razor = {
 id:'razor-inicial', nombre:'Razor', nivel:'70/70', elemento:'Electro', rareza:4, constelacion:3, amistad:8,
 aquelarre:{nombre:'Rito de la noche de brujas: Surgimiento atronador',nivel:1,descripcion:'Convierte a Razor en personaje taumatúrgico. Aumenta el daño del lobo interior en un 70% del ATQ de Razor. Con Taumaturgia: rito secreto (2 taumatúrgicos), el exceso de cargas Electro invoca un rayo AdE (150% ATQ Electro) y regenera 7 pts. de Energía Elemental/seg.'},
 atributos:{vida:{base:9241,extra:3782},ataque:{base:609,extra:790},defensa:{base:580,extra:114},maestria:95,probCrit:14.7,danoCrit:117.8,recarga:100,bonos:[{tipo:'Electro',valor:0}]},
 arma:{nombre:'Argento Estelar de las Nieves',nivel:'70/70',refinamiento:1,ataqueBase:429,subestadistica:{tipo:'Bono Daño Físico',valor:28.4}},
 talentos:{normal:6,elemental:1,definitiva:9},
 artefactos:[
 {ranura:'Flor',nombre:'Nostalgia del Caballero',nivel:8,conjunto:'Caballería Sanguinaria',principal:{tipo:'Vida',valor:2342},secundarias:[{tipo:'DEF %',valor:12.4},{tipo:'ATQ %',valor:10.5},{tipo:'Maestría Elemental',valor:23},{tipo:'ATQ',valor:19}]},
 {ranura:'Pluma',nombre:'Destino del Caballero',nivel:8,conjunto:'Caballería Sanguinaria',principal:{tipo:'ATQ',valor:152},secundarias:[{tipo:'Vida',valor:508},{tipo:'DEF',valor:19},{tipo:'Daño CRIT %',valor:7.8},{tipo:'Prob. CRIT %',valor:3.5}]},
 {ranura:'Reloj',nombre:'Reloj del Caballero',nivel:12,conjunto:'Caballería Sanguinaria',principal:{tipo:'ATQ %',valor:30.8},secundarias:[{tipo:'ATQ',valor:14},{tipo:'Vida',valor:209},{tipo:'Daño CRIT %',valor:5.4},{tipo:'Maestría Elemental',valor:58}]},
 {ranura:'Cáliz',nombre:'Embriaguez del Caballero',nivel:16,conjunto:'Caballería Sanguinaria',principal:{tipo:'ATQ %',valor:34.8},secundarias:[{tipo:'Daño CRIT %',valor:16.2},{tipo:'ATQ',valor:14},{tipo:'Vida',valor:454},{tipo:'Maestría Elemental',valor:13}]},
 {ranura:'Tiara',nombre:'Triunfo del Caballero',nivel:11,conjunto:'Caballería Sanguinaria',principal:{tipo:'Daño CRIT %',valor:38.4},secundarias:[{tipo:'DEF',valor:23},{tipo:'Vida',valor:269},{tipo:'Prob. CRIT %',valor:6.2},{tipo:'ATQ',valor:18}]}
 ]
};

export const RAZOR_SEED = razor;
// Puente temporal v4.9.x: app.js aún lee window.RAZOR_SEED. Eliminar en 4.9.3.
globalThis.RAZOR_SEED = RAZOR_SEED;
