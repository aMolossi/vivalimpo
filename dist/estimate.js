
(() => {
  'use strict';
  const { items, services } = window.VIVALIMPO_DATA;
  const currency = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
  const round = (value) => Math.round(value * 100) / 100;

  function validQuantity(quantity) {
    return Number.isInteger(quantity) && quantity >= 1 && quantity <= 20;
  }

  function measuredArea(width, height) {
    const validSide = (side) =>
      Number.isFinite(side) && side >= 0.1 && side <= 100;
    const area = width * height;
    if (!validSide(width) || !validSide(height) || area > 500) return null;
    return round(area);
  }

  function estimateLine(draft) {
    const item = items[draft.item];
    const model = item.models[draft.model];
    const rates = {
      limpeza: model[1],
      protecao: model[2],
      completo: model[1] + model[2],
    };
    if (
      !Object.hasOwn(rates, draft.service) ||
      (draft.service !== 'limpeza' && !item.protect)
    ) {
      throw new RangeError('Serviço incompatível com a peça.');
    }
    const quantity = item.area
      ? measuredArea(draft.width, draft.height)
      : draft.quantity;
    if (item.area ? quantity === null : !validQuantity(quantity)) {
      throw new RangeError(
        'Quantidade ou medidas fora dos limites da simulação.',
      );
    }
    return {
      ...draft,
      quantity,
      area: Boolean(item.area),
      modelLabel: model[0],
      total: round(rates[draft.service] * quantity),
    };
  }

  function lineText(line) {
    const measurement = line.area
      ? `${line.quantity.toLocaleString('pt-BR')} m² (${line.width.toLocaleString('pt-BR')} × ${line.height.toLocaleString('pt-BR')} m)`
      : `${line.quantity} unidade(s)`;
    return `${services[line.service].label}\n${items[line.item].label} · ${line.modelLabel}\n${measurement} · média de ${currency.format(line.total)}`;
  }

  const cartTotal = (cart) =>
    cart.reduce((cents, line) => cents + Math.round(line.total * 100), 0) / 100;
  window.VIVALIMPO_ESTIMATE = {
    validQuantity,
    measuredArea,
    estimateLine,
    lineText,
    cartTotal,
    money: currency.format,
  };
})();
