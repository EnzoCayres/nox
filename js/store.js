/* Axis · dados: tudo fica no localStorage deste aparelho.
   Valores sempre em centavos (inteiros) para não haver erro de arredondamento. */
(function () {
  'use strict';
  const N = window.Nox;
  const KEY = 'nox:data:v1';

  const DEFAULT_CATEGORIES = [
    { id: 'alimentacao', name: 'Alimentação', icon: '🍔', color: '#F59E0B' },
    { id: 'transporte', name: 'Transporte', icon: '🚌', color: '#3B82F6' },
    { id: 'lazer', name: 'Lazer', icon: '🎮', color: '#EC4899' },
    { id: 'faculdade', name: 'Faculdade', icon: '🎓', color: '#A78BFA' },
    { id: 'compras', name: 'Compras', icon: '🛍️', color: '#14B8A6' },
    { id: 'outros', name: 'Outros', icon: '📦', color: '#9CA3AF' },
  ];
  const FALLBACK_CAT = DEFAULT_CATEGORIES[5];

  const listeners = new Set();
  const int = (v) => Math.round(Number(v) || 0);
  const isISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const arr = (a) => (Array.isArray(a) ? a : []);
  const str = (s, max = 200) => String(s ?? '').slice(0, max);
  const byDateDesc = (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

  function empty() {
    return {
      version: 1,
      categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
      expenses: [],
      debts: [],
      movements: [],
      tasks: [],
      subs: [],
      installments: [],
      routines: [],
      sessions: [],
      meta: { createdAt: new Date().toISOString(), lastExport: null },
    };
  }

  const normPay = (r) => ({
    id: str(r.id || N.uid(), 60),
    due: r.due,
    date: isISO(r.date) ? r.date : r.due,
    amount: int(r.amount),
    expenseId: r.expenseId ? str(r.expenseId, 60) : null,
    movId: r.movId ? str(r.movId, 60) : null,
  });
  /** Número com até 2 casas (peso, repetições, minutos). */
  const num = (v) => {
    const n = Number(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
  };
  const normExercise = (e) => ({
    id: str(e.id || N.uid(), 60),
    name: str(e.name, 60),
    muscle: str(e.muscle, 30),
    sets: Math.min(20, Math.max(1, int(e.sets) || 3)),
    reps: num(e.reps) || 10,
    kg: num(e.kg),
  });
  /** Quantas parcelas vencem antes de uma data. */
  function duesBefore(firstDate, count, iso) {
    let n = 0;
    while (n < count && N.addMonths(firstDate, n) < iso) n++;
    return n;
  }

  /** Valida e completa qualquer objeto vindo do disco ou de um backup. */
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('formato inválido');
    const base = empty();

    let categories = arr(raw.categories)
      .filter((c) => c && c.id && c.name)
      .map((c) => ({ id: str(c.id, 60), name: str(c.name, 40), icon: str(c.icon || '🏷️', 8), color: str(c.color || '#9CA3AF', 20) }));
    if (!categories.length) categories = base.categories;
    if (!categories.some((c) => c.id === 'outros')) categories.push({ ...FALLBACK_CAT });
    const catIds = new Set(categories.map((c) => c.id));

    return {
      version: 1,
      categories,
      expenses: arr(raw.expenses).filter((e) => e && isISO(e.date)).map((e) => ({
        id: str(e.id || N.uid(), 60),
        amount: int(e.amount),
        desc: str(e.desc, 120),
        categoryId: catIds.has(e.categoryId) ? e.categoryId : 'outros',
        movId: e.movId ? str(e.movId, 60) : null, // saída ligada no banco
        date: e.date,
        createdAt: int(e.createdAt) || Date.now(),
      })).sort(byDateDesc),
      debts: arr(raw.debts).filter((d) => d && isISO(d.date)).map((d) => ({
        id: str(d.id || N.uid(), 60),
        type: d.type === 'owed' ? 'owed' : 'owe',
        person: str(d.person || 'Sem nome', 60),
        amount: int(d.amount),
        desc: str(d.desc, 160),
        date: d.date,
        settled: !!d.settled,
        settledAt: isISO(d.settledAt) ? d.settledAt : null,
        movId: d.movId ? str(d.movId, 60) : null, // empréstimo lançado no banco
        createdAt: int(d.createdAt) || Date.now(),
        payments: arr(d.payments).filter((p) => p && isISO(p.date)).map((p) => ({
          id: str(p.id || N.uid(), 60),
          amount: int(p.amount),
          date: p.date,
          note: str(p.note, 120),
          auto: !!p.auto,
          movId: p.movId ? str(p.movId, 60) : null,
          createdAt: int(p.createdAt) || Date.now(),
        })),
      })).sort(byDateDesc),
      movements: arr(raw.movements).filter((m) => m && isISO(m.date)).map((m) => ({
        id: str(m.id || N.uid(), 60),
        type: ['in', 'out', 'adjust'].includes(m.type) ? m.type : 'in',
        src: m.src ? str(m.src, 80) : '', // de onde veio: exp:ID, debt:ID, sub:ID, inst:ID
        amount: int(m.amount),
        desc: str(m.desc, 120),
        date: m.date,
        createdAt: int(m.createdAt) || Date.now(),
      })).sort(byDateDesc),
      tasks: arr(raw.tasks).filter((t) => t && (t.title || isISO(t.date))).map((t) => ({
        id: str(t.id || N.uid(), 60),
        title: str(t.title || 'Tarefa', 120),
        type: ['prova', 'trabalho', 'tarefa', 'outro'].includes(t.type) ? t.type : 'tarefa',
        subject: str(t.subject, 60),
        date: isISO(t.date) ? t.date : '', // prazo é opcional
        doneAt: isISO(t.doneAt) ? t.doneAt : '',
        time: /^\d{2}:\d{2}$/.test(t.time || '') ? t.time : '',
        notes: str(t.notes, 400),
        done: !!t.done,
        createdAt: int(t.createdAt) || Date.now(),
      })),
      subs: arr(raw.subs).filter((s) => s && s.name).map((s) => ({
        id: str(s.id || N.uid(), 60),
        name: str(s.name, 60),
        amount: int(s.amount),
        cycle: s.cycle === 'yearly' ? 'yearly' : 'monthly',
        day: Math.min(31, Math.max(1, int(s.day) || 1)),
        month: Math.min(12, Math.max(1, int(s.month) || 1)),
        active: s.active !== false,
        createdAt: int(s.createdAt) || Date.now(),
        paid: arr(s.paid).filter((r) => r && isISO(r.due)).map(normPay),
      })),
      installments: arr(raw.installments).filter((p) => p && isISO(p.firstDate)).map((p) => {
        const count = Math.min(120, Math.max(1, int(p.count) || 1));
        const createdAt = int(p.createdAt) || Date.now();
        // Parcelas pagas antes de usar o app: as que venceram antes do cadastro
        const prepaid = Number.isFinite(p.prepaid) ? Math.min(count, Math.max(0, int(p.prepaid)))
          : duesBefore(p.firstDate, count, N.toISO(new Date(createdAt)));
        return {
          id: str(p.id || N.uid(), 60),
          desc: str(p.desc || 'Compra parcelada', 80),
          amount: int(p.amount),
          count,
          firstDate: p.firstDate,
          createdAt,
          prepaid,
          payments: arr(p.payments).filter((r) => r && isISO(r.due)).map(normPay),
        };
      }),
      routines: arr(raw.routines).filter((r) => r && r.name).map((r) => ({
        id: str(r.id || N.uid(), 60),
        name: str(r.name, 60),
        days: arr(r.days).map(int).filter((d) => d >= 0 && d <= 6),
        exercises: arr(r.exercises).filter((e) => e && e.name).map(normExercise),
        createdAt: int(r.createdAt) || Date.now(),
      })),
      sessions: arr(raw.sessions).filter((s) => s && isISO(s.date)).map((s) => ({
        id: str(s.id || N.uid(), 60),
        date: s.date,
        routineId: s.routineId ? str(s.routineId, 60) : null,
        name: str(s.name || 'Treino', 60),
        exercises: arr(s.exercises).filter((e) => e && e.name).map((e) => ({
          name: str(e.name, 60),
          muscle: str(e.muscle, 30),
          sets: arr(e.sets).map((x) => ({ kg: num(x.kg), reps: num(x.reps), done: !!x.done })),
        })),
        durationMin: Number.isFinite(s.durationMin) ? int(s.durationMin) : null,
        notes: str(s.notes, 300),
        createdAt: int(s.createdAt) || Date.now(),
      })).sort(byDateDesc),
      meta: { ...base.meta, ...(raw.meta && typeof raw.meta === 'object' ? raw.meta : {}) },
    };
  }

  /* ---------- Carregar / salvar ---------- */
  let data;
  (function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* modo privado */ }
    if (!raw) { data = empty(); return; }
    try {
      data = normalize(JSON.parse(raw));
    } catch (e) {
      // Nunca descarta dados corrompidos em silêncio: guarda uma cópia.
      try { localStorage.setItem(`${KEY}:corrompido:${Date.now()}`, raw); } catch (_) { /* cheio */ }
      data = empty();
    }
  })();

  function commit() {
    data.expenses.sort(byDateDesc);
    data.debts.sort(byDateDesc);
    data.movements.sort(byDateDesc);
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      if (N.onSaveError) N.onSaveError(e);
    }
    listeners.forEach((fn) => fn());
  }

  const find = (list, id) => (id ? list.find((x) => x.id === id) : undefined);
  const expDesc = (e) => e.desc || (find(data.categories, e.categoryId) || FALLBACK_CAT).name;
  const loanDesc = (d) => (d.type === 'owed' ? `Emprestei para ${d.person}` : `Peguei emprestado de ${d.person}`);
  const payType = (d) => (d.type === 'owed' ? 'in' : 'out');
  const payDesc = (d) => (d.type === 'owed' ? `Recebido de ${d.person}` : `Pagamento para ${d.person}`);
  const sum = (list) => list.reduce((a, x) => a + x.amount, 0);

  /* ---------- API ---------- */
  const S = {
    get data() { return data; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    /* Categorias */
    cat(id) {
      return find(data.categories, id) || find(data.categories, 'outros') || FALLBACK_CAT;
    },
    addCategory({ name, icon, color }) {
      const c = { id: 'c_' + N.uid(), name: str(name, 40), icon: icon || '🏷️', color: color || '#9CA3AF' };
      data.categories.push(c);
      commit();
      return c;
    },
    updateCategory(id, patch) {
      const c = find(data.categories, id);
      if (!c) return;
      Object.assign(c, patch);
      commit();
    },
    deleteCategory(id) {
      if (id === 'outros') return;
      data.categories = data.categories.filter((c) => c.id !== id);
      data.expenses.forEach((e) => { if (e.categoryId === id) e.categoryId = 'outros'; });
      commit();
    },

    /* Gastos */
    expense: (id) => find(data.expenses, id),
    /** bank: true = desconta do saldo (fica ligado: editar/excluir o gasto atualiza o banco). */
    addExpense(e, opts = {}) {
      const item = { id: N.uid(), createdAt: Date.now(), desc: '', movId: null, ...e };
      data.expenses.push(item);
      if (opts.bank) item.movId = S._mov('out', item.amount, expDesc(item), item.date, `exp:${item.id}`);
      commit();
      return item;
    },
    /** opts.bank: true liga, false desliga, undefined mantém como está. */
    updateExpense(id, patch, opts = {}) {
      const e = find(data.expenses, id);
      if (!e) return;
      Object.assign(e, patch);
      if (opts.bank === false && e.movId) { S._dropMov(e.movId); e.movId = null; }
      if (opts.bank === true && !find(data.movements, e.movId)) {
        e.movId = S._mov('out', e.amount, expDesc(e), e.date, `exp:${e.id}`);
      } else if (e.movId) S._syncMov(e.movId, { amount: e.amount, date: e.date, desc: expDesc(e) });
      commit();
    },
    deleteExpense(id) {
      const e = find(data.expenses, id);
      if (e && e.movId) S._dropMov(e.movId);
      data.expenses = data.expenses.filter((x) => x.id !== id);
      commit();
    },
    sumMonth(ym) {
      return sum(data.expenses.filter((e) => e.date.slice(0, 7) === ym));
    },

    /* Dívidas */
    debt: (id) => find(data.debts, id),
    paid: (d) => sum(d.payments),
    remaining: (d) => Math.max(0, d.amount - sum(d.payments)),
    /** opts.bank: lança o empréstimo no banco (emprestei = saída, peguei emprestado = entrada). */
    addDebt(d, opts = {}) {
      const item = { id: N.uid(), createdAt: Date.now(), desc: '', settled: false, settledAt: null, payments: [], movId: null, ...d };
      data.debts.push(item);
      if (opts.bank) item.movId = S._mov(item.type === 'owed' ? 'out' : 'in', item.amount, loanDesc(item), item.date, `debt:${item.id}`);
      commit();
      return item;
    },
    updateDebt(id, patch) {
      const d = find(data.debts, id);
      if (!d) return;
      Object.assign(d, patch);
      if (d.settled && S.remaining(d) > 0) { d.settled = false; d.settledAt = null; }
      if (d.movId) S._syncMov(d.movId, { type: d.type === 'owed' ? 'out' : 'in', amount: d.amount, date: d.date, desc: loanDesc(d) });
      d.payments.forEach((p) => { if (p.movId) S._syncMov(p.movId, { type: payType(d), desc: payDesc(d) }); });
      commit();
    },
    /** Excluir a dívida também tira do banco tudo o que estava ligado a ela. */
    deleteDebt(id) {
      const d = find(data.debts, id);
      if (d) { S._dropMov(d.movId); d.payments.forEach((p) => S._dropMov(p.movId)); }
      data.debts = data.debts.filter((x) => x.id !== id);
      commit();
    },
    /** Quanto dessa dívida já passou pelo banco (para avisos). */
    debtBankInfo(d) {
      const unlinked = d.payments.filter((p) => !find(data.movements, p.movId));
      return { linked: S.paid(d) - sum(unlinked), unlinked: sum(unlinked), unlinkedCount: unlinked.length };
    },
    /** bank: true = recebi/paguei pela conta (entra/sai do saldo). Retorna true se quitou. */
    addPayment(id, { amount, date, note, bank }) {
      const d = find(data.debts, id);
      if (!d) return false;
      const p = { id: N.uid(), amount, date, note: note || '', auto: false, movId: null, createdAt: Date.now() };
      if (bank) p.movId = S._mov(payType(d), amount, payDesc(d), date, `debt:${d.id}`);
      d.payments.push(p);
      d.payments.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
      if (S.remaining(d) <= 0) { d.settled = true; d.settledAt = date; }
      commit();
      return d.settled;
    },
    deletePayment(id, pid) {
      const d = find(data.debts, id);
      if (!d) return;
      const p = d.payments.find((x) => x.id === pid);
      if (p) S._dropMov(p.movId);
      d.payments = d.payments.filter((x) => x.id !== pid);
      if (d.settled && S.remaining(d) > 0) { d.settled = false; d.settledAt = null; }
      commit();
    },
    /** Lança no banco pagamentos antigos que não tinham entrado no saldo. */
    bookDebtPayments(id) {
      const d = find(data.debts, id);
      if (!d) return 0;
      let total = 0;
      d.payments.forEach((p) => {
        if (find(data.movements, p.movId)) return;
        p.movId = S._mov(payType(d), p.amount, payDesc(d), p.date, `debt:${d.id}`);
        total += p.amount;
      });
      commit();
      return total;
    },
    /** Quitar: o que faltar vira um pagamento "Quitação" (e entra/sai do banco se bank). */
    settleDebt(id, date, opts = {}) {
      const d = find(data.debts, id);
      if (!d) return 0;
      const rem = S.remaining(d);
      const when = date || N.todayISO();
      if (rem > 0) {
        const p = { id: N.uid(), amount: rem, date: when, note: 'Quitação', auto: true, movId: null, createdAt: Date.now() };
        if (opts.bank) p.movId = S._mov(payType(d), rem, payDesc(d), when, `debt:${d.id}`);
        d.payments.push(p);
      }
      d.settled = true;
      d.settledAt = when;
      commit();
      return rem;
    },
    reopenDebt(id) {
      const d = find(data.debts, id);
      if (!d) return;
      d.payments.filter((p) => p.auto).forEach((p) => S._dropMov(p.movId));
      d.payments = d.payments.filter((p) => !p.auto);
      d.settled = false;
      d.settledAt = null;
      commit();
    },
    debtTotals() {
      let owe = 0, owed = 0;
      data.debts.forEach((d) => {
        if (d.settled) return;
        if (d.type === 'owe') owe += S.remaining(d);
        else owed += S.remaining(d);
      });
      return { owe, owed };
    },
    people() {
      return [...new Set(data.debts.map((d) => d.person))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    },

    /* Banco */
    mov: (id) => find(data.movements, id),
    signed: (m) => (m.type === 'out' ? -m.amount : m.amount), // ajuste já é guardado com sinal
    balance() {
      return data.movements.reduce((a, m) => a + S.signed(m), 0);
    },
    addMovement(m) {
      const item = { id: N.uid(), createdAt: Date.now(), desc: '', ...m };
      data.movements.push(item);
      commit();
      return item;
    },
    updateMovement(id, patch) {
      const m = find(data.movements, id);
      if (!m) return;
      Object.assign(m, patch);
      commit();
    },
    /** Excluir no banco só tira do saldo: o gasto/dívida continua, apenas desligado. */
    deleteMovement(id) {
      data.movements = data.movements.filter((m) => m.id !== id);
      S._unlink(id);
      commit();
    },
    _mov(type, amount, desc, date, src) {
      const m = { id: N.uid(), createdAt: Date.now(), type, amount, desc, date, src: src || '' };
      data.movements.push(m);
      return m.id;
    },
    _dropMov(id) {
      if (!id) return;
      data.movements = data.movements.filter((m) => m.id !== id);
    },
    _syncMov(id, patch) {
      const m = find(data.movements, id);
      if (m) Object.assign(m, patch);
    },
    _unlink(movId) {
      data.expenses.forEach((e) => { if (e.movId === movId) e.movId = null; });
      data.debts.forEach((d) => {
        if (d.movId === movId) d.movId = null;
        d.payments.forEach((p) => { if (p.movId === movId) p.movId = null; });
      });
      data.subs.forEach((s) => s.paid.forEach((r) => { if (r.movId === movId) r.movId = null; }));
      data.installments.forEach((p) => p.payments.forEach((r) => { if (r.movId === movId) r.movId = null; }));
    },
    /** De onde veio uma movimentação automática: { kind, id, label } ou null. */
    movSource(m) {
      if (!m) return null;
      let [kind, id] = (m.src || '').split(':');
      if (!kind) {
        const s = data.subs.find((x) => x.paid.some((r) => r.movId === m.id));
        const p = data.installments.find((x) => x.payments.some((r) => r.movId === m.id));
        const e = data.expenses.find((x) => x.movId === m.id);
        const d = data.debts.find((x) => x.movId === m.id || x.payments.some((r) => r.movId === m.id));
        if (s) [kind, id] = ['sub', s.id];
        else if (p) [kind, id] = ['inst', p.id];
        else if (d) [kind, id] = ['debt', d.id];
        else if (e) [kind, id] = ['exp', e.id];
        else return null;
      }
      const label = { exp: 'Gasto', debt: 'Dívida', sub: 'Assinatura', inst: 'Parcela' }[kind];
      const get = { exp: S.expense, debt: S.debt, sub: S.sub, inst: S.inst }[kind];
      return get && get(id) ? { kind, id, label } : null;
    },

    /* Backup */
    exportData() {
      return { app: 'Axis', format: 1, exportedAt: new Date().toISOString(), data };
    },
    markExported() {
      data.meta.lastExport = new Date().toISOString();
      commit();
    },
    /** Lê um backup sem aplicar. Lança erro se não for um backup válido. */
    previewImport(obj) {
      const raw = obj && (obj.app === 'Axis' || obj.app === 'Nox') && obj.data ? obj.data : obj;
      if (!raw || typeof raw !== 'object' ||
        !['expenses', 'debts', 'movements', 'tasks', 'subs', 'installments', 'routines', 'sessions'].some((k) => Array.isArray(raw[k]))) {
        throw new Error('não é um backup do Axis');
      }
      const parsed = normalize(raw);
      return {
        data: parsed,
        exportedAt: obj.exportedAt || null,
        counts: {
          expenses: parsed.expenses.length, debts: parsed.debts.length, movements: parsed.movements.length,
          tasks: parsed.tasks.length, subs: parsed.subs.length, installments: parsed.installments.length,
          sessions: parsed.sessions.length,
        },
      };
    },
    importData(obj) {
      const { data: parsed } = S.previewImport(obj);
      try { localStorage.setItem(`${KEY}:antes-da-importacao`, JSON.stringify(data)); } catch (e) { /* cheio */ }
      data = parsed;
      commit();
    },
    /* Agenda (tarefas da faculdade) */
    task: (id) => find(data.tasks, id),
    addTask(t) {
      const item = { id: N.uid(), createdAt: Date.now(), done: false, subject: '', time: '', notes: '', ...t };
      data.tasks.push(item);
      commit();
      return item;
    },
    updateTask(id, patch) {
      const t = find(data.tasks, id);
      if (!t) return;
      Object.assign(t, patch);
      commit();
    },
    deleteTask(id) {
      data.tasks = data.tasks.filter((t) => t.id !== id);
      commit();
    },
    subjects() {
      return [...new Set(data.tasks.map((t) => t.subject).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    },

    clearDoneTasks() {
      data.tasks = data.tasks.filter((t) => !t.done);
      commit();
    },

    /* ---------- Treino ---------- */
    routine: (id) => find(data.routines, id),
    addRoutine(r) {
      const item = { id: N.uid(), createdAt: Date.now(), days: [], exercises: [], ...r };
      item.exercises = item.exercises.map(normExercise);
      data.routines.push(item);
      commit();
      return item;
    },
    updateRoutine(id, patch) {
      const r = find(data.routines, id);
      if (!r) return;
      Object.assign(r, patch);
      r.exercises = r.exercises.map(normExercise);
      commit();
    },
    deleteRoutine(id) {
      data.routines = data.routines.filter((r) => r.id !== id);
      commit();
    },
    session: (id) => find(data.sessions, id),
    addSession(s) {
      const item = { id: N.uid(), createdAt: Date.now(), routineId: null, exercises: [], durationMin: null, notes: '', ...s };
      data.sessions.push(item);
      commit();
      return item;
    },
    updateSession(id, patch) {
      const s = find(data.sessions, id);
      if (!s) return;
      Object.assign(s, patch);
      commit();
    },
    deleteSession(id) {
      data.sessions = data.sessions.filter((s) => s.id !== id);
      commit();
    },
    trainedOn: (iso) => data.sessions.some((s) => s.date === iso),
    sessionsOn: (iso) => data.sessions.filter((s) => s.date === iso),
    weeklyGoal: () => Math.min(7, Math.max(1, int(data.meta.weeklyGoal) || 4)),
    restSec: () => Math.min(600, Math.max(15, int(data.meta.restSec) || 90)),
    setTrainingPrefs(p) {
      Object.assign(data.meta, p);
      commit();
    },
    /** Segunda-feira da semana de uma data. */
    weekStart(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      const wd = (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = segunda
      return N.addDays(iso, -wd);
    },
    daysTrainedBetween(a, b) {
      return new Set(data.sessions.filter((s) => s.date >= a && s.date <= b).map((s) => s.date)).size;
    },
    /** Semanas seguidas batendo a meta (a semana atual conta se já bateu). */
    streakWeeks() {
      const goal = S.weeklyGoal();
      let start = S.weekStart(N.todayISO());
      let streak = 0;
      if (S.daysTrainedBetween(start, N.addDays(start, 6)) >= goal) streak++;
      for (;;) {
        start = N.addDays(start, -7);
        if (S.daysTrainedBetween(start, N.addDays(start, 6)) >= goal) streak++;
        else break;
        if (streak > 520) break;
      }
      return streak;
    },
    volume: (s) => s.exercises.reduce((a, e) =>
      a + e.sets.reduce((b, x) => b + (x.done ? x.kg * x.reps : 0), 0), 0),
    setsDone: (s) => s.exercises.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0),
    /** Melhor peso por exercício (desempate por repetições). */
    prs(excludeId) {
      const best = new Map();
      data.sessions.forEach((s) => {
        if (s.id === excludeId) return;
        s.exercises.forEach((e) => e.sets.forEach((x) => {
          if (!x.done || !(x.kg > 0)) return;
          const k = e.name.toLowerCase();
          const cur = best.get(k);
          if (!cur || x.kg > cur.kg || (x.kg === cur.kg && x.reps > cur.reps)) {
            best.set(k, { name: e.name, kg: x.kg, reps: x.reps, date: s.date });
          }
        }));
      });
      return best;
    },
    /** Séries da última vez que você fez esse exercício. */
    lastSets(name) {
      const k = name.toLowerCase();
      const s = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
        .find((x) => x.exercises.some((e) => e.name.toLowerCase() === k && e.sets.some((y) => y.done)));
      if (!s) return null;
      return s.exercises.find((e) => e.name.toLowerCase() === k).sets.filter((y) => y.done);
    },

    /* Assinaturas */
    sub: (id) => find(data.subs, id),
    addSub(s) {
      const item = { id: N.uid(), createdAt: Date.now(), active: true, paid: [], ...s };
      data.subs.push(item);
      commit();
      return item;
    },
    updateSub(id, patch) {
      const s = find(data.subs, id);
      if (!s) return;
      Object.assign(s, patch);
      commit();
    },
    deleteSub(id) {
      data.subs = data.subs.filter((s) => s.id !== id);
      commit();
    },
    /** Próxima cobrança a partir de hoje (inclusive). */
    nextCharge(s, fromISO) {
      const from = fromISO || N.todayISO();
      const [y, m] = from.split('-').map(Number);
      if (s.cycle === 'yearly') {
        for (let yy = y; yy <= y + 1; yy++) {
          const d = N.dateOn(yy, s.month, s.day);
          if (d >= from) return d;
        }
      }
      for (let k = 0; k < 2; k++) {
        const ym = N.shiftYM(`${y}-${String(m).padStart(2, '0')}`, k);
        const [yy, mm] = ym.split('-').map(Number);
        const d = N.dateOn(yy, mm, s.day);
        if (d >= from) return d;
      }
      return from;
    },
    subsInMonth(ym) {
      const mm = Number(ym.slice(5, 7));
      return data.subs.filter((s) => s.active && (s.cycle === 'monthly' || s.month === mm));
    },
    monthlySubsTotal() {
      return data.subs.filter((s) => s.active)
        .reduce((a, s) => a + (s.cycle === 'monthly' ? s.amount : Math.round(s.amount / 12)), 0);
    },

    /* Compras parceladas */
    inst: (id) => find(data.installments, id),
    addInst(p) {
      const item = { id: N.uid(), createdAt: Date.now(), payments: [], ...p };
      item.prepaid = duesBefore(item.firstDate, item.count, N.todayISO());
      data.installments.push(item);
      commit();
      return item;
    },
    updateInst(id, patch) {
      const p = find(data.installments, id);
      if (!p) return;
      const changed = (patch.firstDate && patch.firstDate !== p.firstDate) || (patch.count && patch.count !== p.count);
      Object.assign(p, patch);
      if (changed) {
        // recalcula as pagas antes do app, sem contar as que você pagou por aqui
        p.prepaid = Math.max(0, Math.min(p.count - p.payments.length,
          duesBefore(p.firstDate, p.count, N.todayISO()) - p.payments.length));
      }
      commit();
    },
    deleteInst(id) {
      data.installments = data.installments.filter((p) => p.id !== id);
      commit();
    },
    /** Data de vencimento da parcela k (0 = primeira). */
    dueDate: (p, k) => N.addMonths(p.firstDate, k),
    /** Parcelas com vencimento antes de hoje contam como pagas. */
    instStatus(p) {
      const today = N.todayISO();
      const prepaid = Number.isFinite(p.prepaid) ? p.prepaid : duesBefore(p.firstDate, p.count, today);
      const paid = Math.min(p.count, prepaid + (p.payments ? p.payments.length : 0));
      const left = p.count - paid;
      const next = left ? S.dueDate(p, paid) : null;
      return {
        paid, left, prepaid, next,
        last: S.dueDate(p, p.count - 1),
        remaining: left * p.amount,
        done: left === 0,
        overdue: !!next && next < today,
      };
    },
    instInMonth(ym) {
      return data.installments.filter((p) => {
        for (let k = 0; k < p.count; k++) {
          const d = S.dueDate(p, k).slice(0, 7);
          if (d === ym) return true;
          if (d > ym) return false;
        }
        return false;
      });
    },
    /** Total comprometido no mês: assinaturas + parcelas que vencem nele. */
    committed(ym) {
      const subs = S.subsInMonth(ym).reduce((a, s) => a + s.amount, 0);
      const inst = S.instInMonth(ym).reduce((a, p) => a + p.amount, 0);
      return { subs, inst, total: subs + inst };
    },

    /* ---------- Pagamentos de assinaturas e parcelas ---------- */
    /** Última cobrança com data <= hoje. */
    lastCharge(s, todayISO) {
      const today = todayISO || N.todayISO();
      const [y, m] = today.split('-').map(Number);
      if (s.cycle === 'yearly') {
        const d = N.dateOn(y, s.month, s.day);
        return d <= today ? d : N.dateOn(y - 1, s.month, s.day);
      }
      const d = N.dateOn(y, m, s.day);
      if (d <= today) return d;
      const [py, pm] = N.shiftYM(today.slice(0, 7), -1).split('-').map(Number);
      return N.dateOn(py, pm, s.day);
    },
    /** Qual cobrança mostrar: a vencida/de hoje ainda não paga, ou a próxima. */
    subStatus(s) {
      const today = N.todayISO();
      const created = N.toISO(new Date(s.createdAt));
      const paidOn = (due) => s.paid.find((r) => r.due === due) || null;
      const last = S.lastCharge(s, today);
      if (last >= created && !paidOn(last)) {
        return { due: last, paid: false, overdue: last < today, record: null };
      }
      const next = S.nextCharge(s, N.addDays(today, 1));
      const rec = paidOn(next);
      if (rec) return { due: next, paid: true, overdue: false, record: rec, after: S.nextCharge(s, N.addDays(next, 1)) };
      return { due: next, paid: false, overdue: false, record: last >= created ? paidOn(last) : null };
    },
    ensureCategory(id, name, icon, color) {
      if (!find(data.categories, id)) data.categories.push({ id, name, icon, color });
      return id;
    },
    /** Cria o gasto e/ou a saída no banco ligados ao pagamento (sem salvar ainda). */
    _book({ amount, date, desc, bank, expense, categoryId, src }) {
      const out = { expenseId: null, movId: null };
      if (bank) out.movId = S._mov('out', amount, desc, date, src);
      if (expense) {
        const e = { id: N.uid(), createdAt: Date.now(), amount, desc, categoryId, date, movId: out.movId };
        data.expenses.push(e);
        out.expenseId = e.id;
      }
      return out;
    },
    _unbook(r) {
      if (r.expenseId) data.expenses = data.expenses.filter((e) => e.id !== r.expenseId);
      if (r.movId) data.movements = data.movements.filter((m) => m.id !== r.movId);
    },
    paySub(id, opts, noCommit) {
      const s = find(data.subs, id);
      if (!s) return;
      const st = S.subStatus(s);
      const due = opts.due || st.due;
      const categoryId = opts.categoryId || S.ensureCategory('assinaturas', 'Assinaturas', '🔁', '#06B6D4');
      const links = S._book({ ...opts, desc: `${s.name} (assinatura)`, categoryId, src: `sub:${s.id}` });
      s.paid.push({ id: N.uid(), due, date: opts.date, amount: opts.amount, ...links });
      if (!noCommit) commit();
    },
    undoSubPayment(id, rid) {
      const s = find(data.subs, id);
      const r = s && s.paid.find((x) => x.id === rid);
      if (!r) return;
      S._unbook(r);
      s.paid = s.paid.filter((x) => x.id !== rid);
      commit();
    },
    payInst(id, opts, noCommit) {
      const p = find(data.installments, id);
      if (!p) return;
      const st = S.instStatus(p);
      if (st.done) return;
      const categoryId = opts.categoryId || S.ensureCategory('compras', 'Compras', '🛍️', '#14B8A6');
      const links = S._book({ ...opts, desc: `${p.desc} · parcela ${st.paid + 1}/${p.count}`, categoryId, src: `inst:${p.id}` });
      p.payments.push({ id: N.uid(), due: st.next, date: opts.date, amount: opts.amount, ...links });
      if (!noCommit) commit();
    },
    undoInstPayment(id, rid) {
      const p = find(data.installments, id);
      const r = p && p.payments.find((x) => x.id === rid);
      if (!r) return;
      S._unbook(r);
      p.payments = p.payments.filter((x) => x.id !== rid);
      commit();
    },
    /** Tudo que vence até o fim do mês atual e ainda não foi pago (inclui atrasados). */
    pendingThisMonth() {
      const ym = N.currentYM();
      const end = N.dateOn(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 31);
      const list = [];
      data.subs.forEach((s) => {
        if (!s.active) return;
        const st = S.subStatus(s);
        if (!st.paid && st.due <= end) list.push({ kind: 'sub', id: s.id, due: st.due, amount: s.amount, label: s.name, overdue: st.overdue });
      });
      data.installments.forEach((p) => {
        const st = S.instStatus(p);
        for (let k = st.paid; k < p.count; k++) {
          const due = S.dueDate(p, k);
          if (due > end) break;
          list.push({ kind: 'inst', id: p.id, due, amount: p.amount, label: `${p.desc} ${k + 1}/${p.count}`, overdue: due < N.todayISO() });
        }
      });
      return list.sort((a, b) => a.due.localeCompare(b.due));
    },
    paidInMonth(ym) {
      let total = 0;
      data.subs.forEach((s) => s.paid.forEach((r) => { if (r.date.slice(0, 7) === ym) total += r.amount; }));
      data.installments.forEach((p) => p.payments.forEach((r) => { if (r.date.slice(0, 7) === ym) total += r.amount; }));
      return total;
    },
    /** Paga vários de uma vez (um único salvamento). */
    payMany(items, opts) {
      items.forEach((it) => {
        if (it.kind === 'sub') S.paySub(it.id, { ...opts, amount: it.amount, due: it.due }, true);
        else S.payInst(it.id, { ...opts, amount: it.amount }, true);
      });
      commit();
    },

    wipe() {
      data = empty();
      commit();
    },
  };

  N.store = S;
})();
