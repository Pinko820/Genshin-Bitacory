/* Estado encapsulado del borrador del editor y lectura de sus controles. */
import { slots, n as N, computeSets } from '../../domain/core.js';
import { $$ } from '../dom.js';

function readValue(el) {
  return el.type === 'number' || el.dataset.num ? N(el.value) : el.value.trim();
}

export function setPath(obj, path, value) {
  const parts = path.split('.');
  let x = obj;
  parts.slice(0, -1).forEach((p, i) => {
    if (x[p] == null) x[p] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    x = x[p];
  });
  x[parts.at(-1)] = value;
}

export function readFormInto(obj, formFields) {
  obj.aquelarres = [];
  if (obj.atributos) obj.atributos.bonos = [];
  $$('[data-path]', formFields).forEach(el => setPath(obj, el.dataset.path, readValue(el)));
  obj.artefactos.forEach((a, i) => {
    a.ranura = slots[i];
  });
  return obj;
}

export function syncDraftFromForm(draft, formFields) {
  if (!draft) return null;
  readFormInto(draft, formFields);
  draft.conjuntosActivos = computeSets(draft.artefactos);
  return draft;
}

export function createDraftController() {
  let draft = null;

  return {
    get: () => draft,
    set: value => {
      draft = value;
      return draft;
    },
    clear: () => {
      draft = null;
    },
    setImage: value => {
      if (draft) draft.imagen = value;
    },
    clearImage: () => {
      if (draft) delete draft.imagen;
    },
    readInto: (obj, formFields) => readFormInto(obj, formFields),
    sync: formFields => syncDraftFromForm(draft, formFields)
  };
}
