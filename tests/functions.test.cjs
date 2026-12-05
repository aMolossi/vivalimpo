const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../dist/data.js');
require('../dist/estimate.js');
require('../dist/faq-search.js');

const { validQuantity, measuredArea, estimateLine, lineText, cartTotal } =
  window.VIVALIMPO_ESTIMATE;
const sofa = { item: 'sofa', model: 2, quantity: 2 };

test('quantidades são inteiras, de uma até vinte peças', () => {
  for (const value of [1, 2, 20]) assert.ok(validQuantity(value));
  for (const value of [0, -1, 21, 1.5, NaN, Infinity, '2'])
    assert.equal(validQuantity(value), false);
});

test('áreas respeitam limites por lado e por peça antes de arredondar', () => {
  assert.equal(measuredArea(0.1, 0.1), 0.01);
  assert.equal(measuredArea(1.23, 2.34), 2.88);
  assert.equal(measuredArea(100, 5), 500);
  for (const sides of [
    [0, 2],
    [-1, -1],
    [101, 1],
    [0.09, 2],
    [100, 5.01],
    [25.01, 19.993],
    [Infinity, 1],
    [1, NaN],
  ]) {
    assert.equal(measuredArea(...sides), null);
  }
});

test('valor médio por serviço e por quantidade', () => {
  for (const [service, expected] of [
    ['limpeza', 400],
    ['protecao', 480],
    ['completo', 880],
  ]) {
    const line = estimateLine({ ...sofa, service });
    assert.equal(line.total, expected);
    assert.match(lineText(line), /Sofá de 3 lugares/);
    assert.match(lineText(line), /2 unidade/);
  }
});

test('catálogo só permite proteção para peças compatíveis', () => {
  for (const [key, item] of Object.entries(window.VIVALIMPO_DATA.items)) {
    for (const [modelIndex, [, clean, protect]] of item.models.entries()) {
      const draft = {
        item: key,
        model: modelIndex,
        quantity: 1,
        width: 1,
        height: 1,
      };
      assert.equal(estimateLine({ ...draft, service: 'limpeza' }).total, clean);
      for (const service of ['protecao', 'completo']) {
        if (item.protect)
          assert.equal(
            estimateLine({ ...draft, service }).total,
            service === 'completo' ? clean + protect : protect,
          );
        else
          assert.throws(() => estimateLine({ ...draft, service }), RangeError);
      }
    }
  }
  assert.throws(() => estimateLine({ ...sofa, service: 'outro' }), RangeError);
  assert.throws(
    () => estimateLine({ ...sofa, service: 'limpeza', quantity: 0 }),
    RangeError,
  );
});

test('resumo por m² e total conservam centavos e medidas', () => {
  const line = estimateLine({
    item: 'cortina',
    service: 'completo',
    model: 0,
    width: 1.23,
    height: 2.34,
  });
  assert.equal(line.total, 187.2);
  assert.match(lineText(line), /2,88 m² \(1,23 × 2,34 m\)/);
  assert.equal(cartTotal([]), 0);
  assert.equal(cartTotal([{ total: 0.1 }, { total: 0.2 }]), 0.3);
  assert.equal(
    cartTotal([line, estimateLine({ ...sofa, service: 'limpeza' })]),
    587.2,
  );
  assert.throws(
    () =>
      estimateLine({
        item: 'cortina',
        service: 'limpeza',
        model: 0,
        width: 100,
        height: 6,
      }),
    RangeError,
  );
});

test('cada pergunta publicada retorna a própria resposta', () => {
  for (const entry of window.VIVALIMPO_DATA.faq) {
    const result = window.VIVALIMPO_SEARCH.search(entry.q.toUpperCase());
    assert.equal(result.kind, 'match', entry.q);
    assert.deepEqual(result.matches, [entry], entry.q);
  }
  for (const text of ['', '   ', '?!', 'de um'])
    assert.equal(window.VIVALIMPO_SEARCH.search(text).kind, 'none');
});
