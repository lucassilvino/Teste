import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTradeList,
  filterStickers,
  normalizeSticker,
  removeSticker,
  summarizeStickers,
  upsertSticker,
} from '../src/sticker-utils.js';

test('normaliza dados de uma figura', () => {
  assert.deepEqual(
    normalizeSticker({ code: ' bra-01 ', team: ' Brasil ', name: ' Escudo ', status: 'invalid', quantity: '0' }),
    { code: 'BRA-01', team: 'Brasil', name: 'Escudo', status: 'owned', quantity: 1 },
  );
});

test('insere e atualiza figuras pelo código', () => {
  const collection = upsertSticker([], { code: 'arg-02', team: 'Argentina', name: 'Bandeira', status: 'missing', quantity: 1 });
  const updated = upsertSticker(collection, { code: 'ARG-02', team: 'Argentina', name: 'Bandeira', status: 'owned', quantity: 1 });

  assert.equal(updated.length, 1);
  assert.equal(updated[0].status, 'owned');
});

test('filtra figuras por busca e status', () => {
  const collection = [
    { code: 'BRA-01', team: 'Brasil', name: 'Escudo', status: 'owned', quantity: 1 },
    { code: 'MEX-10', team: 'México', name: 'Estádio', status: 'missing', quantity: 1 },
  ];

  assert.deepEqual(filterStickers(collection, { search: 'méx', status: 'missing' }), [collection[1]]);
  assert.deepEqual(filterStickers(collection, { search: 'escudo', status: 'missing' }), []);
});

test('resume quantidades por status', () => {
  const summary = summarizeStickers([
    { code: 'BRA-01', team: 'Brasil', name: 'Escudo', status: 'owned', quantity: 1 },
    { code: 'CAN-07', team: 'Canadá', name: 'Mascote', status: 'duplicate', quantity: 3 },
    { code: 'MEX-10', team: 'México', name: 'Estádio', status: 'missing', quantity: 1 },
  ]);

  assert.deepEqual(summary, { total: 5, owned: 1, missing: 1, duplicate: 3 });
});

test('remove figura por código e gera lista de trocas', () => {
  const collection = [
    { code: 'BRA-01', team: 'Brasil', name: 'Escudo', status: 'owned', quantity: 1 },
    { code: 'CAN-07', team: 'Canadá', name: 'Mascote', status: 'duplicate', quantity: 2 },
    { code: 'MEX-10', team: 'México', name: 'Estádio', status: 'missing', quantity: 1 },
  ];

  assert.equal(removeSticker(collection, 'BRA-01').length, 2);
  assert.match(buildTradeList(collection), /Faltantes:\n- MEX-10/);
  assert.match(buildTradeList(collection), /Repetidas:\n- CAN-07/);
});
