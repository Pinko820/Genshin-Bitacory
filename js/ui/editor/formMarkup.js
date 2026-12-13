/* Renderizado HTML del editor: campos, píldoras, filas dinámicas y pestañas. */
import {
  slots, elements, subtypes, mainTypes, esc as E, n as N, fmt as F
} from '../../domain/core.js';
import { safeCv, mainStatText } from '../../domain/analyzer.js';
import { resolveCharacterImage } from '../../services/images.js';
import { $, $$, icon } from '../dom.js';

export const ASCENSION_LEVELS = [
  '1/20', '20/20', '20/40', '40/40', '40/50', '50/50', '50/60',
  '60/60', '60/70', '70/70', '70/80', '80/80', '80/90', '90/90'
];
export const QUICK_ARTIFACT_LEVELS = [0, 4, 8, 12, 16, 20];
export const CONSTELLATIONS = [0, 1, 2, 3, 4, 5, 6];
export const FRIENDSHIP = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const TALENT_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const BONUS_TYPES = ['Daño Físico', ...elements.map(el => 'Daño ' + el), 'Bono de Curación'];

/** Comparación tolerante: numérica si ambos lados son números, textual en otro caso. */
export function same(a, b) {
  const x = String(a ?? '').trim(),
    y = String(b ?? '').trim();
  return x !== '' && y !== '' && !isNaN(x) && !isNaN(y) ? Number(x) === Number(y) : x === y;
}

/** Campo de formulario con entrada, textarea o select. */
export function field(label, path, value = '', type = 'text', options, attrs = '') {
  const v = E(value ?? '');
  let control;
  if (options) {
    const opts = options.map(o =>
      o && typeof o === 'object'
        ? { value: String(o.value), label: String(o.label ?? o.value) }
        : { value: String(o), label: String(o) }
    );
    const known = value === '' || value == null || opts.some(o => o.value === String(value));
    const list = known ? opts : [{ value: String(value), label: String(value) }, ...opts];
    control = `<select data-path="${path}">${list
      .map(
        o =>
          `<option value="${E(o.value)}" ${o.value === String(value) ? 'selected' : ''}>${E(o.label)}</option>`
      )
      .join('')}</select>`;
  } else if (type === 'textarea') {
    control = `<textarea rows="3" data-path="${path}">${v}</textarea>`;
  } else {
    control = `<input type="${type}" ${type === 'number' ? 'step="any"' : ''} data-path="${path}" value="${v}" ${attrs}>`;
  }
  return `<label class="field"><span>${E(label)}</span>${control}</label>`;
}

export function group(title, html, cls = 'fields') {
  return `<fieldset><legend>${title}</legend><div class="${cls}">${html}</div></fieldset>`;
}

export function pillButtons(path, values, current, fmt = v => String(v)) {
  return values
    .map(v => {
      const on = same(v, current);
      return `<button type="button" class="pill-btn${on ? ' active' : ''}" data-set-path="${path}" data-set-value="${E(v)}" aria-pressed="${on}">${E(fmt(v))}</button>`;
    })
    .join('');
}

export function pillField(label, path, values, current, fmt) {
  const cur = current ?? '';
  const num = Number(cur);
  const list =
    cur !== '' && !isNaN(num) && !values.some(v => same(v, cur))
      ? [...values, num].sort((a, b) => a - b)
      : values;
  return (
    `<div class="field field-wide" role="group" aria-label="${E(label)}"><span>${E(label)}</span>` +
    `<input type="hidden" data-path="${path}" data-num="1" value="${E(cur)}">` +
    `<div class="pill-group">${pillButtons(path, list, cur, fmt)}</div></div>`
  );
}

