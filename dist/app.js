(() => {
  'use strict';
  const { items, services, faq } = window.VIVALIMPO_DATA;
  const config = window.VIVALIMPO_CONFIG || {};
  const chat = document.querySelector('#chat'),
    messages = document.querySelector('#messages'),
    actions = document.querySelector('#chat-actions');
  const {
    money,
    validQuantity,
    measuredArea,
    estimateLine,
    lineText,
    cartTotal,
  } = window.VIVALIMPO_ESTIMATE;
  const featuredFaq = faq.slice(0, 4);
  const fresh = () => ({
    cart: [],
    draft: {},
    question: '',
    other: '',
    region: '',
    neighborhood: '',
    period: '',
  });
  let state = fresh(),
    history = [],
    step = 'welcome',
    promptStart = 0;
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `assets/icons.svg#${name}`);
    svg.append(use);
    return svg;
  }
  function bubble(text, user = false, notice = false) {
    const el = document.createElement('div');
    el.className = 'bubble' + (user ? ' user' : '') + (notice ? ' notice' : '');
    el.textContent = text;
    messages.append(el);
    messages.scrollTop = messages.scrollHeight;
  }
  function choice(label, handler) {
    const b = document.createElement('button');
    b.className = 'choice';
    b.textContent = label;
    b.addEventListener('click', handler);
    actions.append(b);
  }
  function go(next, answer, patch = {}) {
    const form = actions.querySelector('form');
    const fields = form ? Array.from(new FormData(form)) : [];
    history.push({ step, state, promptStart, fields });
    if (answer) bubble(answer, true);
    state = { ...state, ...patch };
    step = next;
    render();
  }
  function reset() {
    state = fresh();
    history = [];
    step = 'welcome';
    messages.replaceChildren();
    render();
  }
  function form(fields, submit, buttonLabel = 'Continuar') {
    const f = document.createElement('form'),
      values = {};
    for (const field of fields) {
      const label = document.createElement('label');
      label.textContent = field.label;
      const input = document.createElement(
        field.multiline ? 'textarea' : 'input',
      );
      input.id = `answer-${field.name}`;
      input.name = field.name;
      label.htmlFor = input.id;
      input.required = true;
      input.maxLength = field.maxLength || 300;
      if (!field.multiline) input.type = field.type || 'text';
      input.placeholder = field.placeholder || '';
      if (field.value !== undefined) input.value = field.value;
      if (field.min !== undefined) input.min = field.min;
      if (field.max !== undefined) input.max = field.max;
      if (field.step !== undefined) input.step = field.step;
      if (field.inputMode) input.inputMode = field.inputMode;
      values[field.name] = input;
      f.append(label, input);
    }
    const error = document.createElement('p');
    error.className = 'error';
    error.setAttribute('role', 'alert');
    const button = document.createElement('button');
    button.className = 'button';
    button.type = 'submit';
    button.textContent = buttonLabel;
    button.append(icon('arrow-up-right'));
    f.append(error, button);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = Object.fromEntries(
        Object.entries(values).map(([key, input]) => [key, input.value.trim()]),
      );
      if (Object.values(value).some((v) => !v)) {
        error.textContent = 'Preencha os campos para continuar.';
        return;
      }
      submit(value, error);
    });
    actions.append(f);
  }
  function draftItem() {
    return items[state.draft.item];
  }
  function summary() {
    const lines = ['Olá! Vim pelo pré-atendimento da VivaLimpo.'];
    if (state.cart.length) {
      lines.push(
        'Gostaria de uma avaliação para:',
        state.cart.map(lineText).join('\n\n'),
        `Total médio de referência: ${money(cartTotal(state.cart))}`,
      );
    }
    if (state.other) lines.push(`Solicitação especial: ${state.other}`);
    if (state.question) lines.push(`Minha dúvida: ${state.question}`);
    if (state.region) lines.push(`Cidade: ${state.region}`);
    if (state.neighborhood) lines.push(`Bairro: ${state.neighborhood}`);
    if (state.period) lines.push(`Preferência: ${state.period}`);
    lines.push(
      'Entendo que os valores são médias demonstrativas. É necessária uma avaliação para definir o valor real e confirmar a disponibilidade.',
    );
    return lines.join('\n\n');
  }
  function whatsapp() {
    const number = String(config.whatsapp || '').replace(/\D/g, '');
    if (/^55\d{10,11}$/.test(number)) {
      const a = document.createElement('a');
      a.className = 'button whatsapp-link';
      a.href = `https://wa.me/${number}?text=${encodeURIComponent(summary())}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'Continuar no WhatsApp';
      a.append(icon('message-circle'));
      actions.append(a);
    } else {
      bubble(
        'O número de atendimento não está configurado. Você pode copiar seu resumo.',
      );
    }
    choice('Copiar resumo', async (e) => {
      const button = e.currentTarget;
      try {
        await navigator.clipboard.writeText(summary());
        button.textContent = 'Resumo copiado';
      } catch {
        bubble('Selecione e copie o resumo:\n\n' + summary());
      }
    });
  }
  function sourceLinks(entry) {
    if (!entry.sources?.length) return null;
    const container = document.createElement('div');
    container.className = 'faq-sources';
    const label = document.createElement('span');
    label.textContent = 'Referências: ';
    container.append(label);
    entry.sources.forEach((key) => {
      const source = window.VIVALIMPO_DATA.sources[key];
      if (!source) return;
      const link = document.createElement('a');
      link.href = source.url;
      link.textContent = source.label;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      container.append(link);
    });
    return container;
  }
  function showAnswer(entry) {
    bubble(entry.q + '\n\n' + entry.a);
    const links = sourceLinks(entry);
    if (links) messages.lastElementChild.append(links);
    messages.scrollTop = messages.scrollHeight;
  }
  function askQuestion(question) {
    go('faq-result', question, { question });
  }
  function renderSearchResult() {
    const result = window.VIVALIMPO_SEARCH.search(state.question);
    if (result.kind === 'match') {
      showAnswer(result.matches[0]);
      choice('Tenho outra dúvida', () => go('faq'));
      choice('Quero simular um orçamento', () =>
        go('service', null, { draft: {} }),
      );
    } else if (result.kind === 'suggestions') {
      bubble(
        'Encontrei estes assuntos próximos da sua pergunta. Algum deles responde à sua dúvida?',
      );
      result.matches.forEach((entry) =>
        choice(entry.q, () =>
          go('faq-selected', entry.q, { specialFaq: entry.id }),
        ),
      );
    } else {
      bubble(
        'Não encontrei uma resposta suficientemente próxima na nossa FAQ. Posso levar sua pergunta para um atendente, junto com os detalhes que você já informou.',
      );
    }
    choice('Falar com um atendente', () =>
      go('handoff', 'Quero falar com um atendente'),
    );
    if (result.kind !== 'match')
      choice('Escrever outra dúvida', () => go('faq'));
  }
  function render() {
    promptStart = messages.children.length;
    actions.replaceChildren();
    document.querySelector('#back').disabled = !history.length;
    switch (step) {
      case 'welcome':
        bubble(
          'Olá! Vamos cuidar do seu estofado?\n\nPosso ajudar você a escolher entre higienização e impermeabilização, calcular um valor médio ou tirar uma dúvida.',
        );
        choice('Simular meu orçamento', () =>
          go('service', 'Quero simular meu orçamento'),
        );
        choice('Tirar uma dúvida', () => go('faq', 'Tenho uma dúvida'));
        choice('Falar com um atendente', () =>
          go('handoff', 'Quero falar com um atendente'),
        );
        break;
      case 'service':
        bubble('Qual cuidado você procura?');
        Object.entries(services).forEach(([key, value]) =>
          choice(value.label, () =>
            go(state.draft.item ? 'model' : 'item', value.label, {
              draft: { item: state.draft.item, service: key },
            }),
          ),
        );
        break;
      case 'item':
        bubble(
          state.draft.service === 'limpeza'
            ? 'O que você quer higienizar?'
            : 'Qual peça você gostaria de proteger? A compatibilidade do tecido será avaliada antes da aplicação.',
        );
        Object.entries(items)
          .filter(
            ([, item]) => state.draft.service === 'limpeza' || item.protect,
          )
          .forEach(([key, item]) =>
            choice(item.label, () =>
              go('model', item.label, { draft: { ...state.draft, item: key } }),
            ),
          );
        choice('Outro item', () => go('other', 'Tenho outro item'));
        break;
      case 'model': {
        const item = draftItem();
        if (state.draft.service !== 'limpeza' && !item.protect) {
          bubble(
            'Para esta peça, a simulação disponível é de higienização. Se você precisa de proteção, a equipe pode avaliar seu caso.',
          );
          choice('Simular higienização', () =>
            go('model', 'Higienização', {
              draft: { ...state.draft, service: 'limpeza' },
            }),
          );
          choice('Consultar atendente', () =>
            go('handoff', 'Quero consultar a proteção desta peça', {
              other: `Impermeabilização de ${item.label}`,
            }),
          );
          break;
        }
        bubble(
          `Vamos avaliar ${item.label.toLowerCase()}. Qual opção descreve sua peça?`,
        );
        item.models.forEach(([label], index) =>
          choice(label, () =>
            go(item.area ? 'measure' : 'quantity', label, {
              draft: { ...state.draft, model: index },
            }),
          ),
        );
        if (state.draft.item === 'carro') {
          choice('Banco de couro: consultar avaliação', () =>
            go('special', 'Quero avaliar um banco de couro', {
              specialFaq: 'couro',
              other:
                'Avaliação de banco de couro do carro; confirmar tratamento e orçamento.',
            }),
          );
          choice('Cintos de segurança: consultar limpeza', () =>
            go('special', 'Quero consultar a limpeza dos cintos', {
              specialFaq: 'cintos',
              other:
                'Consultar limpeza de cintos conforme o manual do veículo. Sem solicitação de impermeabilização de cintos.',
            }),
          );
        }
        choice('Outro tamanho ou material', () =>
          go('other', 'Preciso de uma avaliação diferente'),
        );
        break;
      }
      case 'faq-result':
        renderSearchResult();
        break;
      case 'faq-selected':
        showAnswer(faq.find((entry) => entry.id === state.specialFaq));
        choice('Perguntar outra coisa', () => go('faq'));
        choice('Falar com atendente', () =>
          go('handoff', 'Quero falar com um atendente'),
        );
        break;
      case 'special':
        showAnswer(faq.find((entry) => entry.id === state.specialFaq));
        choice('Pedir avaliação ao atendente', () =>
          go('handoff', 'Quero confirmar os cuidados com o atendente'),
        );
        choice('Tenho outra dúvida', () => go('faq'));
        break;
      case 'quantity':
        bubble('Quantas peças desse mesmo tipo entram no pedido?');
        form(
          [
            {
              name: 'quantity',
              label: 'Quantidade de peças',
              type: 'number',
              value: '1',
              min: 1,
              max: 20,
              step: 1,
            },
          ],
          (v, error) => {
            const quantity = Number(v.quantity);
            if (!validQuantity(quantity)) {
              error.textContent = 'Informe uma quantidade inteira de 1 a 20.';
              return;
            }
            go('estimate', `${quantity} peça(s)`, {
              draft: { ...state.draft, quantity },
            });
          },
        );
        break;
      case 'measure':
        bubble(
          'Qual é a medida aproximada, em metros? Para cortinas, use a largura total do tecido × a altura. Para carpetes e tapetes, use largura × comprimento.',
        );
        form(
          [
            {
              name: 'width',
              label: 'Largura total (m)',
              type: 'number',
              min: 0.1,
              max: 100,
              step: 0.01,
              placeholder: 'Ex.: 3',
              inputMode: 'decimal',
            },
            {
              name: 'height',
              label:
                draftItem() === items.cortina
                  ? 'Altura (m)'
                  : 'Comprimento (m)',
              type: 'number',
              min: 0.1,
              max: 100,
              step: 0.01,
              placeholder: 'Ex.: 2',
              inputMode: 'decimal',
            },
          ],
          (v, error) => {
            const width = Number(v.width),
              height = Number(v.height),
              area = measuredArea(width, height);
            if (area === null) {
              error.textContent =
                'A simulação atende até 500 m². Para avaliar uma área maior, fale com a equipe.';
              return;
            }
            go('estimate', `${width} × ${height} m`, {
              draft: { ...state.draft, width, height },
            });
          },
        );
        choice('Pedir ajuda com as medidas', () =>
          go('handoff', 'Preciso de ajuda com as medidas', {
            other: `${services[state.draft.service].label} de ${draftItem().label}: confirmar medidas com a equipe.`,
          }),
        );
        break;
      case 'estimate': {
        const item = draftItem(),
          line = estimateLine(state.draft);
        bubble(
          `Resumo inicial\n\n${services[line.service].label}\n${item.label} · ${line.modelLabel}\n${line.quantity.toLocaleString('pt-BR')} ${item.area ? 'm²' : 'unidade(s)'}\n\nValor médio: ${money(line.total)}`,
        );
        bubble(
          'Atenção: é necessária uma avaliação para definir o valor real. Este é apenas um valor médio demonstrativo. Tecido, medidas, estado da peça e deslocamento podem alterar o orçamento.',
          false,
          true,
        );
        choice('Continuar com este item', () =>
          go('region', 'Continuar', { cart: [...state.cart, line], draft: {} }),
        );
        choice('Adicionar outro item', () =>
          go('service', 'Quero incluir outra peça', {
            cart: [...state.cart, line],
            draft: {},
          }),
        );
        break;
      }
      case 'region':
        bubble('Em qual cidade será o atendimento?');
        ['Cuiabá', 'Várzea Grande', 'Outra cidade'].forEach((region) =>
          choice(region, () =>
            go(region === 'Outra cidade' ? 'city' : 'neighborhood', region, {
              region,
            }),
          ),
        );
        break;
      case 'city':
        bubble(
          'Qual cidade? A equipe precisa confirmar a disponibilidade fora de Cuiabá e Várzea Grande.',
        );
        form(
          [
            {
              name: 'city',
              label: 'Cidade',
              placeholder: 'Digite sua cidade',
              maxLength: 80,
            },
          ],
          (v) => go('neighborhood', v.city, { region: v.city }),
        );
        break;
      case 'neighborhood':
        bubble(
          'Qual é o bairro? O endereço completo pode ficar para a conversa com a equipe.',
        );
        form(
          [
            {
              name: 'neighborhood',
              label: 'Bairro',
              placeholder: 'Ex.: Jardim das Américas',
              maxLength: 80,
            },
          ],
          (v) => go('period', v.neighborhood, { neighborhood: v.neighborhood }),
        );
        break;
      case 'period':
        bubble(
          'Qual período você prefere? O horário ainda precisa ser confirmado.',
        );
        [
          'Durante a semana · manhã',
          'Durante a semana · tarde',
          'Sábado · manhã',
          'Quero combinar com a equipe',
        ].forEach((period) =>
          choice(period, () => go('summary', period, { period })),
        );
        break;
      case 'summary':
        bubble(
          `Seu pedido está organizado.\n\n${state.cart.map(lineText).join('\n\n')}\n\nTotal médio: ${money(cartTotal(state.cart))}\n${state.region} · ${state.neighborhood}\n${state.period}`,
        );
        bubble(
          'É necessária uma avaliação para definir o valor real. A conversa no WhatsApp confirma o orçamento e o agendamento.',
          false,
          true,
        );
        whatsapp();
        choice('Tenho uma dúvida antes', () => go('faq'));
        break;
      case 'other':
        bubble(
          'Conte qual é a peça, o serviço que você procura e o tamanho aproximado, se souber. A equipe vai avaliar seu pedido.',
        );
        form(
          [
            {
              name: 'other',
              label: 'Descreva seu pedido',
              multiline: true,
              placeholder: 'Ex.: limpeza de uma cabeceira de tecido de 1,60 m',
              maxLength: 500,
            },
          ],
          (v) => go('handoff', v.other, { other: v.other }),
          'Consultar atendente',
        );
        break;
      case 'faq':
        bubble(
          'Escreva sua dúvida sobre limpeza, impermeabilização, produtos ou cuidados. Vou procurar uma resposta na FAQ. Para confirmar o tratamento da sua peça ou restrições de uso, você pode continuar com um atendente.',
        );
        form(
          [
            {
              name: 'question',
              label: 'Sua dúvida',
              placeholder: 'Ex.: a impermeabilização muda a cor?',
              maxLength: 300,
            },
          ],
          (v) => askQuestion(v.question),
          'Buscar resposta',
        );
        featuredFaq.forEach((entry) =>
          choice(entry.q, () => askQuestion(entry.q)),
        );
        choice('Produtos, alergias e cuidados', () =>
          go('faq-care', 'Quero saber sobre produtos e cuidados'),
        );
        choice('Falar com um atendente', () =>
          go('handoff', 'Quero falar com um atendente'),
        );
        break;
      case 'faq-care':
        bubble(
          'Escolha um assunto ou volte para escrever sua pergunta. As orientações dependem do produto e não substituem a avaliação da equipe.',
        );
        [
          'cheiro-imper',
          'cor',
          'uso-protecao',
          'saude',
          'alergias',
          'produtos-limpeza',
          'produtos-protecao',
        ].forEach((id) => {
          const entry = faq.find((e) => e.id === id);
          choice(entry.q, () => askQuestion(entry.q));
        });
        choice('Escrever minha dúvida', () => go('faq'));
        break;
      case 'handoff':
        bubble(
          'Vamos continuar com um atendente. Sua solicitação e os detalhes preenchidos seguem no resumo.\n\nAo abrir o WhatsApp, confira a mensagem e toque em enviar.',
        );
        whatsapp();
        choice('Voltar ao início', reset);
        break;
    }
    messages.scrollTop = messages.scrollHeight;
  }
  function openChat({ item, service, question } = {}) {
    if (!messages.children.length) reset();
    if (question) {
      const cart =
        step === 'estimate'
          ? [...state.cart, estimateLine(state.draft)]
          : state.cart;
      go('handoff', question, { question, cart });
    } else if (item || service) {
      go(
        service ? 'item' : 'service',
        item ? items[item].label : services[service].label,
        { draft: { item, service } },
      );
    }
    if (!chat.open) chat.showModal();
    messages.scrollTop = messages.scrollHeight;
  }
  document
    .querySelectorAll('[data-start]')
    .forEach((b) => b.addEventListener('click', () => openChat()));
  document
    .querySelectorAll('[data-start-service]')
    .forEach((b) =>
      b.addEventListener('click', () =>
        openChat({ service: b.dataset.startService }),
      ),
    );
  const cardCopy = {
    sofa: [
      'O SEU CANTO DE DESCANSO',
      'Cuide dos assentos, braços e encostos que acompanham sua rotina.',
      'Quero avaliar meu sofá',
    ],
    colchao: [
      'PARA A HORA DE DESACELERAR',
      'Higienização para o colchão de solteiro, casal, queen ou king.',
      'Quero avaliar meu colchão',
    ],
    cadeira: [
      'DO JANTAR AO HOME OFFICE',
      'Atenção aos tecidos dos assentos de casa e das cadeiras de trabalho.',
      'Consultar higienização',
    ],
    carpete: [
      'CONFORTO A CADA PASSO',
      'Um tratamento que considera a área, o material e a instalação.',
      'Avaliar minha peça',
    ],
    carro: [
      'MAIS CUIDADO EM CADA TRAJETO',
      'Limpeza de bancos de tecido, com avaliação do revestimento e das manchas.',
      'Avaliar os bancos do carro',
    ],
    cortina: [
      'UM NOVO OLHAR PARA O AMBIENTE',
      'Conte as medidas e o tipo de tecido para consultar o cuidado adequado.',
      'Avaliar minhas cortinas',
    ],
    pelucia: [
      'CARINHO COM O QUE TEM HISTÓRIA',
      'O companheiro das brincadeiras também merece cuidado. Consulte a limpeza de acordo com o tamanho e os materiais.',
      'Consultar limpeza',
    ],
  };
  Object.entries(items).forEach(([key, item]) => {
    const b = document.createElement('article');
    b.className = 'service' + (key === 'pelucia' ? ' wide-service' : '');
    b.dataset.item = key;
    const symbol = document.createElement('span');
    symbol.className = 'service-icon';
    symbol.append(icon(item.icon));
    const body = document.createElement('div'),
      small = document.createElement('small'),
      h3 = document.createElement('h3'),
      p = document.createElement('p'),
      strong = document.createElement('button');
    strong.className = 'service-cta';
    strong.setAttribute('aria-label', cardCopy[key][2] + ' · ' + item.label);
    small.textContent = cardCopy[key][0];
    h3.textContent = item.label;
    p.textContent = cardCopy[key][1];
    strong.textContent = cardCopy[key][2];
    strong.append(icon('arrow-up-right'));
    body.append(small, h3, p);
    b.append(symbol, body, strong);
    strong.addEventListener('click', () => openChat({ item: key }));
    document.querySelector('#service-cards').append(b);
  });
  document.querySelector('#back').addEventListener('click', () => {
    const previous = history.pop();
    if (!previous) return;
    state = previous.state;
    step = previous.step;
    while (messages.children.length > previous.promptStart)
      messages.lastElementChild.remove();
    render();
    for (const [name, value] of previous.fields) {
      actions.querySelector('form').elements.namedItem(name).value = value;
    }
  });
  document.querySelector('#restart').addEventListener('click', reset);
  document
    .querySelector('#close-chat')
    .addEventListener('click', () => chat.close());

  const faqDialog = document.querySelector('#faq-dialog'),
    searchResult = document.querySelector('#faq-search-result');
  function faqDetail(entry) {
    const d = document.createElement('details'),
      s = document.createElement('summary'),
      p = document.createElement('p');
    s.textContent = entry.q;
    p.textContent = entry.a;
    d.append(s, p);
    const links = sourceLinks(entry);
    if (links) d.append(links);
    return d;
  }
  featuredFaq.forEach((entry) =>
    document.querySelector('#featured-faq').append(faqDetail(entry)),
  );
  faq
    .slice(featuredFaq.length)
    .forEach((entry) =>
      document.querySelector('#all-faq').append(faqDetail(entry)),
    );
  document
    .querySelector('#open-faq')
    .addEventListener('click', () => faqDialog.showModal());
  document
    .querySelector('#close-faq')
    .addEventListener('click', () => faqDialog.close());
  document.querySelector('#faq-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const question = document.querySelector('#faq-query').value.trim();
    if (!question) return;
    searchResult.replaceChildren();
    const result = window.VIVALIMPO_SEARCH.search(question);
    const p = document.createElement('p');
    p.className = 'search-feedback';
    p.textContent =
      result.kind === 'none'
        ? 'Não encontrei uma resposta próxima. Você pode levar sua pergunta ao atendente.'
        : result.kind === 'suggestions'
          ? 'Estes assuntos podem ajudar. Escolha o que corresponde à sua dúvida:'
          : 'Encontrei esta orientação na FAQ:';
    searchResult.append(p);
    result.matches.forEach((entry) => {
      const detail = faqDetail(entry);
      if (result.kind === 'match') detail.open = true;
      searchResult.append(detail);
    });
    if (result.kind === 'none') {
      const b = document.createElement('button');
      b.className = 'button';
      b.textContent = 'Levar minha dúvida ao atendente';
      b.addEventListener('click', () => {
        faqDialog.close();
        openChat({ question });
      });
      searchResult.append(b);
    }
  });
  document.querySelector('#faq-attendant').addEventListener('click', () => {
    const question = document.querySelector('#faq-query').value.trim();
    faqDialog.close();
    openChat({
      question: question || 'Quero tirar uma dúvida sobre os serviços.',
    });
  });
})();
