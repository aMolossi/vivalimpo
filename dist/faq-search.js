

(() => {
  'use strict';
  const normalize = (text) =>
    String(text)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\bsoja\b/g, 'sofa')
      .replace(/mancha de vindo/g, 'mancha de vinho')
      .replace(/\s+/g, ' ')
      .trim();
  const stops = new Set(
    'a o os as um uma de do da dos das em no na nos nas para por e ou que qual quais quanto como com se meu minha meus minhas eu ele ela isso este esta esse essa voces vcs voce pode posso vai sao tem ter muito mais precisa preciso sera ser ficar fica'.split(
      ' ',
    ),
  );
  const synonyms = {
    secar: ['enxugar', 'enxuto', 'secagem', 'seco'],
    cheiro: ['odor', 'fedido', 'fedor', 'odores'],
    urina: ['xixi', 'mijou', 'mijo'],
    crianca: ['bebe', 'criancas', 'bebes'],
    pet: ['pets', 'cachorro', 'gato', 'animal', 'animais'],
    preco: ['precos', 'valor', 'valores', 'custo', 'custa'],
    tecido: ['tecidos', 'revestimento', 'revestimentos'],
    pelucia: ['pelucias', 'ursinho', 'ursinhos', 'urso', 'ursos'],
    tempo: ['demora', 'demorar'],
    carro: ['veiculo', 'automovel'],
    impermeabilizacao: ['impermeabilizar', 'impermeavel', 'blindagem'],
    higienizacao: ['higienizar', 'lavar', 'lavagem', 'limpar', 'limpeza'],
    pagamento: ['pagar', 'pagamentos'],
  };
  const vocabulary = new Map();
  for (const [key, words] of Object.entries(synonyms)) {
    for (const word of words) vocabulary.set(word, key);
  }
  const canonical = (token) => vocabulary.get(token) || token;
  const tokens = (text) =>
    new Set(
      normalize(text)
        .split(' ')
        .filter((t) => t.length > 2 && !stops.has(t))
        .map(canonical),
    );
  const faq = window.VIVALIMPO_DATA.faq;
  const index = faq.map((entry) => ({
    entry,
    tokens: tokens(`${entry.q} ${entry.tags.join(' ')}`),
    phrases: entry.phrases.map(normalize),
  }));
  const byId = new Map(faq.map((entry) => [entry.id, entry]));
  const byQuestion = new Map(faq.map((entry) => [normalize(entry.q), entry]));
  const frequency = new Map();
  for (const record of index) {
    for (const token of record.tokens)
      frequency.set(token, (frequency.get(token) || 0) + 1);
  }
  function search(question) {
    const normalized = normalize(question),
      query = tokens(question);
    if (!normalized || query.size === 0) return { kind: 'none', matches: [] };


    const direct = (id) => ({ kind: 'match', matches: [byId.get(id)] });
    if (byQuestion.has(normalized))
      return direct(byQuestion.get(normalized).id);
    const protection = /impermeabil|blindagem|protecao|protetor/.test(
      normalized,
    );
    if (/\bcintos?\b/.test(normalized)) return direct('cintos');
    if (
      /alerg|\basma\b|rinite|bronquite|sensibilidade quimica/.test(normalized)
    )
      return direct('alergias');
    if (/\bcouro\b/.test(normalized)) return direct('couro');
    if (/urina|xixi|mijou/.test(normalized)) return direct('urina');
    if (/\bvinho\b/.test(normalized)) return direct('vinho');
    if (
      /saude|risco|toxic|inalacao|inflamavel|perigoso|faz mal/.test(normalized)
    )
      return direct('saude');
    if (/produto|marca|formulacao|composicao/.test(normalized)) {
      const cleaning = /limp|higien|lavar|lavagem/.test(normalized);
      if (protection && cleaning)
        return {
          kind: 'suggestions',
          matches: [
            byId.get('produtos-limpeza'),
            byId.get('produtos-protecao'),
          ],
        };
      if (protection) return direct('produtos-protecao');
      if (cleaning) return direct('produtos-limpeza');
    }
    if (
      /cor\b|cores\b|desbot|textura|toque/.test(normalized) &&
      /mud|alter|desbot|preserv/.test(normalized)
    )
      return direct('cor');
    if (protection && /cheiro|odor|perfume/.test(normalized))
      return direct('cheiro-imper');
    if (protection && /usar|sentar|liberad|liberacao/.test(normalized))
      return direct('uso-protecao');
    if (
      /tempo|demora|leva|duracao/.test(normalized) &&
      /limp|higien|lavagem/.test(normalized) &&
      !/secar|secagem|enxug|usar|umid/.test(normalized)
    )
      return direct('tempo-limpeza');
    if (protection && /banco|carro|veiculo|automotiv/.test(normalized))
      return direct('carro-protecao');
    if (
      protection &&
      /dura|reaplic|meses|anos/.test(normalized) &&
      !/secar|secagem|enxug/.test(normalized)
    )
      return direct('duracao');
    if (protection && /protege|proteje|proteger|cobre/.test(normalized))
      return direct('protecao');
    const ranked = index
      .map((record) => {
        const overlaps = [...query].filter((t) => record.tokens.has(t));
        const phrase = record.phrases.some((p) => normalized.includes(p));

        let score = overlaps.reduce(
          (sum, t) =>
            sum + 1 + Math.log((index.length + 1) / (frequency.get(t) + 1)),
          0,
        );
        if (phrase) score += 6;

        if (
          record.entry.id === 'secagem' &&
          /secar|secagem|enxug|umid|molhad|quando.*usar|posso.*usar/.test(
            normalized,
          )
        )
          score += 5;
        if (record.entry.id === 'secagem' && /usar.*mesmo dia/.test(normalized))
          score += 9;
        if (record.entry.id === 'antes' && /usar.*mesmo dia/.test(normalized))
          score -= 6;
        if (
          record.entry.id === 'duracao' &&
          /dura|durabilidade|reaplic/.test(normalized)
        )
          score += 5;
        if (
          record.entry.id === 'seguranca' &&
          /segur|toxic|faz mal|inflamavel/.test(normalized)
        )
          score += 5;
        return {
          entry: record.entry,
          score,
          overlaps: overlaps.length,
          phrase,
        };
      })
      .filter(
        (r) => r.score >= 3 && (r.overlaps >= 2 || r.phrase || r.score >= 5),
      )
      .sort((a, b) => b.score - a.score);
    if (!ranked.length) return { kind: 'none', matches: [] };
    const best = ranked[0];
    if (!best.phrase && best.overlaps < 2 && best.score < 7)
      return { kind: 'none', matches: [] };
    const ambiguous = ranked[1] && best.score - ranked[1].score < 2.1;
    return {
      kind: ambiguous ? 'suggestions' : 'match',
      matches: ranked.slice(0, ambiguous ? 3 : 1).map((r) => r.entry),
    };
  }
  window.VIVALIMPO_SEARCH = { search, normalize };
})();