export function syncPills(path, value) {
  $$('#formFields .pill-btn').forEach(btn => {
    if (btn.dataset.setPath !== path) return;
    const on = same(btn.dataset.setValue, value);
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

export function witchFields(t, i) {
  const tipo = t.tipo || (/rito|taumaturg|bruja|aquelarre/i.test(t.nombre || '') ? 'aquelarre' : 'talento');
  return (
    `<div class="witch-edit"><div class="fields">` +
    `${field('Tipo', `aquelarres.${i}.tipo`, tipo, 'text', [
      { value: 'talento', label: 'Talento especial' },
      { value: 'aquelarre', label: 'Aquelarre' }
    ])}` +
    `${field('Nombre', `aquelarres.${i}.nombre`, t.nombre)}` +
    `${field('Nivel', `aquelarres.${i}.nivel`, t.nivel, 'number')}` +
    `${field('Descripción', `aquelarres.${i}.descripcion`, t.descripcion, 'textarea')}` +
    `</div><button type="button" class="danger remove-witch">Quitar talento</button></div>`
  );
}

export function bonusRow(b, i) {
  const cur = b?.tipo ?? '';
  const opts = ['', ...BONUS_TYPES];
  if (cur !== '' && !BONUS_TYPES.includes(cur)) opts.splice(1, 0, cur);
  return (
    `<div class="bonus-row">` +
    `<select data-path="atributos.bonos.${i}.tipo" aria-label="Tipo de bono">${opts
      .map(
        o =>
          `<option value="${E(o)}" ${o === cur ? 'selected' : ''}>${o === '' ? '— Tipo de bono —' : E(o)}</option>`
      )
      .join('')}</select>` +
    `<input type="number" step="any" data-path="atributos.bonos.${i}.valor" value="${E(b?.valor ?? '')}" placeholder="Valor %" aria-label="Valor del bono (%)">` +
    `<button type="button" class="danger remove-bonus" aria-label="Quitar bono">✕</button>` +
    `</div>`
  );
}

/** Renumera los data-path de una lista dinámica tras añadir o quitar filas. */
export function reindexRows(container, rowSelector, prefix) {
  if (!container) return;
  const re = new RegExp('^' + prefix.replace(/\./g, '\\.') + '\\.\\d+\\.');
  container.querySelectorAll(rowSelector).forEach((row, i) => {
    row.querySelectorAll('[data-path]').forEach(el => {
      el.dataset.path = el.dataset.path.replace(re, `${prefix}.${i}.`);
    });
  });
}

export function artifactSlotMarkup(slot, i, t) {
  const slotMainTypes = mainTypes.filter(type =>
    slot === 'Flor'
      ? type === 'Vida'
      : slot === 'Pluma'
      ? type === 'ATQ'
      : slot === 'Reloj'
      ? ['Vida %', 'DEF %', 'ATQ %', 'Maestría Elemental', 'Recarga de Energía %'].includes(type)
      : slot === 'Tiara'
      ? [
          'Vida %',
          'DEF %',
          'ATQ %',
          'Maestría Elemental',
          'Prob. CRIT %',
          'Daño CRIT %',
          'Bono de Curación %'
        ].includes(type)
      : true
  );
  const levelPath = `artefactos.${i}.nivel`;
  return (
    `<details class="artifact-accordion"${i === 0 ? ' open' : ''}>` +
    `<summary>` +
    `<span class="acc-slot">${E(slot)}</span>` +
    `<span class="acc-level" data-acc-level="${i}">+${N(t.nivel)}</span>` +
    `<span class="acc-main" data-acc-main="${i}">${E(mainStatText(t))}</span>` +
    `<span class="acc-cv" data-acc-cv="${i}">CV ${F(safeCv(t))}</span>` +
    `</summary>` +
    `<div class="artifact-accordion-body"><div class="fields">` +
    `${field('Nombre', `artefactos.${i}.nombre`, t.nombre)}` +
    `<div class="field"><span>Nivel</span><div class="level-control">` +
    `<input type="number" step="any" data-path="${levelPath}" value="${E(t.nivel ?? '')}" aria-label="Nivel de ${E(slot)}">` +
    `<div class="pill-group" role="group" aria-label="Nivel rápido de ${E(slot)}">${pillButtons(levelPath, QUICK_ARTIFACT_LEVELS, t.nivel)}</div>` +
    `</div></div>` +
    `${field('Conjunto', `artefactos.${i}.conjunto`, t.conjunto, 'text', undefined, 'list="setsDatalist" autocomplete="off" placeholder="Escribe o elige un conjunto"')}` +
    `${field('Principal · tipo', `artefactos.${i}.principal.tipo`, t.principal.tipo, 'text', slotMainTypes)}` +
    `${field('Principal · valor', `artefactos.${i}.principal.valor`, t.principal.valor, 'number')}` +
    `${Array.from(
      { length: 4 },
      (_, j) =>
        field(`Sub ${j + 1} · tipo`, `artefactos.${i}.secundarias.${j}.tipo`, t.secundarias[j]?.tipo, 'text', [
          '',
          ...subtypes
        ]) +
        field(
          `Sub ${j + 1} · valor`,
          `artefactos.${i}.secundarias.${j}.valor`,
          t.secundarias[j]?.valor,
          'number'
        )
    ).join('')}` +
    `</div></div></details>`
  );
}

export function renderEditorMarkup(d, setNames) {
  const currentImg = resolveCharacterImage(d);
  const statLabels = { vida: 'Vida', ataque: 'ATQ', defensa: 'DEF' };
  $('[data-tab-panel="general"]').innerHTML =
    group(
      'Datos generales',
      field('Nombre *', 'nombre', d.nombre) +
        field('Nivel', 'nivel', d.nivel, 'text', ASCENSION_LEVELS) +
        field('Elemento', 'elemento', d.elemento, 'text', elements) +
        field('Rareza', 'rareza', d.rareza, 'number', [4, 5]) +
        field('Perfil de evaluación', 'perfil', d.perfil || 'personalizado', 'text', [
          { value: 'personalizado', label: 'Personalizado' },
          { value: 'fisico', label: 'Físico' },
          { value: 'elemental', label: 'Elemental' },
          { value: 'soporte', label: 'Soporte' }
        ]) +
        pillField('Constelación', 'constelacion', CONSTELLATIONS, d.constelacion, v => 'C' + v) +
        pillField('Amistad', 'amistad', FRIENDSHIP, d.amistad)
    ) +
    group(
      'Atributos',
      ['base', 'extra']
        .map(part =>
          ['vida', 'ataque', 'defensa']
            .map(k =>
              field(`${statLabels[k]} ${part}`, `atributos.${k}.${part}`, d.atributos[k]?.[part], 'number')
            )
            .join('')
        )
        .join('') +
        [
          ['Maestría', 'maestria'],
          ['Prob. CRIT %', 'probCrit'],
          ['Daño CRIT %', 'danoCrit'],
          ['Recarga %', 'recarga']
        ]
          .map(([t, k]) => field(t, 'atributos.' + k, d.atributos[k], 'number'))
          .join(''),
      'fields fields-compact'
    ) +
    `<fieldset><legend>Bonos de daño y curación <button type="button" id="addBonus" class="ghost">＋ Añadir bono</button></legend><div id="bonusFields" class="bonus-list">${(d.atributos.bonos || []).map((b, i) => bonusRow(b, i)).join('')}</div></fieldset>`;

  $('[data-tab-panel="weapon"]').innerHTML =
    group(
      'Arma',
      field('Nombre', 'arma.nombre', d.arma.nombre) +
        field('Nivel', 'arma.nivel', d.arma.nivel, 'text', ASCENSION_LEVELS) +
        field('Refinamiento', 'arma.refinamiento', d.arma.refinamiento, 'number', [1, 2, 3, 4, 5]) +
        field('ATQ base', 'arma.ataqueBase', d.arma.ataqueBase, 'number') +
        field('Subestadística · tipo', 'arma.subestadistica.tipo', d.arma.subestadistica?.tipo, 'text', [
          '',
          ...subtypes
        ]) +
        field(
          'Subestadística · valor',
          'arma.subestadistica.valor',
          d.arma.subestadistica?.valor,
          'number'
        )
    ) +
    group(
      'Talentos',
      pillField('Ataque normal', 'talentos.normal', TALENT_LEVELS, d.talentos.normal) +
        pillField('Habilidad elemental', 'talentos.elemental', TALENT_LEVELS, d.talentos.elemental) +
        pillField('Definitiva', 'talentos.definitiva', TALENT_LEVELS, d.talentos.definitiva)
    ) +
    `<fieldset><legend>Aquelarre / talentos especiales <button type="button" id="addWitch" class="ghost">＋ Añadir</button></legend><div id="witchFields">${d.aquelarres.map((t, i) => witchFields(t, i)).join('')}</div></fieldset>`;

  $('#editorArtifactsList').innerHTML =
    `<datalist id="setsDatalist">${setNames
      .map(n => `<option value="${E(n)}"></option>`)
      .join('')}</datalist>` +
    `<fieldset><legend>Artefactos equipados</legend>${slots
      .map((slot, i) => artifactSlotMarkup(slot, i, d.artefactos[i]))
      .join('')}</fieldset>`;

  $('#editorImageControls').innerHTML = `
    <span class="eyebrow">IMAGEN DEL PERSONAJE (SISTEMA HÍBRIDO)</span>
    <div class="hybrid-image-row">
      <div id="editorImgThumb" class="hybrid-thumb-preview">
        ${currentImg ? `<img src="${E(currentImg)}" alt="Vista previa">` : icon(d.elemento)}
      </div>
      <div class="hybrid-image-actions">
        <label class="ghost" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px">
          ⇧ Subir imagen
          <input type="file" id="editorCustomImgFile" accept="image/png,image/jpeg,image/webp" hidden>
        </label>
        <button type="button" id="editorOpenGalleryBtn" class="ghost">▦ Gestor híbrido</button>
        <button type="button" id="editorClearImgBtn" class="ghost">↺ Usar icono elemental</button>
      </div>
    </div>
    <p id="editorImgStatus" class="hint" style="margin:6px 0 0">Catálogo automático, caché local o subida personalizada a Storage.</p>
  `;

  $('#editorCustomFields').innerHTML = group(
    'Ajustes de ficha',
    field('URL o ruta de imagen personalizada', 'imagen', currentImg)
  );
}
