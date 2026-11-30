/* Axis · interface */
(function () {
  'use strict';
  const N = window.Nox;
  const S = N.store;
  const esc = N.esc;
  const fmt = N.fmt;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Ícones ---------- */
  const ic = (paths, cls = '') =>
    `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const I = {
    left: ic('<path d="m15 18-6-6 6-6"/>'),
    right: ic('<path d="m9 18 6-6-6-6"/>'),
    x: ic('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    trash: ic('<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'),
    inArrow: ic('<path d="M17 7 7 17"/><path d="M17 17H7V7"/>'),
    outArrow: ic('<path d="M7 7h10v10"/><path d="M7 17 17 7"/>'),
    adjust: ic('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'),
    back: ic('<path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m12 9 6 6"/><path d="m18 9-6 6"/>'),
    download: ic('<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>'),
    upload: ic('<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>'),
    share: ic('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>'),
    plus: ic('<path d="M12 5v14M5 12h14"/>'),
    check: ic('<path d="M20 6 9 17l-5-5"/>'),
    repeat: ic('<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>'),
    card: ic('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'),
    calendar: ic('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
    receipt: ic('<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>'),
  };

  const EMOJIS = ['🍔', '☕', '🍺', '🛒', '🚌', '⛽', '🚗', '🎮', '🎬', '🎓', '📚', '🛍️', '👕', '🏠', '💡', '📱', '💊', '🏋️', '💇', '🐶', '🎁', '✈️', '🧾', '📦'];
  const COLORS = ['#F59E0B', '#3B82F6', '#EC4899', '#A78BFA', '#14B8A6', '#F97316', '#06B6D4', '#EAB308', '#84CC16', '#9CA3AF'];
  const MOV_SUGGEST = {
    in: ['Salário', 'Pix recebido', 'Transferência recebida', 'Reembolso', 'Freela'],
    out: ['Pix enviado', 'Boleto', 'Fatura do cartão', 'Saque', 'Transferência'],
  };

  /* ---------- Estado da interface ---------- */
  const UI_KEY = 'nox:ui';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch (e) { /* ignora */ }
  const ui = {
    // abas antigas (dividas/banco/calc) caem nas novas
    tab: ['gastos', 'carteira', 'agenda', 'compras'].includes(saved.tab) ? saved.tab
      : saved.tab === 'dividas' || saved.tab === 'banco' ? 'carteira' : 'gastos',
    walletSeg: saved.walletSeg === 'dividas' || saved.tab === 'dividas' ? 'dividas' : 'banco',
    agendaMonth: N.currentYM(),
    agendaDay: N.todayISO(),
    buySeg: saved.buySeg === 'inst' ? 'inst' : 'subs',
    debtSeg: ['owe', 'owed', 'settled'].includes(saved.debtSeg) ? saved.debtSeg : 'owe',
    expMonth: N.currentYM(),
    expCat: 'all',
    bankMonth: N.currentYM(),
    catOpen: false,
  };
  const calc = { expr: '', prev: '', fresh: false };
  const saveUI = () => {
    try { localStorage.setItem(UI_KEY, JSON.stringify({ tab: ui.tab, debtSeg: ui.debtSeg, buySeg: ui.buySeg, walletSeg: ui.walletSeg })); } catch (e) { /* ignora */ }
  };

  const TITLES = { gastos: 'Início', carteira: 'Carteira', agenda: 'Agenda', compras: 'Compras' };
  const VIEWS = { gastos: viewGastos, carteira: viewCarteira, agenda: viewAgenda, compras: viewCompras };

  /** Carteira = Banco + Dívidas, com uma chave no topo para alternar. */
  function viewCarteira() {
    const w = ui.walletSeg;
    return `<div class="switch" role="tablist" data-on="${w}">
        <span class="switch-thumb" aria-hidden="true"></span>
        <button data-action="wallet" data-seg="banco" role="tab" aria-selected="${w === 'banco'}">Banco</button>
        <button data-action="wallet" data-seg="dividas" role="tab" aria-selected="${w === 'dividas'}">Dívidas</button>
      </div>
      ${w === 'banco' ? viewBanco() : viewDividas()}`;
  }
  const view = $('#view');

  /** animate = true: entrada em cascata (troca de aba/mês). Sem isso, só atualiza. */
  function render(animate) {
    $('#title').textContent = TITLES[ui.tab];
    document.body.dataset.tab = ui.tab;
    $$('.tab').forEach((b) => {
      const on = b.dataset.tab === ui.tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    moveInk();
    const chipsScroll = $('.chips', view)?.scrollLeft || 0;
    view.classList.remove('enter');
    view.innerHTML = VIEWS[ui.tab]();
    if (animate === true) {
      void view.offsetWidth; // reinicia a animação
      [...view.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10)));
      view.classList.add('enter');
    }
    const chips = $('.chips', view);
    if (chips) chips.scrollLeft = chipsScroll;
    animateCounts();
  }

  function go(tab) {
    ui.tab = tab;
    saveUI();
    render(true);
    window.scrollTo(0, 0);
  }

  /* ---------- Movimento: indicador da aba e números contando ---------- */
  function moveInk() {
    const b = $('.tab.active');
    const ink = $('.tab-ink');
    if (b && ink) ink.style.transform = `translateX(${b.offsetLeft + b.offsetWidth / 2 - 14}px)`;
  }
  window.addEventListener('resize', moveInk);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lastCount = new Map();
  const moneyParts = (c, plus) =>
    `${c < 0 ? '−' : plus && c > 0 ? '+' : ''}<small>R$</small>${N.fmtNum(Math.abs(c))}`;

  /** Valor grande que "conta" do valor anterior até o novo. */
  function bigMoney(cents, key, plus = false) {
    const start = reduceMotion.matches ? cents : lastCount.has(key) ? lastCount.get(key) : 0;
    return `<span class="amt" data-count="${cents}" data-key="${key}" data-plus="${plus ? 1 : 0}" aria-label="${fmt(cents)}">${moneyParts(start, plus)}</span>`;
  }

  function animateCounts() {
    $$('.amt[data-count]', view).forEach((el) => {
      const to = Number(el.dataset.count);
      const key = el.dataset.key;
      const plus = el.dataset.plus === '1';
      const from = lastCount.has(key) ? lastCount.get(key) : 0;
      lastCount.set(key, to);
      if (from === to || reduceMotion.matches) { el.innerHTML = moneyParts(to, plus); return; }
      const t0 = performance.now();
      const dur = 900;
      const step = (now) => {
        if (!el.isConnected) return;
        const p = Math.min(1, (now - t0) / dur);
        const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.innerHTML = moneyParts(Math.round(from + (to - from) * e), plus);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- Pedaços reutilizáveis ---------- */
  const sumCents = (list) => list.reduce((a, x) => a + x.amount, 0);

  function groupByDay(items) {
    const m = new Map();
    items.forEach((i) => {
      if (!m.has(i.date)) m.set(i.date, []);
      m.get(i.date).push(i);
    });
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }

  const monthNav = (key, ym) => `
    <div class="month-nav">
      <button class="icon-btn" data-action="month" data-key="${key}" data-delta="-1" aria-label="Mês anterior">${I.left}</button>
      <button class="month-label" data-action="month-now" data-key="${key}" aria-label="${N.monthLabel(ym)}, voltar para o mês atual">${N.monthLabel(ym)}</button>
      <button class="icon-btn" data-action="month" data-key="${key}" data-delta="1" aria-label="Próximo mês">${I.right}</button>
    </div>`;

  const emptyState = (_icon, title, text) =>
    `<div class="empty"><div class="empty-ic">${I.plus}</div><strong>${title}</strong>${text}</div>`;
  const dayHead = (d, right = '') =>
    `<header class="day-head"><span>${N.dayLabel(d)}</span><i class="rule"></i><span class="num">${right}</span></header>`;

  const swipeItem = (kind, id, inner, label) => `
    <div class="swipe" data-kind="${kind}" data-id="${esc(id)}">
      <div class="swipe-bg">${I.trash}<span>Excluir</span></div>
      <div class="swipe-content" role="button" tabindex="0" aria-label="${esc(label)}">${inner}</div>
    </div>`;

  const HINT = '<p class="hint">Toque para editar · arraste para a esquerda ou segure para excluir</p>';
  const initial = (name) => (name.trim()[0] || '?').toUpperCase();

  /* ======================================================
     ABA GASTOS
     ====================================================== */
  function summaryCards() {
    const bal = S.balance();
    const month = S.sumMonth(N.currentYM());
    const { owe, owed } = S.debtTotals();
    const card = (label, v, cls, target) => `
      <button class="sum-card" data-action="go" data-go="${target}">
        <span class="sum-label"><i class="led ${cls}"></i>${label}</span>
        <span class="sum-value ${cls}">${bigMoney(v, 'sum-' + target)}</span>
      </button>`;
    return `<section class="card hud summary" aria-label="Resumo">
      ${card('Saldo no banco', bal, bal < 0 ? 'red' : '', 'carteira:banco')}
      ${card('Gasto no mês', month, 'red', 'gastos')}
      ${card('Eu devo', owe, 'red', 'carteira:dividas:owe')}
      ${card('Me devem', owed, 'green', 'carteira:dividas:owed')}
    </section>`;
  }

  function viewGastos() {
    const ym = ui.expMonth;
    const monthItems = S.data.expenses.filter((e) => e.date.slice(0, 7) === ym);
    const catObj = ui.expCat === 'all' ? null : S.data.categories.find((c) => c.id === ui.expCat);
    if (!catObj) ui.expCat = 'all';
    const items = catObj ? monthItems.filter((e) => e.categoryId === catObj.id) : monthItems;
    const total = sumCents(items);
    const monthTotal = sumCents(monthItems);

    const chip = (id, label, color) =>
      `<button class="chip ${ui.expCat === id ? 'on' : ''}" data-action="filter-cat" data-cat="${esc(id)}">${color ? `<i class="dot" style="--c:${color}"></i>` : ''}${label}</button>`;

    const byCat = new Map();
    monthItems.forEach((e) => byCat.set(e.categoryId, (byCat.get(e.categoryId) || 0) + e.amount));
    const catRows = [...byCat.entries()].sort((a, b) => b[1] - a[1]).map(([id, v]) => {
      const c = S.cat(id);
      const pct = monthTotal ? (v / monthTotal) * 100 : 0;
      return `<button class="cat-row ${id === ui.expCat ? 'on' : ''}" data-action="filter-cat" data-cat="${esc(id)}">
        <span class="cat-mark" style="--c:${c.color}"></span>
        <span class="cat-row-main">
          <span class="cat-row-top"><span>${esc(c.name)}</span><span class="num">${fmt(v)}</span></span>
          <span class="bar"><span style="width:${pct.toFixed(1)}%;background:${c.color};color:${c.color}"></span></span>
        </span>
        <span class="pct">${Math.round(pct)}%</span>
      </button>`;
    }).join('');

    const list = items.length
      ? groupByDay(items).map(([d, arr]) => `
        <section class="day">
          ${dayHead(d, fmt(sumCents(arr)))}
          <div class="card list">${arr.map(expenseItem).join('')}</div>
        </section>`).join('') + HINT
      : emptyState('🧾', catObj ? 'Nada nessa categoria' : 'Nenhum gasto neste mês',
        catObj ? 'Toque em "Todas" para ver tudo.' : 'Toque no <b>+</b> para registrar o primeiro.');

    return `${summaryCards()}
      ${monthNav('expMonth', ym)}
      <div class="chips" aria-label="Filtrar por categoria">
        ${chip('all', 'Todas')}${S.data.categories.map((c) => chip(c.id, esc(c.name), c.color)).join('')}
      </div>
      <section class="card hud total-card">
        <div>
          <span class="kicker">${catObj ? `Total · ${esc(catObj.name)}` : 'Total do mês'}</span>
          <strong class="big red">${bigMoney(total, 'exp-total')}</strong>
        </div>
        <span class="kicker">${String(items.length).padStart(2, '0')} ${items.length === 1 ? 'gasto' : 'gastos'}</span>
      </section>
      ${monthItems.length ? `<details class="card cat-summary" ${ui.catOpen ? 'open' : ''}>
        <summary>Resumo por categoria</summary>${catRows}</details>` : ''}
      ${list}`;
  }

  function expenseItem(e) {
    const c = S.cat(e.categoryId);
    const title = e.desc || c.name;
    return swipeItem('exp', e.id, `
      <span class="cat-mark" style="--c:${c.color}"></span>
      <span class="item-main">
        <span class="item-title">${esc(title)}</span>
        <span class="item-sub">${esc(c.name)}</span>
      </span>
      <span class="item-amount red">${fmt(e.amount)}</span>`, `${title}, ${fmt(e.amount)}`);
  }

  /* ======================================================
     ABA DÍVIDAS
     ====================================================== */
  function viewDividas() {
    const { owe, owed } = S.debtTotals();
    const net = owed - owe;
    const open = (t) => S.data.debts.filter((d) => !d.settled && d.type === t);
    const settled = S.data.debts.filter((d) => d.settled);
    const seg = ui.debtSeg;
    const list = seg === 'settled' ? settled : open(seg);

    const segBtn = (id, label, n, cls) =>
      `<button class="seg ${seg === id ? `on ${cls}` : ''}" data-action="seg" data-seg="${id}" role="tab" aria-selected="${seg === id}">${label}<span class="count">${n}</span></button>`;

    const emptyMsg = {
      owe: emptyState('🙌', 'Você não deve nada', 'Toque no <b>+</b> para registrar uma dívida.'),
      owed: emptyState('🤝', 'Ninguém te deve', 'Toque no <b>+</b> para registrar quem te deve.'),
      settled: emptyState('✅', 'Nenhuma dívida quitada ainda', 'As dívidas quitadas aparecem aqui.'),
    }[seg];

    return `
      <section class="card hud debt-summary">
        <div class="ds-row">
          <div><span class="sum-label"><i class="led green"></i>Me devem</span><strong class="green">${bigMoney(owed, 'd-owed')}</strong></div>
          <div><span class="sum-label"><i class="led red"></i>Eu devo</span><strong class="red">${bigMoney(owe, 'd-owe')}</strong></div>
        </div>
        <div class="ds-net"><span class="kicker">Saldo líquido</span><strong class="${net >= 0 ? 'green' : 'red'}">${bigMoney(net, 'd-net', true)}</strong></div>
        <p class="muted small">${net > 0 ? 'Você tem mais a receber do que a pagar.' : net < 0 ? 'Você deve mais do que tem a receber.' : 'Tudo empatado.'}</p>
      </section>
      <div class="segmented" role="tablist">
        ${segBtn('owe', 'Eu devo', open('owe').length, 'red')}
        ${segBtn('owed', 'Me devem', open('owed').length, 'green')}
        ${segBtn('settled', 'Quitadas', settled.length, '')}
      </div>
      ${list.length ? `<div class="card list">${list.map(debtItem).join('')}</div>${HINT.replace('editar', 'ver detalhes')}` : emptyMsg}`;
  }

  function debtItem(d) {
    const paid = S.paid(d);
    const rem = S.remaining(d);
    const color = d.settled ? 'muted' : d.type === 'owe' ? 'red' : 'green';
    const pct = d.amount ? Math.min(100, (paid / d.amount) * 100) : 0;
    const partial = paid > 0 && !d.settled;
    const sub = d.settled
      ? `${d.type === 'owe' ? 'Eu devia' : 'Me devia'} · quitada em ${N.fmtDate(d.settledAt || d.date)}`
      : `${d.desc ? esc(d.desc) + ' · ' : ''}${N.fmtDate(d.date)}`;
    return swipeItem('debt', d.id, `
      <span class="avatar ${color}">${esc(initial(d.person))}</span>
      <span class="item-main">
        <span class="item-title">${esc(d.person)}</span>
        <span class="item-sub">${sub}</span>
        ${partial ? `<span class="mini-progress"><span style="width:${pct.toFixed(1)}%"></span></span>` : ''}
      </span>
      <span class="item-right">
        <span class="item-amount ${color}">${fmt(d.settled ? d.amount : rem)}</span>
        ${partial ? `<span class="item-sub">de ${fmt(d.amount)}</span>` : ''}
      </span>`, `${d.person}, ${fmt(d.settled ? d.amount : rem)}`);
  }

  /* ======================================================
     ABA BANCO
     ====================================================== */
  const MOV_TYPES = {
    in: { cls: 'green', label: 'Entrada', icon: I.inArrow },
    out: { cls: 'red', label: 'Saída', icon: I.outArrow },
    adjust: { cls: 'accent', label: 'Ajuste de saldo', icon: I.adjust },
  };
  const movSigned = (m) => {
    const v = S.signed(m);
    return `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))}`;
  };

  function viewBanco() {
    const bal = S.balance();
    const has = S.data.movements.length > 0;
    const ym = ui.bankMonth;
    const ms = S.data.movements.filter((m) => m.date.slice(0, 7) === ym);
    const ins = sumCents(ms.filter((m) => m.type === 'in'));
    const outs = sumCents(ms.filter((m) => m.type === 'out'));

    const list = ms.length
      ? groupByDay(ms).map(([d, arr]) => `
        <section class="day">
          ${dayHead(d)}
          <div class="card list">${arr.map(movItem).join('')}</div>
        </section>`).join('') + HINT
      : emptyState('🏦', 'Sem movimentações neste mês', 'Registre entradas e saídas com os botões acima.');

    return `
      <section class="card hud balance-card">
        <div class="top"><span class="kicker">Saldo atual</span><span class="live">Local · offline</span></div>
        <strong class="huge ${bal < 0 ? 'red' : ''}">${bigMoney(bal, 'bank-bal')}</strong>
        ${has ? `<button class="btn ghost small-btn" data-action="adjust">${I.adjust} Ajustar saldo</button>` : ''}
      </section>
      ${has ? '' : `<section class="card notice">
        <p><strong>Comece pelo saldo de hoje.</strong><br><span class="muted">Abra o app do seu banco e informe quanto tem na conta. A partir daí o Axis recalcula a cada movimentação.</span></p>
        <button class="btn primary block" data-action="adjust">Informar saldo atual</button>
      </section>`}
      <div class="btn-row bank-actions">
        <button class="btn big-in" data-action="mov-new" data-type="in">${I.inArrow} Entrada</button>
        <button class="btn big-out" data-action="mov-new" data-type="out">${I.outArrow} Saída</button>
      </div>
      ${monthNav('bankMonth', ym)}
      <section class="card stats">
        <div><span class="sum-label"><i class="led green"></i>Entradas</span><strong class="green">${bigMoney(ins, 'b-in', true)}</strong></div>
        <div><span class="sum-label"><i class="led red"></i>Saídas</span><strong class="red">${bigMoney(-outs, 'b-out')}</strong></div>
      </section>
      ${list}`;
  }

  function movItem(m) {
    const t = MOV_TYPES[m.type];
    const title = m.desc || t.label;
    return swipeItem('mov', m.id, `
      <span class="mov-ic ${t.cls}">${t.icon}</span>
      <span class="item-main">
        <span class="item-title">${esc(title)}</span>
        <span class="item-sub">${t.label}</span>
      </span>
      <span class="item-amount ${t.cls}">${movSigned(m)}</span>`, `${title}, ${movSigned(m)}`);
  }

  /* ======================================================
     ABA CALCULADORA
     ====================================================== */
  const OPS = '+-*/';
  const isOp = (c) => OPS.includes(c);

  function prettyExpr(e) {
    // separa milhar nos números e coloca espaços nos operadores
    const withThousands = e.replace(/\d+(,\d*)?/g, (m) => {
      const [i, d] = m.split(',');
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d !== undefined ? ',' + d : '');
    });
    let out = '';
    for (let i = 0; i < withThousands.length; i++) {
      const c = withThousands[i];
      if (isOp(c)) {
        const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[c];
        const prev = withThousands[i - 1];
        out += (i === 0 || isOp(prev)) ? sym : ` ${sym} `;
      } else out += c;
    }
    return out;
  }

  const calcValue = () => N.evalExpr(calc.expr);

  function viewCalc() {
    const K = (k, label, cls = '', aria = '') =>
      `<button class="key ${cls}" data-action="calc" data-k="${k}" ${aria ? `aria-label="${aria}"` : ''}>${label}</button>`;
    return `<section class="calc">
      <div class="card hud calc-display" id="calc-display" aria-live="polite">
        <span class="kicker">Calc · R$</span>
        <div class="calc-prev" id="calc-prev"></div>
        <div class="calc-expr" id="calc-expr"></div>
        <div class="calc-result" id="calc-result"></div>
      </div>
      <div class="calc-keys">
        ${K('C', 'C', 'fn', 'Limpar')}${K('back', I.back, 'fn', 'Apagar')}${K('/', '÷', 'op', 'Dividir')}${K('*', '×', 'op', 'Multiplicar')}
        ${K('7', '7')}${K('8', '8')}${K('9', '9')}${K('-', '−', 'op', 'Subtrair')}
        ${K('4', '4')}${K('5', '5')}${K('6', '6')}${K('+', '+', 'op', 'Somar')}
        ${K('1', '1')}${K('2', '2')}${K('3', '3')}${K('=', '=', 'eq', 'Igual')}
        ${K('0', '0', 'zero')}${K(',', ',', '', 'Vírgula')}
      </div>
      <button class="btn primary block" id="calc-use" data-action="calc-use">Usar resultado</button>
    </section>`;
  }

  function updateCalcDisplay() {
    const exprEl = $('#calc-expr');
    if (!exprEl) return;
    exprEl.textContent = calc.expr ? prettyExpr(calc.expr) : '0';
    $('#calc-prev').textContent = calc.prev;
    const v = calcValue();
    const res = $('#calc-result');
    res.textContent = v != null && N.hasOperator(calc.expr) && !calc.fresh ? `= ${N.fmtFree(v)}` : '';
    const btn = $('#calc-use');
    const cents = v != null ? N.toCents(v) : null;
    btn.textContent = cents != null && cents !== 0 ? `Usar ${fmt(Math.abs(cents))} em…` : 'Usar resultado';
    btn.disabled = cents == null || cents === 0;
    btn.style.opacity = btn.disabled ? '.5' : '';
  }

  function calcPress(k) {
    let e = calc.expr;
    const seg = () => e.split(/[+\-*/]/).pop();
    if (/^\d$/.test(k)) {
      if (calc.fresh) { e = ''; calc.fresh = false; }
      if (e.length >= 40) return;
      if (seg() === '0') e = e.slice(0, -1);
      e += k;
    } else if (k === ',') {
      if (calc.fresh) { e = ''; calc.fresh = false; }
      if (seg().includes(',')) return;
      e += seg() === '' ? '0,' : ',';
    } else if (isOp(k)) {
      calc.fresh = false;
      if (e === '' || e === '-') {
        if (k === '-') e = '-';
        else return;
      } else if (isOp(e.slice(-1)) || e.endsWith(',')) {
        e = e.slice(0, -1) + k;
      } else {
        if (e.length >= 40) return;
        e += k;
      }
    } else if (k === 'C') {
      e = ''; calc.prev = ''; calc.fresh = false;
    } else if (k === 'back') {
      calc.fresh = false;
      e = e.slice(0, -1);
    } else if (k === '=') {
      const v = N.evalExpr(e);
      if (v == null) {
        const d = $('#calc-display');
        if (d) { d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); }
        if (e) toast(/\/0(?![,\d])/.test(e) ? 'Não dá para dividir por zero' : 'Conta incompleta');
        return;
      }
      if (N.hasOperator(e)) calc.prev = `${prettyExpr(e)} =`;
      e = String(parseFloat(v.toFixed(8))).replace('.', ',');
      if (/e/i.test(e)) e = String(Math.round(v)); // números gigantes
      calc.fresh = true;
    }
    calc.expr = e;
    updateCalcDisplay();
  }

  /* Calculadora abre por cima de qualquer tela (botão no topo) */
  let calcSheet = null;
  function openCalc() {
    calcSheet = openSheet({
      title: 'Calculadora',
      cls: 'calc-sheet',
      body: viewCalc(),
      onMount(b, s) {
        updateCalcDisplay();
        b.addEventListener('click', (ev) => {
          const a = ev.target.closest('[data-action]');
          if (!a) return;
          if (a.dataset.action === 'calc') calcPress(a.dataset.k);
          if (a.dataset.action === 'calc-use') {
            const v = calcValue();
            if (v == null) return;
            const cents = Math.abs(N.toCents(v));
            if (cents === 0) return;
            if (N.hasOperator(calc.expr)) calcPress('=');
            s.close();
            setTimeout(() => openChooser(cents), 60);
          }
        });
        s.onClose = () => { calcSheet = null; };
      },
    });
  }

  document.addEventListener('keydown', (ev) => {
    if (!calcSheet || stack[stack.length - 1] !== calcSheet || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target.matches && ev.target.matches('input, textarea')) return;
    const map = { Enter: '=', '=': '=', Backspace: 'back', Escape: 'C', Delete: 'C', '.': ',', ',': ',', x: '*', X: '*' };
    const k = /^\d$/.test(ev.key) || isOp(ev.key) ? ev.key : map[ev.key];
    if (!k) return;
    ev.preventDefault();
    calcPress(k);
  });

  /* ======================================================
     FOLHAS (bottom sheets) e diálogos
     ====================================================== */
  const sheetRoot = $('#sheets');
  const stack = [];
  let skipPop = 0;

  function openSheet({ title, body, onMount, cls = '' }) {
    const el = document.createElement('div');
    el.className = `sheet-wrap ${cls}`;
    el.innerHTML = `<div class="sheet-backdrop" data-close></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="sheet-grip"></div>
        <header class="sheet-head"><h2>${esc(title)}</h2>
          <button class="icon-btn" data-close aria-label="Fechar">${I.x}</button></header>
        <div class="sheet-body">${body}</div>
      </div>`;
    sheetRoot.appendChild(el);
    document.body.classList.add('no-scroll');
    const s = { el, body: $('.sheet-body', el), onClose: null, close: () => closeSheet(s) };
    el.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) s.close(); });
    if (!stack.length) history.pushState({ noxSheet: true }, '');
    stack.push(s);
    requestAnimationFrame(() => el.classList.add('open'));
    if (onMount) onMount(s.body, s);
    return s;
  }

  function closeSheet(s, viaPop) {
    const i = stack.indexOf(s);
    if (i < 0) return;
    stack.splice(i, 1);
    s.el.classList.remove('open');
    setTimeout(() => s.el.remove(), 260);
    if (!stack.length) document.body.classList.remove('no-scroll');
    if (s.onClose) s.onClose();
    if (!viaPop && !stack.length) { skipPop++; history.back(); }
  }

  // Botão "voltar" do Android fecha a folha aberta em vez de sair do app
  window.addEventListener('popstate', () => {
    if (skipPop > 0) { skipPop--; return; }
    const s = stack[stack.length - 1];
    if (!s) return;
    closeSheet(s, true);
    if (stack.length) history.pushState({ noxSheet: true }, '');
  });

  function confirmDialog({ title, text, ok = 'Excluir', danger = true }) {
    return new Promise((resolve) => {
      let answered = false;
      const s = openSheet({
        title,
        cls: 'dialog',
        body: `<p class="dialog-text">${text}</p>
          <div class="btn-row"><button class="btn ghost" data-close>Cancelar</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${ok}</button></div>`,
        onMount(b, sh) {
          $('[data-ok]', b).addEventListener('click', () => { answered = true; resolve(true); sh.close(); });
          setTimeout(() => $('[data-ok]', b).focus(), 50);
        },
      });
      s.onClose = () => { if (!answered) resolve(false); };
    });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }
  N.onSaveError = () => toast('Não foi possível salvar: o armazenamento do aparelho está cheio');

  /* ======================================================
     CAMPO DE VALOR COM CALCULADORA
     ====================================================== */
  function moneyField(id, cents, opts = {}) {
    const val = cents != null ? N.fmtNum(cents) : '';
    return `<div class="field money-field" data-neg="${opts.neg ? 1 : 0}">
      <label class="field-label" for="${id}">${opts.label || 'Valor'}</label>
      <div class="money-box">
        <span class="money-prefix">R$</span>
        <input class="money-input" id="${id}" inputmode="decimal" autocomplete="off" enterkeyhint="done"
          placeholder="${opts.placeholder || '0,00'}" value="${val}" aria-describedby="${id}-prev">
      </div>
      <div class="money-ops" aria-label="Operações">
        <button type="button" data-ins="+" aria-label="Somar">+</button>
        <button type="button" data-ins="-" aria-label="Subtrair">−</button>
        <button type="button" data-ins="*" aria-label="Multiplicar">×</button>
        <button type="button" data-ins="/" aria-label="Dividir">÷</button>
        <button type="button" data-eval aria-label="Calcular">=</button>
      </div>
      <div class="money-preview" id="${id}-prev" aria-live="polite"></div>
      ${opts.editing ? `
      <div class="money-adjust">
        <button type="button" class="add" data-adj="+">+ adicionar</button>
        <button type="button" class="sub" data-adj="-">− subtrair</button>
      </div>
      <div class="adjust-box" hidden>
        <span class="field-label adjust-label"></span>
        <div class="adj-row">
          <input class="input adjust-input" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00" aria-label="Quantia">
          <button type="button" class="btn primary" data-adj-apply>Aplicar</button>
          <button type="button" class="btn ghost" data-adj-cancel aria-label="Cancelar">${I.x}</button>
        </div>
      </div>` : ''}
    </div>`;
  }

  function insertAtCaret(input, text) {
    const focused = document.activeElement === input;
    const start = focused ? input.selectionStart : input.value.length;
    const end = focused ? input.selectionEnd : input.value.length;
    input.value = input.value.slice(0, start) + text + input.value.slice(end);
    const pos = start + text.length;
    input.focus();
    try { input.setSelectionRange(pos, pos); } catch (e) { /* ignora */ }
  }

  function bindMoney(root) {
    $$('.money-field', root).forEach((f) => {
      const input = $('.money-input', f);
      const prev = $('.money-preview', f);
      const setPrev = (text, cls) => { prev.textContent = text; prev.className = `money-preview ${cls || ''}`; };
      const update = () => {
        const s = input.value.trim();
        if (!s) return setPrev('');
        const v = N.parseMoney(s);
        if (v == null) setPrev('Conta inválida', 'err');
        else if (N.hasOperator(s)) setPrev(`= ${fmt(v)}`, 'ok');
        else setPrev('');
        f.dispatchEvent(new CustomEvent('money', { bubbles: true }));
      };
      const commit = () => {
        const s = input.value.trim();
        if (!s) return;
        const v = N.parseMoney(s);
        if (v != null) {
          const had = N.hasOperator(s);
          input.value = N.fmtNum(v);
          if (had) setPrev(`${s.replace(/\s+/g, ' ')} = ${fmt(v)}`, 'ok'); else setPrev('');
          f.dispatchEvent(new CustomEvent('money', { bubbles: true }));
        }
      };
      input.addEventListener('input', update);
      input.addEventListener('blur', commit);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); input.blur(); } });

      // Botões de operação: não tiram o foco (o teclado continua aberto)
      $$('.money-ops button', f).forEach((b) => b.addEventListener('pointerdown', (e) => e.preventDefault()));
      $$('[data-ins]', f).forEach((b) => b.addEventListener('click', () => {
        if (!input.value.trim() && b.dataset.ins !== '-') return;
        insertAtCaret(input, b.dataset.ins);
        update();
      }));
      $('[data-eval]', f).addEventListener('click', commit);

      // + adicionar / − subtrair sobre o valor atual
      const box = $('.adjust-box', f);
      if (!box) return;
      const adjInput = $('.adjust-input', box);
      let sign = 1;
      $$('[data-adj]', f).forEach((b) => b.addEventListener('click', () => {
        sign = b.dataset.adj === '+' ? 1 : -1;
        box.hidden = false;
        box.classList.toggle('neg', sign < 0);
        $('.adjust-label', box).textContent = sign > 0
          ? `Quanto somar a ${fmt(N.parseMoney(input.value) || 0)}?`
          : `Quanto tirar de ${fmt(N.parseMoney(input.value) || 0)}?`;
        adjInput.value = '';
        adjInput.focus();
      }));
      const apply = () => {
        const cur = N.parseMoney(input.value) || 0;
        const d = N.parseMoney(adjInput.value);
        if (d == null || d === 0) { adjInput.focus(); return; }
        const nv = cur + sign * Math.abs(d);
        input.value = N.fmtNum(nv);
        setPrev(`${fmt(cur)} ${sign > 0 ? '+' : '−'} ${fmt(Math.abs(d))} = ${fmt(nv)}`, 'ok');
        box.hidden = true;
        f.dispatchEvent(new CustomEvent('money', { bubbles: true }));
      };
      $('[data-adj-apply]', box).addEventListener('click', apply);
      $('[data-adj-cancel]', box).addEventListener('click', () => { box.hidden = true; });
      adjInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
    });
  }

  const readMoney = (root, id) => N.parseMoney($('#' + id, root).value);
  const focusLater = (el) => setTimeout(() => el && el.focus(), 320);
  const setErr = (root, msg) => { $('.form-error', root).textContent = msg; };

  /* ======================================================
     FORMULÁRIO DE GASTO
     ====================================================== */
  function openExpenseForm(id, preset = {}) {
    const e = id ? S.expense(id) : null;
    if (id && !e) return;
    let catId = e ? e.categoryId
      : preset.categoryId || (ui.expCat !== 'all' ? ui.expCat : S.data.categories[0].id);

    openSheet({
      title: e ? 'Editar gasto' : 'Novo gasto',
      body: `<form class="form" novalidate>
        ${moneyField('f-amount', e ? e.amount : preset.amount, { editing: !!e })}
        <label class="field"><span class="field-label">Descrição</span>
          <input class="input" id="f-desc" maxlength="80" autocomplete="off" enterkeyhint="done"
            placeholder="Ex.: almoço, Uber, xerox" value="${esc(e ? e.desc : '')}"></label>
        <div class="field"><span class="field-label">Categoria</span><div class="cat-grid" id="f-cats"></div></div>
        <label class="field"><span class="field-label">Data</span>
          <input class="input" type="date" id="f-date" value="${e ? e.date : N.todayISO()}" required></label>
        ${e ? '' : '<label class="check"><input type="checkbox" id="f-bank"><span>Descontar também do saldo do banco</span></label>'}
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${e ? 'Salvar alterações' : 'Adicionar gasto'}</button>
        ${e ? `<button class="btn danger-ghost block" type="button" data-del>${I.trash} Excluir gasto</button>` : ''}
      </form>`,
      onMount(b, s) {
        bindMoney(b);
        const grid = $('#f-cats', b);
        const drawCats = () => {
          grid.innerHTML = S.data.categories.map((c) =>
            `<button type="button" class="chip ${c.id === catId ? 'on' : ''}" data-cat="${esc(c.id)}" aria-pressed="${c.id === catId}"><i class="dot" style="--c:${c.color}"></i>${esc(c.name)}</button>`).join('')
            + '<button type="button" class="chip new" data-newcat>+ Nova</button>';
        };
        drawCats();
        grid.addEventListener('click', (ev) => {
          const c = ev.target.closest('[data-cat]');
          if (c) { catId = c.dataset.cat; drawCats(); return; }
          if (ev.target.closest('[data-newcat]')) {
            openCategoryForm(null, (nc) => { catId = nc.id; drawCats(); });
          }
        });

        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const amount = readMoney(b, 'f-amount');
          const date = $('#f-date', b).value;
          const desc = $('#f-desc', b).value.trim();
          if (amount == null || amount <= 0) return setErr(b, 'Informe um valor maior que zero.');
          if (!date) return setErr(b, 'Escolha a data.');
          if (e) {
            S.updateExpense(e.id, { amount, desc, categoryId: catId, date });
            toast('Gasto atualizado');
          } else {
            S.addExpense({ amount, desc, categoryId: catId, date });
            if ($('#f-bank', b).checked) {
              S.addMovement({ type: 'out', amount, desc: desc || S.cat(catId).name, date });
            }
            ui.expMonth = date.slice(0, 7);
            if (ui.expCat !== 'all' && ui.expCat !== catId) ui.expCat = 'all';
            render();
            toast('Gasto adicionado');
          }
          s.close();
        });

        const del = $('[data-del]', b);
        if (del) del.addEventListener('click', async () => {
          if (await askDelete('exp', e.id)) s.close();
        });
        if (!e && preset.amount == null) focusLater($('#f-amount', b));
      },
    });
  }

  /* ---------- Categoria ---------- */
  function openCategoryForm(id, onSaved) {
    const c = id ? S.data.categories.find((x) => x.id === id) : null;
    let icon = c ? c.icon : EMOJIS[0];
    let color = c ? c.color : COLORS[Math.floor(Math.random() * (COLORS.length - 1))];
    openSheet({
      title: c ? 'Editar categoria' : 'Nova categoria',
      body: `<form class="form" novalidate>
        <label class="field"><span class="field-label">Nome</span>
          <input class="input" id="c-name" maxlength="30" autocomplete="off" placeholder="Ex.: Mercado, Academia" value="${esc(c ? c.name : '')}"></label>
        <div class="field"><span class="field-label">Cor</span><div class="color-grid" id="c-color"></div></div>
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${c ? 'Salvar' : 'Criar categoria'}</button>
        ${c && c.id !== 'outros' ? `<button class="btn danger-ghost block" type="button" data-del>${I.trash} Excluir categoria</button>` : ''}
      </form>`,
      onMount(b, s) {
        const draw = () => {
          $('#c-color', b).innerHTML = COLORS.map((co) =>
            `<button type="button" class="${co === color ? 'on' : ''}" data-co="${co}" style="background:${co}" aria-label="Cor ${co}" aria-pressed="${co === color}"></button>`).join('');
        };
        draw();
        b.addEventListener('click', (ev) => {
          const em = ev.target.closest('[data-em]');
          const co = ev.target.closest('[data-co]');
          if (em) { icon = em.dataset.em; draw(); }
          if (co) { color = co.dataset.co; draw(); }
        });
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const name = $('#c-name', b).value.trim();
          if (!name) return setErr(b, 'Dê um nome para a categoria.');
          const dup = S.data.categories.find((x) => x.name.toLowerCase() === name.toLowerCase() && x.id !== id);
          if (dup) return setErr(b, 'Já existe uma categoria com esse nome.');
          let saved;
          if (c) { S.updateCategory(c.id, { name, icon, color }); saved = c; } else saved = S.addCategory({ name, icon, color });
          s.close();
          toast(c ? 'Categoria atualizada' : 'Categoria criada');
          if (onSaved) onSaved(saved);
        });
        const del = $('[data-del]', b);
        if (del) del.addEventListener('click', async () => {
          const n = S.data.expenses.filter((x) => x.categoryId === c.id).length;
          const ok = await confirmDialog({
            title: 'Excluir categoria?',
            text: n ? `<strong>${n} ${n === 1 ? 'gasto' : 'gastos'}</strong> de ${esc(c.name)} vão para "Outros".` : `A categoria ${esc(c.name)} será removida.`,
          });
          if (ok) { S.deleteCategory(c.id); s.close(); toast('Categoria excluída'); }
        });
        if (!c) focusLater($('#c-name', b));
      },
    });
  }

  /* ======================================================
     DÍVIDAS: formulário, detalhe e pagamento
     ====================================================== */
  function openDebtForm(id, preset = {}) {
    const d = id ? S.debt(id) : null;
    if (id && !d) return;
    let type = d ? d.type : preset.type || 'owe';
    const people = S.people();

    openSheet({
      title: d ? 'Editar dívida' : 'Nova dívida',
      body: `<form class="form" novalidate>
        <div class="segmented two" role="tablist" id="d-type"></div>
        <label class="field"><span class="field-label" id="d-person-label"></span>
          <input class="input" id="d-person" list="d-people" maxlength="50" autocomplete="off" enterkeyhint="next"
            placeholder="Nome" value="${esc(d ? d.person : '')}">
          <datalist id="d-people">${people.map((p) => `<option value="${esc(p)}">`).join('')}</datalist></label>
        ${moneyField('d-amount', d ? d.amount : preset.amount, { editing: !!d, label: d ? 'Valor total da dívida' : 'Valor' })}
        <label class="field"><span class="field-label">Descrição (opcional)</span>
          <input class="input" id="d-desc" maxlength="100" autocomplete="off" enterkeyhint="done"
            placeholder="Ex.: rachar a pizza, empréstimo" value="${esc(d ? d.desc : '')}"></label>
        <label class="field"><span class="field-label">Data</span>
          <input class="input" type="date" id="d-date" value="${d ? d.date : N.todayISO()}"></label>
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${d ? 'Salvar alterações' : 'Adicionar dívida'}</button>
      </form>`,
      onMount(b, s) {
        bindMoney(b);
        const drawType = () => {
          $('#d-type', b).innerHTML = `
            <button type="button" class="seg ${type === 'owe' ? 'on red' : ''}" data-type="owe" aria-selected="${type === 'owe'}">Eu devo</button>
            <button type="button" class="seg ${type === 'owed' ? 'on green' : ''}" data-type="owed" aria-selected="${type === 'owed'}">Me devem</button>`;
          $('#d-person-label', b).textContent = type === 'owe' ? 'Para quem eu devo' : 'Quem me deve';
        };
        drawType();
        $('#d-type', b).addEventListener('click', (ev) => {
          const t = ev.target.closest('[data-type]');
          if (t) { type = t.dataset.type; drawType(); }
        });
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const person = $('#d-person', b).value.trim();
          const amount = readMoney(b, 'd-amount');
          const desc = $('#d-desc', b).value.trim();
          const date = $('#d-date', b).value;
          if (!person) return setErr(b, 'Informe o nome da pessoa.');
          if (amount == null || amount <= 0) return setErr(b, 'Informe um valor maior que zero.');
          if (!date) return setErr(b, 'Escolha a data.');
          if (d) {
            const paid = S.paid(d);
            if (amount < paid) return setErr(b, `O valor não pode ser menor do que o já pago (${fmt(paid)}).`);
            S.updateDebt(d.id, { type, person, amount, desc, date });
            toast('Dívida atualizada');
          } else {
            S.addDebt({ type, person, amount, desc, date });
            ui.debtSeg = type;
            saveUI();
            render();
            toast('Dívida adicionada');
          }
          s.close();
        });
        if (!d) focusLater($('#d-person', b));
      },
    });
  }

  function debtDetailHTML(d) {
    const paid = S.paid(d);
    const rem = S.remaining(d);
    const color = d.settled ? 'muted' : d.type === 'owe' ? 'red' : 'green';
    const pct = d.amount ? Math.min(100, (paid / d.amount) * 100) : 0;
    const pays = [...d.payments].reverse();
    return `
      <div class="dd-head">
        <span class="avatar ${color}">${esc(initial(d.person))}</span>
        <div><h3>${esc(d.person)}</h3>
          <span class="badge">${d.type === 'owe' ? 'Eu devo' : 'Me deve'}${d.settled ? ' · Quitada' : ''}</span></div>
      </div>
      <div class="dd-amount">
        <span class="muted small">${d.settled ? 'Valor quitado' : 'Falta pagar'}</span>
        <strong class="huge ${color}">${fmt(d.settled ? d.amount : rem)}</strong>
        <span class="muted small">Valor original ${fmt(d.amount)} · Pago ${fmt(paid)}</span>
        <div class="progress" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct.toFixed(1)}%"></span></div>
      </div>
      ${d.desc ? `<p class="dd-desc">${esc(d.desc)}</p>` : ''}
      <p class="muted small">Registrada em ${N.fmtDate(d.date)}${d.settled && d.settledAt ? ` · quitada em ${N.fmtDate(d.settledAt)}` : ''}</p>
      <div class="btn-grid">
        ${d.settled
    ? '<button class="btn ghost wide" data-dd="reopen">Reabrir dívida</button>'
    : `<button class="btn primary wide" data-dd="pay">Registrar pagamento</button>
           <button class="btn green-soft wide" data-dd="settle">Marcar como quitada</button>`}
        <button class="btn ghost" data-dd="edit">Editar</button>
        <button class="btn danger-ghost" data-dd="delete">${I.trash} Excluir</button>
      </div>
      <h4 class="section-title">Histórico de pagamentos</h4>
      ${pays.length ? `<div class="pay-list">${pays.map((p) => `
        <div class="pay-row">
          <span class="item-main">
            <span class="item-title">${fmt(p.amount)}</span>
            <span class="item-sub">${N.fmtDate(p.date)}${p.note ? ' · ' + esc(p.note) : ''}</span>
          </span>
          <button class="icon-btn" data-dd="delpay" data-pid="${esc(p.id)}" aria-label="Excluir pagamento de ${fmt(p.amount)}">${I.trash}</button>
        </div>`).join('')}</div>`
    : '<p class="muted small" style="margin:0 4px">Nenhum pagamento registrado ainda.</p>'}`;
  }

  function openDebtDetail(id) {
    if (!S.debt(id)) return;
    openSheet({
      title: 'Detalhes da dívida',
      body: '',
      onMount(b, s) {
        const draw = () => {
          const d = S.debt(id);
          if (!d) { s.close(); return; }
          b.innerHTML = debtDetailHTML(d);
        };
        draw();
        const unsub = S.subscribe(draw);
        s.onClose = unsub;
        b.addEventListener('click', async (ev) => {
          const btn = ev.target.closest('[data-dd]');
          if (!btn) return;
          const d = S.debt(id);
          if (!d) return;
          switch (btn.dataset.dd) {
            case 'pay': openPaymentForm(id); break;
            case 'edit': openDebtForm(id); break;
            case 'settle': {
              const rem = S.remaining(d);
              const ok = await confirmDialog({
                title: 'Marcar como quitada?',
                text: `Os <strong>${fmt(rem)}</strong> restantes serão registrados como pagos hoje e a dívida vai para "Quitadas".`,
                ok: 'Quitar', danger: false,
              });
              if (ok) { S.settleDebt(id); toast('Dívida quitada'); }
              break;
            }
            case 'reopen': {
              const ok = await confirmDialog({
                title: 'Reabrir dívida?',
                text: 'Ela volta para a lista de abertas. O pagamento automático de quitação (se houver) é removido.',
                ok: 'Reabrir', danger: false,
              });
              if (ok) { S.reopenDebt(id); toast('Dívida reaberta'); }
              break;
            }
            case 'delete':
              if (await askDelete('debt', id)) s.close();
              break;
            case 'delpay': {
              const p = d.payments.find((x) => x.id === btn.dataset.pid);
              if (!p) return;
              const ok = await confirmDialog({
                title: 'Excluir pagamento?',
                text: `O pagamento de <strong>${fmt(p.amount)}</strong> em ${N.fmtDate(p.date)} será removido e o valor volta para o restante.`,
              });
              if (ok) { S.deletePayment(id, p.id); toast('Pagamento excluído'); }
              break;
            }
            default:
          }
        });
      },
    });
  }

  function openPaymentForm(debtId) {
    const d = S.debt(debtId);
    if (!d) return;
    const rem = S.remaining(d);
    const bankWord = d.type === 'owe' ? 'saída' : 'entrada';
    openSheet({
      title: d.type === 'owe' ? `Pagar ${d.person}` : `Recebi de ${d.person}`,
      body: `<form class="form" novalidate>
        <p class="muted" style="margin:0">Falta: <strong class="${d.type === 'owe' ? 'red' : 'green'}">${fmt(rem)}</strong></p>
        ${moneyField('p-amount', null, { label: 'Valor do pagamento' })}
        <button type="button" class="btn ghost small-btn" data-fill>Preencher valor total (${fmt(rem)})</button>
        <label class="field"><span class="field-label">Data</span>
          <input class="input" type="date" id="p-date" value="${N.todayISO()}"></label>
        <label class="field"><span class="field-label">Observação (opcional)</span>
          <input class="input" id="p-note" maxlength="80" autocomplete="off" placeholder="Ex.: pix, dinheiro"></label>
        <label class="check"><input type="checkbox" id="p-bank"><span>Lançar como ${bankWord} no banco</span></label>
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">Registrar pagamento</button>
      </form>`,
      onMount(b, s) {
        bindMoney(b);
        $('[data-fill]', b).addEventListener('click', () => { $('#p-amount', b).value = N.fmtNum(rem); });
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const amount = readMoney(b, 'p-amount');
          const date = $('#p-date', b).value;
          const note = $('#p-note', b).value.trim();
          if (amount == null || amount <= 0) return setErr(b, 'Informe um valor maior que zero.');
          if (amount > rem) return setErr(b, `O pagamento é maior do que falta (${fmt(rem)}).`);
          if (!date) return setErr(b, 'Escolha a data.');
          const settled = S.addPayment(debtId, { amount, date, note });
          if ($('#p-bank', b).checked) {
            S.addMovement({
              type: d.type === 'owe' ? 'out' : 'in',
              amount,
              desc: d.type === 'owe' ? `Pagamento para ${d.person}` : `Recebido de ${d.person}`,
              date,
            });
          }
          s.close();
          toast(settled ? 'Pago! Dívida quitada' : `Pagamento registrado. Falta ${fmt(rem - amount)}`);
        });
        focusLater($('#p-amount', b));
      },
    });
  }

  /* ======================================================
     BANCO: movimentação e ajuste
     ====================================================== */
  function openMovementForm(id, preset = {}) {
    const m = id ? S.mov(id) : null;
    if (id && !m) return;
    if (m && m.type === 'adjust') return openAdjustDetail(m);
    let type = m ? m.type : preset.type || 'in';

    openSheet({
      title: m ? 'Editar movimentação' : 'Nova movimentação',
      body: `<form class="form" novalidate>
        <div class="segmented two" role="tablist" id="m-type"></div>
        ${moneyField('m-amount', m ? m.amount : preset.amount, { editing: !!m })}
        <label class="field"><span class="field-label">Descrição</span>
          <input class="input" id="m-desc" maxlength="80" autocomplete="off" enterkeyhint="done" value="${esc(m ? m.desc : '')}">
          <div class="suggest" id="m-suggest"></div></label>
        <label class="field"><span class="field-label">Data</span>
          <input class="input" type="date" id="m-date" value="${m ? m.date : N.todayISO()}"></label>
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${m ? 'Salvar alterações' : 'Adicionar'}</button>
        ${m ? `<button class="btn danger-ghost block" type="button" data-del>${I.trash} Excluir movimentação</button>` : ''}
      </form>`,
      onMount(b, s) {
        bindMoney(b);
        const draw = () => {
          $('#m-type', b).innerHTML = `
            <button type="button" class="seg ${type === 'in' ? 'on green' : ''}" data-type="in" aria-selected="${type === 'in'}">Entrada</button>
            <button type="button" class="seg ${type === 'out' ? 'on red' : ''}" data-type="out" aria-selected="${type === 'out'}">Saída</button>`;
          $('#m-suggest', b).innerHTML = MOV_SUGGEST[type].map((t) => `<button type="button" class="chip" data-sug="${t}">${t}</button>`).join('');
          $('#m-desc', b).placeholder = type === 'in' ? 'Ex.: salário, pix recebido' : 'Ex.: pix enviado, boleto';
          $('button[type=submit]', b).textContent = m ? 'Salvar alterações' : type === 'in' ? 'Adicionar entrada' : 'Adicionar saída';
        };
        draw();
        $('#m-type', b).addEventListener('click', (ev) => {
          const t = ev.target.closest('[data-type]');
          if (t) { type = t.dataset.type; draw(); }
        });
        $('#m-suggest', b).addEventListener('click', (ev) => {
          const t = ev.target.closest('[data-sug]');
          if (t) { ev.preventDefault(); $('#m-desc', b).value = t.dataset.sug; }
        });
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const amount = readMoney(b, 'm-amount');
          const desc = $('#m-desc', b).value.trim();
          const date = $('#m-date', b).value;
          if (amount == null || amount <= 0) return setErr(b, 'Informe um valor maior que zero.');
          if (!date) return setErr(b, 'Escolha a data.');
          if (m) {
            S.updateMovement(m.id, { type, amount, desc, date });
            toast('Movimentação atualizada');
          } else {
            S.addMovement({ type, amount, desc, date });
            ui.bankMonth = date.slice(0, 7);
            render();
            toast(`${type === 'in' ? 'Entrada' : 'Saída'} registrada · saldo ${fmt(S.balance())}`);
          }
          s.close();
        });
        const del = $('[data-del]', b);
        if (del) del.addEventListener('click', async () => {
          if (await askDelete('mov', m.id)) s.close();
        });
        if (!m && preset.amount == null) focusLater($('#m-amount', b));
      },
    });
  }

  function openAdjustForm() {
    const cur = S.balance();
    const first = S.data.movements.length === 0;
    openSheet({
      title: first ? 'Saldo atual da conta' : 'Ajustar saldo',
      body: `<form class="form" novalidate>
        <p class="muted" style="margin:0">${first
    ? 'Informe quanto você tem hoje na conta. Esse é o ponto de partida do Axis.'
    : `Saldo no Axis: <strong style="color:var(--text)">${fmt(cur)}</strong>. Digite o saldo que aparece no app do banco e a diferença fica registrada no histórico como ajuste.`}</p>
        ${moneyField('a-amount', first ? null : cur, { label: first ? 'Saldo atual' : 'Saldo real no banco', neg: true, editing: !first })}
        <p class="muted small" id="a-diff" style="margin:-6px 4px 0"></p>
        <label class="field"><span class="field-label">Motivo (opcional)</span>
          <input class="input" id="a-desc" maxlength="80" autocomplete="off" placeholder="${first ? 'Saldo inicial' : 'Ex.: tarifa, rendimento, esqueci de lançar'}"></label>
        <label class="field"><span class="field-label">Data</span>
          <input class="input" type="date" id="a-date" value="${N.todayISO()}"></label>
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${first ? 'Definir saldo' : 'Ajustar saldo'}</button>
      </form>`,
      onMount(b, s) {
        bindMoney(b);
        const diffEl = $('#a-diff', b);
        const showDiff = () => {
          const v = readMoney(b, 'a-amount');
          if (first || v == null) { diffEl.textContent = ''; return; }
          const diff = v - cur;
          diffEl.innerHTML = diff === 0 ? 'Sem diferença: o saldo já confere.'
            : `Ajuste de <strong class="${diff > 0 ? 'green' : 'red'}">${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}</strong>`;
        };
        b.addEventListener('money', showDiff);
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const v = readMoney(b, 'a-amount');
          const date = $('#a-date', b).value;
          if (v == null) return setErr(b, 'Informe o saldo (pode ser negativo, ex.: -50).');
          if (!date) return setErr(b, 'Escolha a data.');
          const diff = v - cur;
          if (diff === 0 && !first) { s.close(); toast('O saldo já confere'); return; }
          const desc = $('#a-desc', b).value.trim() || (first ? 'Saldo inicial' : 'Ajuste manual');
          S.addMovement({ type: 'adjust', amount: diff, desc, date });
          ui.bankMonth = date.slice(0, 7);
          render();
          s.close();
          toast(`Saldo definido: ${fmt(S.balance())}`);
        });
        focusLater($('#a-amount', b));
      },
    });
  }

  function openAdjustDetail(m) {
    openSheet({
      title: 'Ajuste de saldo',
      body: `<div class="dd-amount">
          <span class="muted small">${esc(m.desc || 'Ajuste manual')}</span>
          <strong class="huge accent">${movSigned(m)}</strong>
          <span class="muted small">Registrado em ${N.fmtDate(m.date)}</span>
        </div>
        <p class="muted small">Ajustes corrigem a diferença entre o Axis e o banco. Para corrigir de novo, use "Ajustar saldo" na aba Banco.</p>
        <button class="btn danger-ghost block" data-del>${I.trash} Excluir ajuste</button>`,
      onMount(b, s) {
        $('[data-del]', b).addEventListener('click', async () => {
          if (await askDelete('mov', m.id)) s.close();
        });
      },
    });
  }

  /* ======================================================
     ESCOLHA RÁPIDA (usar valor da calculadora)
     ====================================================== */
  function openChooser(amount) {
    const opts = [
      ['exp', 'Novo gasto', `<span class="mov-ic red">${I.receipt}</span>`],
      ['owe', 'Dívida: eu devo', '<span class="mov-ic red">↗</span>'],
      ['owed', 'Dívida: me devem', '<span class="mov-ic green">↙</span>'],
      ['in', 'Entrada no banco', `<span class="mov-ic green">${I.inArrow}</span>`],
      ['out', 'Saída do banco', `<span class="mov-ic red">${I.outArrow}</span>`],
      ['sub', 'Assinatura', `<span class="mov-ic">${I.repeat}</span>`],
      ['inst', 'Parcela de compra', `<span class="mov-ic">${I.card}</span>`],
    ];
    openSheet({
      title: 'Usar resultado em…',
      body: `${amount != null ? `<p class="chooser-amount"><strong class="big">${fmt(amount)}</strong></p>` : ''}
        <div class="chooser">${opts.map(([k, l, icon]) => `<button class="btn ghost" data-pick="${k}">${icon} ${l}</button>`).join('')}</div>`,
      onMount(b, s) {
        b.addEventListener('click', (ev) => {
          const p = ev.target.closest('[data-pick]');
          if (!p) return;
          const k = p.dataset.pick;
          s.close();
          setTimeout(() => {
            if (k === 'exp') openExpenseForm(null, { amount });
            else if (k === 'owe' || k === 'owed') openDebtForm(null, { type: k, amount });
            else if (k === 'sub') openSubForm(null, { amount });
            else if (k === 'inst') openInstForm(null, { amount });
            else openMovementForm(null, { type: k, amount });
          }, 60);
        });
      },
    });
  }

  /* ======================================================
     ABA AGENDA (tarefas da faculdade)
     ====================================================== */
  const TASK_TYPES = {
    prova: { label: 'Prova', color: '#EF4444' },
    trabalho: { label: 'Trabalho', color: '#F59E0B' },
    tarefa: { label: 'Tarefa', color: '#FFFFFF' },
    outro: { label: 'Outro', color: '#80838D' },
  };
  const WD_SHORT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const byWhen = (a, b) => a.date.localeCompare(b.date) || (a.time || '99').localeCompare(b.time || '99');

  function viewAgenda() {
    const ym = ui.agendaMonth;
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1).getDay();
    const days = new Date(y, m, 0).getDate();
    const today = N.todayISO();
    const sel = ui.agendaDay;
    const tasks = S.data.tasks;

    const byDate = new Map();
    tasks.forEach((t) => {
      if (t.date.slice(0, 7) !== ym) return;
      if (!byDate.has(t.date)) byDate.set(t.date, []);
      byDate.get(t.date).push(t);
    });

    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span class="cal-cell blank"></span>';
    for (let d = 1; d <= days; d++) {
      const iso = `${ym}-${String(d).padStart(2, '0')}`;
      const list = (byDate.get(iso) || []).sort(byWhen);
      const dots = list.slice(0, 3).map((t) =>
        `<i class="${t.done ? 'off' : ''}" style="--c:${TASK_TYPES[t.type].color}"></i>`).join('');
      cells += `<button class="cal-cell ${iso === today ? 'today' : ''} ${iso === sel ? 'sel' : ''}" data-action="day" data-date="${iso}"
        aria-label="${N.fmtDate(iso)}${list.length ? `, ${list.length} ${list.length === 1 ? 'tarefa' : 'tarefas'}` : ''}" aria-pressed="${iso === sel}">
        <span class="cal-n">${d}</span><span class="cal-dots">${dots}</span></button>`;
    }

    const in7 = N.toISO(new Date(Date.now() + 7 * 86400000));
    const pending = tasks.filter((t) => !t.done);
    const nToday = pending.filter((t) => t.date === today).length;
    const nWeek = pending.filter((t) => t.date > today && t.date <= in7).length;
    const nLate = pending.filter((t) => t.date < today).length;
    const dayTasks = tasks.filter((t) => t.date === sel).sort(byWhen);
    const upcoming = pending.filter((t) => t.date >= today && t.date !== sel).sort(byWhen).slice(0, 8);
    const late = pending.filter((t) => t.date < today).sort(byWhen);

    const stat = (label, n, cls) =>
      `<div><span class="sum-label"><i class="led ${cls}"></i>${label}</span><strong class="num ${n && cls === 'red' ? 'red' : ''}">${String(n).padStart(2, '0')}</strong></div>`;

    return `
      <section class="card hud agenda-stats">
        ${stat('Hoje', nToday, '')}${stat('7 dias', nWeek, 'amber')}${stat('Atrasadas', nLate, 'red')}
      </section>
      ${monthNav('agendaMonth', ym)}
      <section class="card cal">
        <div class="cal-head">${WD_SHORT.map((w) => `<span>${w}</span>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
      </section>
      <h4 class="section-title">${N.dayLabel(sel)}</h4>
      ${dayTasks.length ? `<div class="card list">${dayTasks.map(taskItem).join('')}</div>`
    : `<button class="empty empty-btn" data-action="task-new">Nada marcado neste dia. <b>Adicionar tarefa</b></button>`}
      ${late.length ? `<h4 class="section-title red">Atrasadas</h4><div class="card list">${late.map(taskItem).join('')}</div>` : ''}
      <h4 class="section-title">Próximas entregas</h4>
      ${upcoming.length ? `<div class="card list">${upcoming.map(taskItem).join('')}</div>${HINT}`
    : '<p class="muted small" style="margin:0 2px">Nenhuma entrega pela frente.</p>'}`;
  }

  function taskItem(t) {
    const tt = TASK_TYPES[t.type];
    const diff = N.daysBetween(N.todayISO(), t.date);
    const when = t.done ? 'Feita'
      : diff < 0 ? `${-diff}d atrás` : diff === 0 ? 'Hoje' : diff === 1 ? 'Amanhã' : `Em ${diff} dias`;
    return swipeItem('task', t.id, `
      <button class="tick ${t.done ? 'on' : ''}" data-action="task-toggle" data-id="${esc(t.id)}"
        aria-label="${t.done ? 'Desmarcar' : 'Marcar como feita'}: ${esc(t.title)}" aria-pressed="${t.done}">${I.check}</button>
      <span class="item-main">
        <span class="item-title ${t.done ? 'strike' : ''}">${esc(t.title)}</span>
        <span class="item-sub"><i class="dot" style="--c:${tt.color}"></i> ${tt.label}${t.subject ? ' · ' + esc(t.subject) : ''}${t.time ? ' · ' + t.time : ''}</span>
      </span>
      <span class="item-right">
        <span class="when ${diff < 0 && !t.done ? 'red' : diff <= 1 && !t.done ? 'hot' : ''}">${when}</span>
        <span class="item-sub">${N.fmtDate(t.date).slice(0, 5)}</span>
      </span>`, `${t.title}, ${N.fmtDate(t.date)}`);
  }

  function openTaskForm(id, preset = {}) {
    const t = id ? S.task(id) : null;
    if (id && !t) return;
    let type = t ? t.type : preset.type || 'tarefa';
    const subjects = S.subjects();
    openSheet({
      title: t ? 'Editar tarefa' : 'Nova tarefa',
      body: `<form class="form" novalidate>
        <label class="field"><span class="field-label">O que precisa fazer</span>
          <input class="input" id="t-title" maxlength="100" autocomplete="off" enterkeyhint="next"
            placeholder="Ex.: lista 3 de cálculo" value="${esc(t ? t.title : '')}"></label>
        <div class="field"><span class="field-label">Tipo</span><div class="cat-grid" id="t-type"></div></div>
        <label class="field"><span class="field-label">Matéria (opcional)</span>
          <input class="input" id="t-subject" list="t-subjects" maxlength="50" autocomplete="off"
            placeholder="Ex.: Cálculo I" value="${esc(t ? t.subject : '')}">
          <datalist id="t-subjects">${subjects.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></label>
        <div class="two-col">
          <label class="field"><span class="field-label">Data de entrega</span>
            <input class="input" type="date" id="t-date" value="${t ? t.date : preset.date || N.todayISO()}"></label>
          <label class="field"><span class="field-label">Hora (opcional)</span>
            <input class="input" type="time" id="t-time" value="${t ? t.time : ''}"></label>
        </div>
        <label class="field"><span class="field-label">Anotações (opcional)</span>
          <textarea class="input textarea" id="t-notes" maxlength="400" rows="3" placeholder="Capítulos, sala, o que levar…">${esc(t ? t.notes : '')}</textarea></label>
        ${t ? `<label class="check"><input type="checkbox" id="t-done" ${t.done ? 'checked' : ''}><span>Já fiz</span></label>` : ''}
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${t ? 'Salvar alterações' : 'Adicionar tarefa'}</button>
        ${t ? `<button class="btn danger-ghost block" type="button" data-del>${I.trash} Excluir tarefa</button>` : ''}
      </form>`,
      onMount(b, s) {
        const drawType = () => {
          $('#t-type', b).innerHTML = Object.entries(TASK_TYPES).map(([k, v]) =>
            `<button type="button" class="chip ${k === type ? 'on' : ''}" data-type="${k}" aria-pressed="${k === type}"><i class="dot" style="--c:${v.color}"></i>${v.label}</button>`).join('');
        };
        drawType();
        $('#t-type', b).addEventListener('click', (ev) => {
          const c = ev.target.closest('[data-type]');
          if (c) { type = c.dataset.type; drawType(); }
        });
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const title = $('#t-title', b).value.trim();
          const date = $('#t-date', b).value;
          if (!title) return setErr(b, 'Escreva o que precisa fazer.');
          if (!date) return setErr(b, 'Escolha a data de entrega.');
          const data = {
            title, type, date,
            subject: $('#t-subject', b).value.trim(),
            time: $('#t-time', b).value,
            notes: $('#t-notes', b).value.trim(),
          };
          if (t) {
            S.updateTask(t.id, { ...data, done: $('#t-done', b).checked });
            toast('Tarefa atualizada');
          } else {
            S.addTask(data);
            ui.agendaDay = date;
            ui.agendaMonth = date.slice(0, 7);
            render();
            toast(`Tarefa marcada para ${N.fmtDate(date)}`);
          }
          s.close();
        });
        const del = $('[data-del]', b);
        if (del) del.addEventListener('click', async () => { if (await askDelete('task', t.id)) s.close(); });
        if (!t) focusLater($('#t-title', b));
      },
    });
  }

  /* ======================================================
     ABA COMPRAS FUTURAS (assinaturas e parcelas)
     ====================================================== */
  const SUB_SUGGEST = ['Netflix', 'Spotify', 'YouTube Premium', 'Prime Video', 'iCloud', 'Academia', 'Plano de celular', 'Internet'];
  const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
  const pad2 = (n) => String(n).padStart(2, '0');

  function viewCompras() {
    const ym = N.currentYM();
    const bal = S.balance();
    const pending = S.pendingThisMonth();
    const toPay = pending.reduce((a, x) => a + x.amount, 0);
    const paidNow = S.paidInMonth(ym);
    const after = bal - toPay;
    const months = [0, 1, 2, 3, 4, 5].map((k) => {
      const m = N.shiftYM(ym, k);
      return { m, v: S.committed(m).total };
    });
    const max = Math.max(...months.map((x) => x.v), 1);
    const insts = S.data.installments.map((p) => ({ p, st: S.instStatus(p) }));
    const active = insts.filter((x) => !x.st.done).sort((a, b) => a.st.next.localeCompare(b.st.next));
    const finished = insts.filter((x) => x.st.done);
    const subs = S.data.subs.map((s) => ({ s, st: S.subStatus(s) })).sort((a, b) =>
      (b.s.active - a.s.active) || (a.st.paid - b.st.paid) || a.st.due.localeCompare(b.st.due));
    const seg = ui.buySeg;

    const segBtn = (id, label, n) =>
      `<button class="seg ${seg === id ? 'on' : ''}" data-action="buy-seg" data-seg="${id}" role="tab" aria-selected="${seg === id}">${label}<span class="count">${n}</span></button>`;

    let list;
    if (seg === 'subs') {
      list = subs.length
        ? `<div class="card list">${subs.map(subItem).join('')}</div>
           <p class="hint">Assinaturas somam ${fmt(S.monthlySubsTotal())} por mês · toque em pagar para descontar do banco</p>`
        : emptyState('', 'Nenhuma assinatura', 'Toque no <b>+</b> para cadastrar streaming, academia, celular…');
    } else {
      list = active.length || finished.length
        ? `${active.length ? `<div class="card list">${active.map(instItem).join('')}</div>` : ''}
           ${finished.length ? `<h4 class="section-title">Quitadas</h4><div class="card list">${finished.map(instItem).join('')}</div>` : ''}
           ${HINT}`
        : emptyState('', 'Nenhuma compra parcelada', 'Toque no <b>+</b> para cadastrar uma compra no cartão.');
    }

    return `
      <section class="card hud buy-summary">
        <div class="bs-main">
          <div class="bs-top">
            <span class="kicker">Saldo no banco</span>
            <button class="btn small-btn" data-action="mov-new" data-type="in">+ Adicionar dinheiro</button>
          </div>
          <strong class="big ${bal < 0 ? 'red' : ''}">${bigMoney(bal, 'buy-bal')}</strong>
          <span class="small ${after < 0 ? 'red' : 'muted'}">${toPay
    ? `Depois de pagar o que falta no mês: <b>${fmt(after)}</b>${after < 0 ? ' · saldo insuficiente' : ''}`
    : 'Tudo deste mês já está pago'}</span>
        </div>
        <div class="ds-row">
          <div><span class="sum-label"><i class="led red"></i>Falta pagar no mês</span><strong class="red">${bigMoney(toPay, 'buy-topay')}</strong></div>
          <div><span class="sum-label"><i class="led green"></i>Já pago no mês</span><strong class="green">${bigMoney(paidNow, 'buy-paid')}</strong></div>
        </div>
        ${pending.length ? `<div class="bs-action"><button class="btn primary block" data-action="pay-all">${I.check} Pagar tudo do mês · ${pending.length} ${pending.length === 1 ? 'item' : 'itens'}</button></div>` : ''}
      </section>
      <section class="card proj" aria-label="Gastos fixos dos próximos 6 meses">
        <span class="kicker">Comprometido nos próximos 6 meses</span>
        <div class="proj-bars">${months.map((x, i) => `
          <div class="proj-col ${i === 0 ? 'now' : ''}">
            <span class="proj-val">${x.v ? compact.format(x.v / 100) : '–'}</span>
            <span class="proj-bar"><span style="height:${Math.max(3, (x.v / max) * 100).toFixed(1)}%; animation-delay:${i * 70}ms"></span></span>
            <span class="proj-m">${N.monthShort(x.m)}</span>
          </div>`).join('')}</div>
      </section>
      <div class="segmented two" role="tablist">
        ${segBtn('subs', 'Assinaturas', S.data.subs.length)}${segBtn('inst', 'Parcelas', active.length)}
      </div>
      ${list}`;
  }

  const payBtn = (kind, id, late, label = 'Pagar') =>
    `<button class="pay-btn ${late ? 'late' : ''}" data-action="pay" data-kind="${kind}" data-id="${esc(id)}">${label}</button>`;
  const paidPill = (label) => `<span class="paid-pill">${I.check}${label}</span>`;
  const dueText = (due) => {
    const diff = N.daysBetween(N.todayISO(), due);
    if (diff < 0) return `venceu ${N.fmtDate(due).slice(0, 5)}`;
    if (diff === 0) return 'vence hoje';
    if (diff === 1) return 'vence amanhã';
    return `vence em ${diff} dias`;
  };

  function subItem({ s, st }) {
    const diff = N.daysBetween(N.todayISO(), st.due);
    let when;
    let action;
    let cls = '';
    if (!s.active) { when = 'pausada'; action = ''; } else if (st.paid) {
      when = `pago · próxima ${N.fmtDate(st.after).slice(0, 5)}`;
      action = paidPill('Pago');
    } else {
      when = dueText(st.due);
      cls = st.overdue ? 'red' : diff <= 2 ? 'hot' : '';
      action = payBtn('sub', s.id, st.overdue);
    }
    return swipeItem('sub', s.id, `
      <span class="mov-ic ${s.active ? '' : 'dim'}">${I.repeat}</span>
      <span class="item-main">
        <span class="item-title">${esc(s.name)}</span>
        <span class="item-sub">${fmt(s.amount)} · ${s.cycle === 'monthly' ? `todo dia ${s.day}` : `anual ${pad2(s.day)}/${pad2(s.month)}`}</span>
        <span class="item-sub ${cls}">${when}</span>
      </span>
      <span class="item-right">${action}</span>`, `${s.name}, ${fmt(s.amount)}, ${when}`);
  }

  function instItem({ p, st }) {
    const pct = (st.paid / p.count) * 100;
    const sub2 = st.done ? `quitada · última em ${N.fmtDate(st.last)}`
      : `${dueText(st.next)} · falta ${fmt(st.remaining)}`;
    return swipeItem('inst', p.id, `
      <span class="mov-ic ${st.done ? 'dim' : ''}">${I.card}</span>
      <span class="item-main">
        <span class="item-title">${esc(p.desc)}</span>
        <span class="item-sub">${fmt(p.amount)} · ${st.done ? `${p.count}×` : `parcela ${st.paid + 1}/${p.count}`}</span>
        <span class="item-sub ${st.overdue ? 'red' : ''}">${sub2}</span>
        <span class="mini-progress"><span style="width:${pct.toFixed(1)}%"></span></span>
      </span>
      <span class="item-right">${st.done ? paidPill('Quitada') : payBtn('inst', p.id, st.overdue)}</span>`,
    `${p.desc}, ${sub2}`);
  }

  /* ---------- Pagar uma assinatura ou parcela ---------- */
  function payOptionsHTML(defaultLabel) {
    return `
      <label class="check"><input type="checkbox" id="pay-bank" checked>
        <span>Descontar do saldo do banco<br><span class="small muted" id="pay-bal"></span></span></label>
      <label class="check"><input type="checkbox" id="pay-exp" checked><span>Anotar em Gastos</span></label>
      ${defaultLabel !== false ? '<div class="field" id="pay-cat-wrap"><span class="field-label">Categoria do gasto</span><div class="cat-grid" id="pay-cats"></div></div>' : ''}`;
  }

  function bindBalance(b, getAmount) {
    const el = $('#pay-bal', b);
    const upd = () => {
      const bal = S.balance();
      const a = getAmount() || 0;
      const after = bal - a;
      el.innerHTML = `${fmt(bal)} → <b class="${after < 0 ? 'red' : ''}">${fmt(after)}</b>${after < 0 ? ' · saldo insuficiente' : ''}`;
      el.parentElement.parentElement.classList.toggle('off', !$('#pay-bank', b).checked);
    };
    b.addEventListener('money', upd);
    b.addEventListener('input', upd);
    $('#pay-bank', b).addEventListener('change', upd);
    upd();
  }

  function openPaySheet(kind, id) {
    const isSub = kind === 'sub';
    const obj = isSub ? S.sub(id) : S.inst(id);
    if (!obj) return;
    const st = isSub ? S.subStatus(obj) : S.instStatus(obj);
    if (!isSub && st.done) return;
    const due = isSub ? st.due : st.next;
    const defaultId = isSub ? 'assinaturas' : 'compras';
    const virtual = S.data.categories.find((c) => c.id === defaultId) ? null
      : { id: defaultId, name: isSub ? 'Assinaturas' : 'Compras', color: isSub ? '#06B6D4' : '#14B8A6' };
    let catId = defaultId;

    openSheet({
      title: isSub ? `Pagar ${obj.name}` : `Pagar parcela ${st.paid + 1}/${obj.count}`,
      body: `<form class="form" novalidate>
        <div class="pay-head">
          <span class="mov-ic">${isSub ? I.repeat : I.card}</span>
          <span class="item-main"><span class="item-title">${esc(isSub ? obj.name : obj.desc)}</span>
          <span class="item-sub ${(isSub ? st.overdue : st.overdue) ? 'red' : ''}">${dueText(due)} · ${N.fmtDate(due)}</span></span>
        </div>
        ${moneyField('pay-amount', obj.amount, { label: 'Valor pago' })}
        <label class="field"><span class="field-label">Data do pagamento</span>
          <input class="input" type="date" id="pay-date" value="${N.todayISO()}"></label>
        ${payOptionsHTML()}
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${I.check} Confirmar pagamento</button>
      </form>`,
      onMount(b, s) {
        bindMoney(b);
        bindBalance(b, () => readMoney(b, 'pay-amount'));
        const drawCats = () => {
          const cats = virtual ? [virtual, ...S.data.categories] : S.data.categories;
          $('#pay-cats', b).innerHTML = cats.map((c) =>
            `<button type="button" class="chip ${c.id === catId ? 'on' : ''}" data-cat="${esc(c.id)}"><i class="dot" style="--c:${c.color}"></i>${esc(c.name)}</button>`).join('');
        };
        drawCats();
        $('#pay-cats', b).addEventListener('click', (ev) => {
          const c = ev.target.closest('[data-cat]');
          if (c) { catId = c.dataset.cat; drawCats(); }
        });
        $('#pay-exp', b).addEventListener('change', () => { $('#pay-cat-wrap', b).hidden = !$('#pay-exp', b).checked; });
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const amount = readMoney(b, 'pay-amount');
          const date = $('#pay-date', b).value;
          if (amount == null || amount <= 0) return setErr(b, 'Informe um valor maior que zero.');
          if (!date) return setErr(b, 'Escolha a data do pagamento.');
          const opts = {
            amount, date,
            bank: $('#pay-bank', b).checked,
            expense: $('#pay-exp', b).checked,
            categoryId: catId === defaultId ? undefined : catId,
          };
          if (isSub) S.paySub(id, { ...opts, due }); else S.payInst(id, opts);
          s.close();
          const name = isSub ? obj.name : `Parcela de ${obj.desc}`;
          toast(opts.bank ? `${name} paga · saldo ${fmt(S.balance())}` : `${name} marcada como paga`);
        });
      },
    });
  }

  function openPayAll() {
    const items = S.pendingThisMonth();
    if (!items.length) return;
    const total = items.reduce((a, x) => a + x.amount, 0);
    openSheet({
      title: 'Pagar tudo do mês',
      body: `<form class="form" novalidate>
        <div class="pay-list">${items.map((x) => `
          <div class="pay-row">
            <span class="item-main"><span class="item-title">${esc(x.label)}</span>
            <span class="item-sub ${x.overdue ? 'red' : ''}">${dueText(x.due)} · ${N.fmtDate(x.due)}</span></span>
            <span class="item-amount">${fmt(x.amount)}</span>
          </div>`).join('')}
          <div class="pay-row total"><span class="item-main"><span class="kicker">Total</span></span><span class="item-amount">${fmt(total)}</span></div>
        </div>
        ${payOptionsHTML(false)}
        <p class="muted small" style="margin:0 2px">Assinaturas vão para a categoria "Assinaturas" e parcelas para "Compras". Data do pagamento: hoje.</p>
        <button class="btn primary block" type="submit">${I.check} Pagar ${fmt(total)}</button>
      </form>`,
      onMount(b, s) {
        bindBalance(b, () => total);
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const bank = $('#pay-bank', b).checked;
          S.payMany(items, { date: N.todayISO(), bank, expense: $('#pay-exp', b).checked });
          s.close();
          toast(`${items.length} ${items.length === 1 ? 'pagamento' : 'pagamentos'} registrados${bank ? ` · saldo ${fmt(S.balance())}` : ''}`);
        });
      },
    });
  }

  /** Histórico de pagamentos dentro do formulário, com desfazer. */
  function payHistoryHTML(records) {
    if (!records.length) return '';
    const rows = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.due.localeCompare(a.due)).map((r) => `
      <div class="pay-row">
        <span class="item-main"><span class="item-title">${fmt(r.amount)} · ${N.fmtDate(r.date)}</span>
        <span class="item-sub">ref. ${N.fmtDate(r.due)}${r.movId ? ' · saiu do banco' : ''}${r.expenseId ? ' · em gastos' : ''}</span></span>
        <button type="button" class="icon-btn" data-undo="${esc(r.id)}" aria-label="Desfazer pagamento de ${fmt(r.amount)}">${I.back}</button>
      </div>`).join('');
    return `<div class="field"><span class="field-label">Pagamentos feitos pelo app</span><div class="pay-list">${rows}</div></div>`;
  }

  function bindUndo(b, sheet, undoFn) {
    b.addEventListener('click', async (ev) => {
      const u = ev.target.closest('[data-undo]');
      if (!u) return;
      const ok = await confirmDialog({
        title: 'Desfazer pagamento?',
        text: 'O valor volta para o saldo do banco e o gasto anotado é removido.',
        ok: 'Desfazer',
      });
      if (ok) { undoFn(u.dataset.undo); sheet.close(); toast('Pagamento desfeito'); }
    });
  }

  function openSubForm(id, preset = {}) {
    const s = id ? S.sub(id) : null;
    if (id && !s) return;
    let cycle = s ? s.cycle : 'monthly';
    openSheet({
      title: s ? 'Editar assinatura' : 'Nova assinatura',
      body: `<form class="form" novalidate>
        <label class="field"><span class="field-label">Nome</span>
          <input class="input" id="s-name" maxlength="50" autocomplete="off" placeholder="Ex.: Spotify" value="${esc(s ? s.name : '')}">
          <div class="suggest">${SUB_SUGGEST.map((n) => `<button type="button" class="chip" data-sug="${n}">${n}</button>`).join('')}</div></label>
        ${moneyField('s-amount', s ? s.amount : preset.amount, { editing: !!s, label: 'Valor da cobrança' })}
        <div class="segmented two" id="s-cycle"></div>
        <label class="field"><span class="field-label">Próxima cobrança</span>
          <input class="input" type="date" id="s-date" value="${s ? S.nextCharge(s) : N.todayISO()}">
          <span class="muted small" id="s-help"></span></label>
        ${s ? `<label class="check"><input type="checkbox" id="s-active" ${s.active ? 'checked' : ''}><span>Assinatura ativa (desmarque para pausar)</span></label>` : ''}
        ${s ? payHistoryHTML(s.paid) : ''}
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${s ? 'Salvar alterações' : 'Adicionar assinatura'}</button>
        ${s ? `<button class="btn danger-ghost block" type="button" data-del>${I.trash} Excluir assinatura</button>` : ''}
      </form>`,
      onMount(b, sh) {
        bindMoney(b);
        const help = () => {
          const d = $('#s-date', b).value;
          if (!d) { $('#s-help', b).textContent = ''; return; }
          $('#s-help', b).textContent = cycle === 'monthly'
            ? `Cobra todo dia ${Number(d.slice(8))}.`
            : `Cobra uma vez por ano, em ${Number(d.slice(8))} de ${N.monthName(Number(d.slice(5, 7)))}.`;
        };
        const draw = () => {
          $('#s-cycle', b).innerHTML = `
            <button type="button" class="seg ${cycle === 'monthly' ? 'on' : ''}" data-cycle="monthly">Mensal</button>
            <button type="button" class="seg ${cycle === 'yearly' ? 'on' : ''}" data-cycle="yearly">Anual</button>`;
          help();
        };
        draw();
        $('#s-cycle', b).addEventListener('click', (ev) => {
          const c = ev.target.closest('[data-cycle]');
          if (c) { cycle = c.dataset.cycle; draw(); }
        });
        $('#s-date', b).addEventListener('input', help);
        $('.suggest', b).addEventListener('click', (ev) => {
          const c = ev.target.closest('[data-sug]');
          if (c) { $('#s-name', b).value = c.dataset.sug; $('#s-amount', b).focus(); }
        });
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const name = $('#s-name', b).value.trim();
          const amount = readMoney(b, 's-amount');
          const date = $('#s-date', b).value;
          if (!name) return setErr(b, 'Dê um nome para a assinatura.');
          if (amount == null || amount <= 0) return setErr(b, 'Informe um valor maior que zero.');
          if (!date) return setErr(b, 'Escolha a data da próxima cobrança.');
          const data = { name, amount, cycle, day: Number(date.slice(8)), month: Number(date.slice(5, 7)) };
          if (s) {
            S.updateSub(s.id, { ...data, active: $('#s-active', b).checked });
            toast('Assinatura atualizada');
          } else {
            S.addSub(data);
            ui.buySeg = 'subs';
            saveUI();
            render();
            toast('Assinatura adicionada');
          }
          sh.close();
        });
        const del = $('[data-del]', b);
        if (del) del.addEventListener('click', async () => { if (await askDelete('sub', s.id)) sh.close(); });
        if (s) bindUndo(b, sh, (rid) => S.undoSubPayment(s.id, rid));
        if (!s) focusLater($('#s-name', b));
      },
    });
  }

  function openInstForm(id, preset = {}) {
    const p = id ? S.inst(id) : null;
    if (id && !p) return;
    openSheet({
      title: p ? 'Editar compra parcelada' : 'Nova compra parcelada',
      body: `<form class="form" novalidate>
        <label class="field"><span class="field-label">O que você comprou</span>
          <input class="input" id="i-desc" maxlength="60" autocomplete="off" placeholder="Ex.: notebook, tênis" value="${esc(p ? p.desc : '')}"></label>
        ${moneyField('i-amount', p ? p.amount : preset.amount, { editing: !!p, label: 'Valor de cada parcela' })}
        <p class="muted small" style="margin:-8px 2px 0">Sabe só o total? Digite a conta, ex.: <b>1200/10</b></p>
        <div class="two-col">
          <label class="field"><span class="field-label">Nº de parcelas</span>
            <input class="input" type="number" id="i-count" min="1" max="120" inputmode="numeric" placeholder="10" value="${p ? p.count : ''}"></label>
          <label class="field"><span class="field-label">1ª parcela em</span>
            <input class="input" type="date" id="i-first" value="${p ? p.firstDate : N.todayISO()}"></label>
        </div>
        <p class="muted small" style="margin:-8px 2px 0">Já começou a pagar? Use a data da 1ª parcela: o app calcula quantas faltam.</p>
        <div class="inst-sum" id="i-sum" aria-live="polite"></div>
        ${p ? payHistoryHTML(p.payments) : ''}
        <p class="form-error" role="alert"></p>
        <button class="btn primary block" type="submit">${p ? 'Salvar alterações' : 'Adicionar compra'}</button>
        ${p ? `<button class="btn danger-ghost block" type="button" data-del>${I.trash} Excluir compra</button>` : ''}
      </form>`,
      onMount(b, sh) {
        bindMoney(b);
        const read = () => ({
          amount: readMoney(b, 'i-amount'),
          count: parseInt($('#i-count', b).value, 10),
          firstDate: $('#i-first', b).value,
        });
        const sum = () => {
          const r = read();
          const el = $('#i-sum', b);
          if (!(r.amount > 0) || !(r.count >= 1) || !r.firstDate) { el.innerHTML = ''; return; }
          const st = S.instStatus({ ...r });
          el.innerHTML = `<strong>${r.count}× ${fmt(r.amount)}</strong> = ${fmt(r.amount * r.count)}<br>
            <span class="muted">Última parcela em ${N.fmtDate(st.last)}${st.paid ? ` · ${st.paid} já ${st.paid === 1 ? 'paga' : 'pagas'}, faltam ${st.left}` : ''}</span>`;
        };
        b.addEventListener('money', sum);
        $('#i-count', b).addEventListener('input', sum);
        $('#i-first', b).addEventListener('input', sum);
        $('#i-amount', b).addEventListener('input', sum);
        sum();
        $('form', b).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const desc = $('#i-desc', b).value.trim();
          const r = read();
          if (!desc) return setErr(b, 'Diga o que você comprou.');
          if (r.amount == null || r.amount <= 0) return setErr(b, 'Informe o valor de cada parcela.');
          if (!(r.count >= 1 && r.count <= 120)) return setErr(b, 'Número de parcelas entre 1 e 120.');
          if (!r.firstDate) return setErr(b, 'Escolha a data da 1ª parcela.');
          if (p) {
            S.updateInst(p.id, { desc, ...r });
            toast('Compra atualizada');
          } else {
            S.addInst({ desc, ...r });
            ui.buySeg = 'inst';
            saveUI();
            render();
            toast(`${r.count}× ${fmt(r.amount)} adicionada`);
          }
          sh.close();
        });
        const del = $('[data-del]', b);
        if (del) del.addEventListener('click', async () => { if (await askDelete('inst', p.id)) sh.close(); });
        if (p) bindUndo(b, sh, (rid) => S.undoInstPayment(p.id, rid));
        if (!p) focusLater($('#i-desc', b));
      },
    });
  }

  /* ======================================================
     EXCLUSÃO (com confirmação)
     ====================================================== */
  async function askDelete(kind, id) {
    if (kind === 'exp') {
      const e = S.expense(id);
      if (!e) return false;
      const ok = await confirmDialog({
        title: 'Excluir gasto?',
        text: `<strong>${esc(e.desc || S.cat(e.categoryId).name)}</strong> · ${fmt(e.amount)} em ${N.fmtDate(e.date)}. Não dá para desfazer.`,
      });
      if (ok) { S.deleteExpense(id); toast('Gasto excluído'); }
      return ok;
    }
    if (kind === 'debt') {
      const d = S.debt(id);
      if (!d) return false;
      const n = d.payments.length;
      const ok = await confirmDialog({
        title: 'Excluir dívida?',
        text: `<strong>${esc(d.person)}</strong> · ${fmt(d.amount)}${n ? ` e ${n} ${n === 1 ? 'pagamento' : 'pagamentos'} do histórico` : ''}. Não dá para desfazer.`,
      });
      if (ok) { S.deleteDebt(id); toast('Dívida excluída'); }
      return ok;
    }
    if (kind === 'mov') {
      const m = S.mov(id);
      if (!m) return false;
      const ok = await confirmDialog({
        title: 'Excluir movimentação?',
        text: `<strong>${esc(m.desc || MOV_TYPES[m.type].label)}</strong> · ${movSigned(m)} em ${N.fmtDate(m.date)}. O saldo será recalculado.`,
      });
      if (ok) { S.deleteMovement(id); toast('Movimentação excluída'); }
      return ok;
    }
    if (kind === 'task') {
      const t = S.task(id);
      if (!t) return false;
      const ok = await confirmDialog({ title: 'Excluir tarefa?', text: `<strong>${esc(t.title)}</strong> · ${N.fmtDate(t.date)}.` });
      if (ok) { S.deleteTask(id); toast('Tarefa excluída'); }
      return ok;
    }
    if (kind === 'sub') {
      const s = S.sub(id);
      if (!s) return false;
      const ok = await confirmDialog({ title: 'Excluir assinatura?', text: `<strong>${esc(s.name)}</strong> · ${fmt(s.amount)} ${s.cycle === 'monthly' ? 'por mês' : 'por ano'}.` });
      if (ok) { S.deleteSub(id); toast('Assinatura excluída'); }
      return ok;
    }
    if (kind === 'inst') {
      const p = S.inst(id);
      if (!p) return false;
      const ok = await confirmDialog({ title: 'Excluir compra parcelada?', text: `<strong>${esc(p.desc)}</strong> · ${p.count}× ${fmt(p.amount)}.` });
      if (ok) { S.deleteInst(id); toast('Compra excluída'); }
      return ok;
    }
    return false;
  }

  function openItem(kind, id) {
    if (kind === 'exp') openExpenseForm(id);
    else if (kind === 'debt') openDebtDetail(id);
    else if (kind === 'mov') openMovementForm(id);
    else if (kind === 'task') openTaskForm(id);
    else if (kind === 'sub') openSubForm(id);
    else if (kind === 'inst') openInstForm(id);
  }

  /* ---------- Gestos: tocar, arrastar para o lado, segurar ---------- */
  function bindSwipe(root) {
    root.addEventListener('pointerdown', (e) => {
      const item = e.target.closest('.swipe');
      if (!item || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const inner = e.target.closest('[data-action]');
      if (inner && item.contains(inner)) return; // botões dentro do item (ex.: marcar tarefa)
      const content = $('.swipe-content', item);
      const { kind, id } = item.dataset;
      const sx = e.clientX;
      const sy = e.clientY;
      const pid = e.pointerId;
      let dx = 0;
      let mode = null; // null | 'swipe' | 'scroll' | 'long'

      const lp = setTimeout(() => {
        if (mode !== null) return;
        mode = 'long';
        if (navigator.vibrate) navigator.vibrate(15);
        item.classList.add('pressed');
        askDelete(kind, id).finally(() => item.classList.remove('pressed'));
      }, 550);

      const move = (ev) => {
        if (ev.pointerId !== pid) return;
        const mx = ev.clientX - sx;
        const my = ev.clientY - sy;
        if (mode === null) {
          if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2) {
            mode = 'swipe';
            clearTimeout(lp);
            content.style.transition = 'none';
          } else if (Math.abs(my) > 10 || Math.abs(mx) > 10) {
            mode = 'scroll';
            clearTimeout(lp);
          }
        }
        if (mode === 'swipe') {
          dx = Math.min(0, mx);
          if (dx < -150) dx = -150 + (dx + 150) * 0.3;
          content.style.transform = `translateX(${dx}px)`;
          item.classList.toggle('armed', dx < -90);
        }
      };

      const end = (ev) => {
        if (ev.pointerId !== pid) return;
        clearTimeout(lp);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        if (mode === 'swipe') {
          content.style.transition = '';
          if (dx < -90 && ev.type === 'pointerup') {
            content.style.transform = 'translateX(-110px)';
            askDelete(kind, id).then((ok) => {
              if (!ok) { content.style.transform = ''; item.classList.remove('armed'); }
            });
          } else {
            content.style.transform = '';
            item.classList.remove('armed');
          }
        } else if (mode === null && ev.type === 'pointerup') {
          openItem(kind, id);
        }
      };

      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    });

    root.addEventListener('contextmenu', (e) => { if (e.target.closest('.swipe')) e.preventDefault(); });
    root.addEventListener('keydown', (e) => {
      const item = e.target.closest && e.target.closest('.swipe');
      if (!item || !e.target.classList.contains('swipe-content')) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openItem(item.dataset.kind, item.dataset.id); }
      if (e.key === 'Delete') { e.preventDefault(); askDelete(item.dataset.kind, item.dataset.id); }
    });
  }

  /* ======================================================
     CONFIGURAÇÕES E BACKUP
     ====================================================== */
  const canShareFiles = (() => {
    try {
      return !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] }));
    } catch (e) { return false; }
  })();

  const backupName = () => `axis-backup-${N.todayISO()}.json`;
  const backupBlob = () => new Blob([JSON.stringify(S.exportData(), null, 2)], { type: 'application/json' });

  function downloadBackup() {
    const url = URL.createObjectURL(backupBlob());
    const a = document.createElement('a');
    a.href = url;
    a.download = backupName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    S.markExported();
    toast('Backup salvo em Downloads');
  }

  async function shareBackup() {
    const file = new File([backupBlob()], backupName(), { type: 'application/json' });
    try {
      await navigator.share({ files: [file], title: 'Backup do Axis' });
      S.markExported();
      toast('Backup compartilhado');
    } catch (e) {
      if (e && e.name !== 'AbortError') toast('Não foi possível compartilhar. Use "Exportar".');
    }
  }

  async function importBackup(file) {
    let obj;
    try {
      obj = JSON.parse(await file.text());
    } catch (e) {
      toast('Esse arquivo não é um JSON válido');
      return;
    }
    let info;
    try {
      info = S.previewImport(obj);
    } catch (e) {
      toast('Esse arquivo não parece um backup do Axis');
      return;
    }
    const c = info.counts;
    const ok = await confirmDialog({
      title: 'Importar backup?',
      text: `O arquivo tem <strong>${c.expenses} gastos, ${c.debts} dívidas, ${c.movements} movimentações, ${c.tasks} tarefas, ${c.subs} assinaturas e ${c.installments} parcelados</strong>${info.exportedAt ? `, exportado em ${N.fmtDate(info.exportedAt)}` : ''}.<br><br>Os dados atuais deste aparelho serão <strong>substituídos</strong>.`,
      ok: 'Importar', danger: false,
    });
    if (!ok) return;
    S.importData(obj);
    toast('Backup importado');
  }

  function openSettings() {
    openSheet({
      title: 'Configurações',
      body: '',
      onMount(b, s) {
        const draw = () => {
          const d = S.data;
          const last = d.meta.lastExport;
          b.innerHTML = `
            <section class="set-group">
              <h3>Backup</h3>
              <p class="muted small">${last ? `Último backup: ${N.fmtDate(last)}` : 'Você ainda não fez nenhum backup.'} Guarde o arquivo no Drive, e-mail ou WhatsApp para não perder nada ao trocar de celular.</p>
              <button class="btn primary block" data-set="export">${I.download} Exportar dados (JSON)</button>
              ${canShareFiles ? `<button class="btn ghost block" data-set="share">${I.share} Compartilhar backup…</button>` : ''}
              <button class="btn ghost block" data-set="import">${I.upload} Importar backup</button>
              <input type="file" id="imp-file" accept=".json,application/json" hidden>
            </section>
            <section class="set-group">
              <h3>Categorias de gasto</h3>
              <div class="set-list">${d.categories.map((c) => `
                <button class="set-row" data-cat="${esc(c.id)}">
                  <span class="cat-mark" style="--c:${c.color}"></span>
                  <span class="item-main"><span class="item-title">${esc(c.name)}</span>
                  <span class="item-sub">${((n) => `${n} ${n === 1 ? 'gasto' : 'gastos'}`)(d.expenses.filter((e) => e.categoryId === c.id).length)}</span></span>
                  ${I.right}
                </button>`).join('')}</div>
              <button class="btn ghost block" data-set="newcat">+ Nova categoria</button>
            </section>
            <section class="set-group">
              <h3>Armazenamento</h3>
              <p class="muted small">${d.expenses.length} gastos · ${d.debts.length} dívidas · ${d.movements.length} movimentações · ${d.tasks.length} tarefas · ${d.subs.length} assinaturas · ${d.installments.length} parcelados, salvos só neste aparelho.</p>
              <p class="muted small" id="persist-info"></p>
            </section>
            <section class="set-group">
              <h3>Zona de perigo</h3>
              <button class="btn danger-ghost block" data-set="wipe">${I.trash} Apagar todos os dados</button>
            </section>
            <p class="muted small center">Axis 1.1 · funciona offline · sem login, sem servidor</p>`;
          if (navigator.storage && navigator.storage.persisted) {
            navigator.storage.persisted().then((p) => {
              const el = $('#persist-info', b);
              if (el) el.textContent = p
                ? 'Armazenamento persistente ativo: o navegador não apaga os dados sozinho.'
                : 'O navegador pode limpar os dados se o aparelho ficar sem espaço. Instale o app na tela inicial e faça backups de vez em quando.';
            });
          }
        };
        draw();
        s.onClose = S.subscribe(draw);

        b.addEventListener('click', async (ev) => {
          const cat = ev.target.closest('[data-cat]');
          if (cat) { openCategoryForm(cat.dataset.cat); return; }
          const btn = ev.target.closest('[data-set]');
          if (!btn) return;
          switch (btn.dataset.set) {
            case 'export': downloadBackup(); break;
            case 'share': shareBackup(); break;
            case 'import': $('#imp-file', b).click(); break;
            case 'newcat': openCategoryForm(null); break;
            case 'wipe': {
              const ok = await confirmDialog({
                title: 'Apagar tudo?',
                text: 'Todos os gastos, dívidas, movimentações e categorias deste aparelho serão apagados. <strong>Faça um backup antes</strong>, isso não dá para desfazer.',
                ok: 'Apagar tudo',
              });
              if (ok) { S.wipe(); toast('Dados apagados'); }
              break;
            }
            default:
          }
        });
        b.addEventListener('change', (ev) => {
          if (ev.target.id === 'imp-file' && ev.target.files[0]) {
            importBackup(ev.target.files[0]);
            ev.target.value = '';
          }
        });
      },
    });
  }

  /* ======================================================
     EVENTOS GERAIS
     ====================================================== */
  view.addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const key = a.dataset.key;
    switch (a.dataset.action) {
      case 'go': {
        const [tab, wallet, seg] = a.dataset.go.split(':');
        if (wallet) ui.walletSeg = wallet;
        if (seg) ui.debtSeg = seg;
        if (tab === 'gastos') {
          ui.expMonth = N.currentYM();
          ui.expCat = 'all';
          render();
          const t = $('.total-card', view);
          if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else go(tab);
        break;
      }
      case 'month':
      case 'month-now': {
        ui[key] = a.dataset.action === 'month' ? N.shiftYM(ui[key], Number(a.dataset.delta)) : N.currentYM();
        if (key === 'agendaMonth') ui.agendaDay = ui[key] === N.currentYM() ? N.todayISO() : `${ui[key]}-01`;
        render(true);
        break;
      }
      case 'day': ui.agendaDay = a.dataset.date; render(); break;
      case 'task-new': openTaskForm(null, { date: ui.agendaDay }); break;
      case 'task-toggle': {
        const t = S.task(a.dataset.id);
        if (!t) return;
        if (navigator.vibrate) navigator.vibrate(10);
        S.updateTask(t.id, { done: !t.done });
        toast(t.done ? 'Tarefa concluída' : 'Tarefa reaberta');
        break;
      }
      case 'buy-seg': ui.buySeg = a.dataset.seg; saveUI(); render(true); break;
      case 'pay': openPaySheet(a.dataset.kind, a.dataset.id); break;
      case 'pay-all': openPayAll(); break;
      case 'filter-cat': {
        const c = a.dataset.cat;
        ui.expCat = c !== 'all' && ui.expCat === c ? 'all' : c;
        render();
        break;
      }
      case 'seg': ui.debtSeg = a.dataset.seg; saveUI(); render(true); break;
      case 'mov-new': openMovementForm(null, { type: a.dataset.type }); break;
      case 'adjust': openAdjustForm(); break;
      case 'wallet': {
        if (ui.walletSeg === a.dataset.seg) return;
        ui.walletSeg = a.dataset.seg;
        saveUI();
        render(true);
        break;
      }
      default:
    }
  });
  // guarda se o "Resumo por categoria" está aberto (o evento toggle não borbulha)
  view.addEventListener('toggle', (e) => {
    if (e.target.classList && e.target.classList.contains('cat-summary')) ui.catOpen = e.target.open;
  }, true);

  bindSwipe(view);

  $$('.tab').forEach((b) => b.addEventListener('click', () => go(b.dataset.tab)));
  $('#btn-settings').addEventListener('click', openSettings);
  $('#btn-calc').addEventListener('click', openCalc);
  $('#fab').addEventListener('click', () => {
    if (ui.tab === 'gastos') openExpenseForm(null);
    else if (ui.tab === 'carteira' && ui.walletSeg === 'dividas') openDebtForm(null, { type: ui.debtSeg === 'owed' ? 'owed' : 'owe' });
    else if (ui.tab === 'carteira') openMovementForm(null, { type: 'in' });
    else if (ui.tab === 'agenda') openTaskForm(null, { date: ui.agendaDay });
    else if (ui.tab === 'compras') (ui.buySeg === 'inst' ? openInstForm : openSubForm)(null);
    else openChooser(null);
  });


  // Data de "hoje" muda se o app ficar aberto de um dia para o outro
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  S.subscribe(() => render()); // evita passar argumentos do store para render
  render(true);

  /* ---------- PWA ---------- */
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
