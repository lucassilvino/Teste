export const STATUS_LABELS = {
  owned: 'Tenho',
  missing: 'Falta',
  duplicate: 'Repetida',
};

export const SAMPLE_STICKERS = [
  { code: 'USA-01', team: 'Estados Unidos', name: 'Escudo oficial', status: 'owned', quantity: 1 },
  { code: 'MEX-10', team: 'México', name: 'Estádio Azteca', status: 'missing', quantity: 1 },
  { code: 'CAN-07', team: 'Canadá', name: 'Mascote', status: 'duplicate', quantity: 2 },
  { code: 'BRA-09', team: 'Brasil', name: 'Camisa principal', status: 'owned', quantity: 1 },
];

export function normalizeSticker(formData) {
  const code = String(formData.code ?? '').trim().toUpperCase();
  const team = String(formData.team ?? '').trim();
  const name = String(formData.name ?? '').trim();
  const status = Object.hasOwn(STATUS_LABELS, formData.status) ? formData.status : 'owned';
  const quantity = Math.max(1, Number.parseInt(formData.quantity, 10) || 1);

  if (!code || !team || !name) {
    throw new Error('Preencha código, seleção/categoria e nome da figura.');
  }

  return { code, team, name, status, quantity };
}

export function upsertSticker(stickers, sticker) {
  const normalized = normalizeSticker(sticker);
  const existingIndex = stickers.findIndex((item) => item.code === normalized.code);

  if (existingIndex === -1) {
    return [...stickers, normalized].sort(sortByCode);
  }

  return stickers
    .map((item, index) => (index === existingIndex ? normalized : item))
    .sort(sortByCode);
}

export function removeSticker(stickers, code) {
  return stickers.filter((sticker) => sticker.code !== code);
}

export function filterStickers(stickers, { search = '', status = 'all' } = {}) {
  const query = search.trim().toLowerCase();

  return stickers.filter((sticker) => {
    const matchesStatus = status === 'all' || sticker.status === status;
    const matchesQuery = [sticker.code, sticker.team, sticker.name]
      .join(' ')
      .toLowerCase()
      .includes(query);

    return matchesStatus && matchesQuery;
  });
}

export function summarizeStickers(stickers) {
  return stickers.reduce(
    (summary, sticker) => {
      summary.total += sticker.quantity;
      summary[sticker.status] += sticker.quantity;
      return summary;
    },
    { total: 0, owned: 0, missing: 0, duplicate: 0 },
  );
}

export function buildTradeList(stickers) {
  const missing = stickers.filter((sticker) => sticker.status === 'missing');
  const duplicates = stickers.filter((sticker) => sticker.status === 'duplicate');
  const format = (items) => (items.length ? items.map(formatTradeItem).join('\n') : 'Nenhuma');

  return [`Faltantes:\n${format(missing)}`, `Repetidas:\n${format(duplicates)}`].join('\n\n');
}

function formatTradeItem(sticker) {
  return `- ${sticker.code} | ${sticker.team} | ${sticker.name} (${sticker.quantity}x)`;
}

function sortByCode(first, second) {
  return first.code.localeCompare(second.code, 'pt-BR', { numeric: true });
}
