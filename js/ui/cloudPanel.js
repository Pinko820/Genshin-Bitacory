/* Bitácora Genshin 5.0.0 — UI de la nube: diálogo de sesión/sincronización, conflictos y
 * gestor de imágenes. Escucha los eventos de js/services/cloud.js y pinta; los clics se
 * traducen en llamadas al servicio (que devuelve Promesas o { ok, message }).
 * El texto de estado (syncStatus) vive en el store; aquí solo se refleja.
 */
import { esc as E, clone } from '../domain/core.js';
import * as actions from '../state/actions.js';
import { cloud, formatError } from '../services/cloud.js';
import { buildBackup } from '../services/exporter.js';
import { $, download } from './dom.js';

export const KEYS = ['syncStatus'];

let getState;
const feedback = msg => ($('#cloudFeedback').textContent = msg);
const showError = err => feedback(formatError(err));
const credentials = () => [$('#cloudEmail').value, $('#cloudPassword').value];

export function render({ syncStatus }) {
  $('#cloudStatus').textContent = syncStatus;
  $('#cloudBtn').textContent = '☁ ' + syncStatus;
}

function renderUser(u) {
  $('#cloudSignedOut').hidden = !!u;
  $('#cloudSignedIn').hidden = !u;
  $('#cloudUser').textContent = u ? u.email + ' · ' + u.uid : '';
}

function renderConflicts(items = cloud.getConflicts()) {
  $('#conflictList').innerHTML = items.length
    ? items
        .map(
          c =>
            `<article class="panel"><h3>${E(c.local?.nombre || c.remote?.nombre || c.id)}</h3>` +
            `<p>Detectado: ${new Date(c.detectedAt).toLocaleString()}</p>` +
            `<p>Local: ${c.local ? 'Edición local disponible' : 'Eliminación local'} · Nube: ${c.remote ? 'Versión remota disponible' : 'No existe en nube'}</p>` +
            `<div class="actions">${c.local ? `<button class="primary" data-resolve="${E(c.id)}" data-choice="local">Conservar local</button>` : ''}` +
            `${c.remote ? `<button class="ghost" data-resolve="${E(c.id)}" data-choice="remote">Conservar nube</button>` : ''}</div></article>`
        )
        .join('')
    : '<p class="muted">No hay conflictos pendientes.</p>';
}

/** Abre el gestor de imágenes con el nombre del personaje ya escrito (lo usa el editor). */
export function openImageManager(name = '') {
  $('#imageCharacter').value = name;
  $('#imageDialog').showModal();
}

async function saveImageFromDialog() {
  try {
    const name = $('#imageCharacter').value.trim();
    if (!name) throw new Error('Indica el personaje.');
    const { data, uploaded } = await cloud.saveImage(name, $('#imageFile').files[0]);
    $('#imageStatus').textContent =
      'Imagen guardada localmente' + (uploaded ? ' y subida a Firebase Storage.' : '. Se subirá al conectar.');
    $('#imagePreview').innerHTML = `<img alt="Imagen de ${E(name)}" src="${data}" style="max-width:100%;max-height:180px">`;
  } catch (err) {
    $('#imageStatus').textContent = err.message;
  }
}

export function mount({ store }) {
  getState = store.getState;

  // Servicio → store / DOM
  cloud.on('status', actions.setSyncStatus);
  cloud.on('feedback', feedback);
  cloud.on('user', renderUser);
  cloud.on('conflicts', renderConflicts);

  // Botones de la cabecera
  $('.topactions').addEventListener('click', e => {
    if (e.target.closest('#cloudBtn')) $('#cloudDialog').showModal();
    else if (e.target.closest('#conflictBtn')) {
      renderConflicts();
      $('#conflictDialog').showModal();
    } else if (e.target.closest('#imagesBtn')) $('#imageDialog').showModal();
  });

  // Diálogo de sesión (delegación)
  const actionsById = {
    cloudClose: () => $('#cloudDialog').close(),
    cloudLogin: () => cloud.signIn(...credentials()).catch(showError),
    cloudRegister: () => cloud.register(...credentials()).catch(showError),
    cloudGoogle: () => cloud.signInWithGoogle().catch(showError),
    cloudReset: () =>
      cloud
        .resetPassword($('#cloudEmail').value)
        .then(() => feedback('Correo de recuperación solicitado.'))
        .catch(showError),
    cloudLogout: () => cloud.signOut().catch(showError),
    cloudSyncNow: () => {
      cloud.syncNow();
      feedback('Sincronización solicitada.');
    },
    cloudBackup: () => {
      const { payload, filename } = buildBackup(clone(getState().characters));
      download(payload, filename, 'application/json');
    }
  };
  $('#cloudDialog').addEventListener('click', e => {
    const btn = e.target.closest('button[id]');
    if (btn && actionsById[btn.id]) actionsById[btn.id]();
  });

  $('#conflictList').addEventListener('click', e => {
    const b = e.target.closest('[data-resolve]');
    if (!b) return;
    const { message } = cloud.resolveConflict(b.dataset.resolve, b.dataset.choice);
    if (message) feedback(message);
  });

  $('#imageDialog').addEventListener('click', e => {
    if (e.target.closest('#saveImage')) saveImageFromDialog();
  });

  window.addEventListener('online', () => cloud.setOnline(true));
  window.addEventListener('offline', () => cloud.setOnline(false));
}
