/* Bitácora Genshin 5.0.0 — ficha del personaje activo: Hero, atributos, Build Analyzer,
 * arma y talentos, aquelarre y artefactos con bonos de conjunto. También los botones de la
 * cabecera de la sección (Capturar PNG, Historial).
 *
 * Delegación: un único listener en <section class="content"> atiende Editar, Eliminar,
 * Capturar PNG e Historial aunque #detail se repinte entero.
 */
import { esc as E, n as N, fmt as F } from '../domain/core.js';
import { derived, cv, quality } from '../domain/analyzer.js';
import { selectActive } from '../state/store.js';
import * as actions from '../state/actions.js';
import { getExportPattern, resolveExportFilename, renderSnapshotPNG } from '../services/exporter.js';
import { APP_VERSION } from '../version.js';
import { $, avatarMarkup, setBonusesMarkup, download, domCanvas, toast } from './dom.js';

export const KEYS = ['characters', 'activeId'];

let root, getState;

const stat = (label, value, sub = '') =>
  `<div class="stat"><small>${E(label)}</small><strong>${E(value)}</strong><span>${sub}</span></div>`;

export function mount({ store, onEdit, onHistory }) {
  root = $('section.content');
  getState = store.getState;

  root.addEventListener('click', e => {
    const c = selectActive(getState());
    if (!c) return;
    if (e.target.closest('#editBtn')) onEdit(c);
    else if (e.target.closest('#deleteBtn')) {
      if (confirm(`¿Eliminar a ${c.nombre}?`)) actions.deleteCharacter(c.id);
    } else if (e.target.closest('#snapshotBtn')) snapshot(c);
    else if (e.target.closest('#historyBtn')) onHistory(c);
  });
}

/** Captura PNG: el servicio dibuja y devuelve el Blob; aquí solo se descarga. */
async function snapshot(c) {
  try {
    const blob = await renderSnapshotPNG(c, { createCanvas: domCanvas, title: `✦ BITÁCORA GENSHIN ${APP_VERSION}` });
    download(blob, resolveExportFilename(getExportPattern(), c, 'png'));
  } catch (err) {
    toast(err.message || 'No se pudo generar la imagen');
  }
}

export function render(state) {
  const c = selectActive(state);
  $('#snapshotBtn', root).disabled = !c;
  $('#historyBtn', root).disabled = !c;
  const detail = $('#detail', root);

  if (!c) {
    detail.innerHTML =
      '<div class="panel empty"><h2>✦ Comienza tu bitácora</h2><p>Añade un personaje o importa un archivo JSON.</p></div>';
    return;
  }

  const a = c.atributos,
    d = derived(c),
    w = c.arma || {},
    setsHtml = setBonusesMarkup(c);

  detail.innerHTML =
    `<div id="captureArea">` +
    `<div class="hero ${E(c.elemento.toLowerCase())}">` +
    `<div class="hero-main">${avatarMarkup(c, true)}<div><span class="eyebrow">${E(c.elemento.toUpperCase())} · ${c.rareza} ESTRELLAS</span><h2>${E(c.nombre)}</h2><p>✦ ${'★'.repeat(c.rareza)} · Nivel ${E(c.nivel)}</p></div></div>` +
    `<div class="hero-meta"><span>C${c.constelacion} · Constelación</span><span>♡ Amistad ${c.amistad}</span><button id="editBtn" class="ghost">✎ Editar</button><button id="deleteBtn" class="danger">Eliminar</button></div>` +
    `</div>` +
    `<div class="section-title">◈ Atributos del personaje</div>` +
    `<div class="stat-grid">` +
    `${stat('VIDA MÁX.', F(d.vida), `${F(a.vida?.base)} base + ${F(a.vida?.extra)} extra`)}` +
    `${stat('ATQ', F(d.ataque), `${F(a.ataque?.base)} base + ${F(a.ataque?.extra)} extra`)}` +
    `${stat('DEF', F(d.defensa), `${F(a.defensa?.base)} base + ${F(a.defensa?.extra)} extra`)}` +
    `${stat('MAESTRÍA ELEMENTAL', F(a.maestria))}` +
    `${stat('PROB. CRIT', F(a.probCrit) + '%')}` +
    `${stat('DAÑO CRIT', F(a.danoCrit) + '%')}` +
    `${stat('RECARGA', F(a.recarga) + '%')}` +
    `${(a.bonos || []).map(b => stat('BONO ' + b.tipo, F(b.valor) + '%')).join('')}` +
    `</div>` +
    `<div class="section-title">✧ Build Analyzer <span class="hint">Métricas descriptivas, no simulación de daño</span></div>` +
    `<div class="stat-grid analyzer">` +
    `${stat('CV SUBSTATS', F(d.cv), 'Sin estadísticas principales')}` +
    `${stat('CRIT ESPERADO', F((d.critExpected - 1) * 100) + '%', 'Bonificación media relativa de críticos')}` +
    `${stat('RATIO DAÑO / PROB.', d.ratio === null ? '—' : F(d.ratio), 'Referencial')}` +
    `</div>` +
    `<div class="section-title">⚔ Arma y talentos</div>` +
    `<div class="two-col">` +
    `<article class="panel"><h3>${E(w.nombre || 'Sin arma')}</h3><p>Nv. ${E(w.nivel || '—')} · R${N(w.refinamiento)} · ATQ base ${F(w.ataqueBase)}</p><p>${E(w.subestadistica?.tipo || 'Subestadística')}: ${F(w.subestadistica?.valor)}</p></article>` +
    `<article class="panel"><h3>Talentos de combate</h3><p>Ataque normal ${N(c.talentos?.normal)} · Elemental ${N(c.talentos?.elemental)} · Definitiva ${N(c.talentos?.definitiva)}</p></article>` +
    `</div>` +
    `${c.aquelarres.length ? `<div class="section-title">✦ Aquelarre / talentos especiales</div>${c.aquelarres.map(t => `<article class="panel witch"><h3>${E(t.nombre)} · Nv. ${N(t.nivel)}</h3><p>${E(t.descripcion)}</p></article>`).join('')}` : ''}` +
    `<div class="section-title">⬡ Artefactos y bonos de conjunto <span class="hint">CV = 2 × Prob. CRIT + Daño CRIT de substats</span></div>` +
    `${setsHtml ? `<div id="cardSetBonuses" class="set-bonuses-summary">${setsHtml}</div>` : ''}` +
    `<div class="artifacts">${c.artefactos.map(t => `<article class="panel artifact"><div class="artifact-top"><span>${E(t.ranura)}</span><span>+${N(t.nivel)}</span></div><h3>${E(t.nombre || 'Sin equipar')}</h3><small>${E(t.conjunto || 'Sin conjunto')}</small><p class="mainstat">${E(t.principal.tipo || '—')} +${F(t.principal.valor)}${/%/.test(t.principal.tipo) ? '%' : ''}</p><ul>${t.secundarias.map(s => `<li>${E(s.tipo)} +${F(s.valor)}${/%/.test(s.tipo) ? '%' : ''}</li>`).join('')}</ul><div class="artifact-score">CV ${F(cv(t))} · Puntuación ${F(quality(t, c.perfil))}</div></article>`).join('')}</div>` +
    `<p class="disclaimer">La puntuación ponderada depende del perfil seleccionado; no representa una nota universal de calidad ni sustituye un cálculo de daño.</p>` +
    `</div>`;
}
