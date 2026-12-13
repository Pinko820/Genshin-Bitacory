/* Vista previa en vivo y resúmenes de acordeones del editor. */
import { esc as E, n as N, fmt as F } from '../../domain/core.js';
import { derived, safeCv, mainStatText } from '../../domain/analyzer.js';
import { resolveCharacterImage } from '../../services/images.js';
import { $, icon, avatarMarkup, setBonusesMarkup } from '../dom.js';

function updateArtifactSummaries(draft) {
  (draft?.artefactos || []).forEach((t, i) => {
    const put = (kind, text) => {
      const el = $(`[data-acc-${kind}="${i}"]`);
      if (el) el.textContent = text;
    };
    put('level', `+${N(t?.nivel)}`);
    put('main', mainStatText(t));
    put('cv', `CV ${F(safeCv(t))}`);
  });
}

export function createLivePreviewController({ getDraft, syncDraft }) {
  let previewRaf = null;

  function render() {
    const draft = getDraft();
    if (!draft) return;
    const d = derived(draft),
      a = draft.atributos || {},
      w = draft.arma || {},
      nombre = draft.nombre || 'Nuevo personaje',
      setsHtml = setBonusesMarkup(draft),
      setsCompactHtml = setBonusesMarkup(draft, { compact: true });

    const bonusBox = $('#editorSetBonuses');
    if (bonusBox) bonusBox.innerHTML = setsHtml;

    updateArtifactSummaries(draft);

    const thumbBox = $('#editorImgThumb');
    if (thumbBox) {
      const imgSrc = resolveCharacterImage(draft);
      thumbBox.innerHTML = imgSrc
        ? `<img src="${E(imgSrc)}" alt="${E(nombre)}">`
        : icon(draft.elemento);
    }

    const previewPane = $('#editorLivePreview');
    if (previewPane) {
      previewPane.innerHTML =
        `<div class="live-card">` +
        `<div class="live-card-head">${avatarMarkup(draft)}<div><span class="eyebrow">${E(draft.elemento)} · ${draft.rareza}★</span><h3>${E(nombre)}</h3><small>Nv. ${E(draft.nivel)} · C${N(draft.constelacion)} · Amistad ${N(draft.amistad)}</small></div></div>` +
        `<div class="live-stats-mini">` +
        `<div class="live-stat-pill"><span>Vida</span><strong>${F(d.vida)}</strong></div>` +
        `<div class="live-stat-pill"><span>ATQ</span><strong>${F(d.ataque)}</strong></div>` +
        `<div class="live-stat-pill"><span>DEF</span><strong>${F(d.defensa)}</strong></div>` +
        `<div class="live-stat-pill"><span>Maestría</span><strong>${F(a.maestria)}</strong></div>` +
        `<div class="live-stat-pill"><span>Prob / Daño</span><strong>${F(a.probCrit)}% / ${F(a.danoCrit)}%</strong></div>` +
        `<div class="live-stat-pill"><span>CV Substats</span><strong>${F(d.cv)}</strong></div>` +
        `</div>` +
        `<div class="live-stat-pill"><span>Arma / Talentos</span><strong>${E(w.nombre || 'Sin arma')} · ${N(draft.talentos?.normal)}/${N(draft.talentos?.elemental)}/${N(draft.talentos?.definitiva)}</strong></div>` +
        `${setsCompactHtml ? `<div><span class="eyebrow">BONOS DE CONJUNTO ACTIVOS</span><div class="set-bonuses-summary" style="margin-top:6px;margin-bottom:0">${setsCompactHtml}</div></div>` : ''}` +
        `</div>`;
    }
  }

  function schedule() {
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(() => {
      previewRaf = null;
      syncDraft();
      render();
    });
  }

  function cancel() {
    if (!previewRaf) return;
    cancelAnimationFrame(previewRaf);
    previewRaf = null;
  }

  return { render, schedule, cancel };
}
