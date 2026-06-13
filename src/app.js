import {
  SAMPLE_STICKERS,
  STATUS_LABELS,
  buildTradeList,
  filterStickers,
  normalizeSticker,
  removeSticker,
  summarizeStickers,
  upsertSticker,
} from './sticker-utils.js';

const STORAGE_KEY = 'album-copa-2026:stickers';

const elements = {
  form: document.querySelector('#sticker-form'),
  code: document.querySelector('#code'),
  team: document.querySelector('#team'),
  name: document.querySelector('#name'),
  status: document.querySelector('#status'),
  quantity: document.querySelector('#quantity'),
  search: document.querySelector('#search'),
  statusFilter: document.querySelector('#status-filter'),
  list: document.querySelector('#sticker-list'),
  emptyState: document.querySelector('#empty-state'),
  totalCount: document.querySelector('#total-count'),
  ownedCount: document.querySelector('#owned-count'),
  missingCount: document.querySelector('#missing-count'),
  duplicateCount: document.querySelector('#duplicate-count'),
  tradeList: document.querySelector('#trade-list'),
  seedButton: document.querySelector('#seed-button'),
  clearButton: document.querySelector('#clear-button'),
  copyButton: document.querySelector('#copy-button'),
  copyFeedback: document.querySelector('#copy-feedback'),
};

let stickers = loadStickers();

render();

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();

  try {
    const formData = Object.fromEntries(new FormData(elements.form));
    stickers = upsertSticker(stickers, formData);
    saveStickers(stickers);
    elements.form.reset();
    elements.quantity.value = 1;
    elements.code.focus();
    render();
  } catch (error) {
    window.alert(error.message);
  }
});

elements.search.addEventListener('input', render);
elements.statusFilter.addEventListener('change', render);

elements.seedButton.addEventListener('click', () => {
  stickers = SAMPLE_STICKERS.reduce((collection, sticker) => upsertSticker(collection, sticker), stickers);
  saveStickers(stickers);
  render();
});

elements.clearButton.addEventListener('click', () => {
  if (!stickers.length || !window.confirm('Deseja apagar todas as figuras cadastradas?')) {
    return;
  }

  stickers = [];
  saveStickers(stickers);
  render();
});

elements.copyButton.addEventListener('click', async () => {
  await navigator.clipboard.writeText(elements.tradeList.value);
  elements.copyFeedback.textContent = 'Lista copiada para a área de transferência.';
  window.setTimeout(() => {
    elements.copyFeedback.textContent = '';
  }, 2500);
});

elements.list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');

  if (!button) {
    return;
  }

  const { action, code } = button.dataset;
  const sticker = stickers.find((item) => item.code === code);

  if (action === 'delete') {
    stickers = removeSticker(stickers, code);
    saveStickers(stickers);
    render();
    return;
  }

  if (action === 'edit' && sticker) {
    fillForm(sticker);
  }
});

function render() {
  const filtered = filterStickers(stickers, {
    search: elements.search.value,
    status: elements.statusFilter.value,
  });
  const summary = summarizeStickers(stickers);

  elements.totalCount.textContent = summary.total;
  elements.ownedCount.textContent = summary.owned;
  elements.missingCount.textContent = summary.missing;
  elements.duplicateCount.textContent = summary.duplicate;
  elements.tradeList.value = buildTradeList(stickers);
  elements.emptyState.hidden = filtered.length > 0;
  elements.list.innerHTML = filtered.map(renderStickerRow).join('');
}

function renderStickerRow(sticker) {
  return `
    <tr>
      <td><strong>${escapeHtml(sticker.code)}</strong></td>
      <td>${escapeHtml(sticker.team)}</td>
      <td>${escapeHtml(sticker.name)}</td>
      <td><span class="badge badge--${sticker.status}">${STATUS_LABELS[sticker.status]}</span></td>
      <td>${sticker.quantity}</td>
      <td class="row-actions">
        <button type="button" class="secondary" data-action="edit" data-code="${escapeHtml(sticker.code)}">Editar</button>
        <button type="button" class="danger" data-action="delete" data-code="${escapeHtml(sticker.code)}">Excluir</button>
      </td>
    </tr>
  `;
}

function fillForm(sticker) {
  elements.code.value = sticker.code;
  elements.team.value = sticker.team;
  elements.name.value = sticker.name;
  elements.status.value = sticker.status;
  elements.quantity.value = sticker.quantity;
  elements.code.focus();
}

function loadStickers() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.map(normalizeSticker).sort((first, second) => first.code.localeCompare(second.code)) : [];
  } catch {
    return [];
  }
}

function saveStickers(nextStickers) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStickers));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    };

    return entities[character];
  });
}
