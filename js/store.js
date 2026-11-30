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
      meta: { createdAt: new Date().toISOString(), lastExport: null },
    };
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
        createdAt: int(d.createdAt) || Date.now(),
        payments: arr(d.payments).filter((p) => p && isISO(p.date)).map((p) => ({
          id: str(p.id || N.uid(), 60),
          amount: int(p.amount),
          date: p.date,
          note: str(p.note, 120),
          auto: !!p.auto,
          createdAt: int(p.createdAt) || Date.now(),
        })),
      })).sort(byDateDesc),
      movements: arr(raw.movements).filter((m) => m && isISO(m.date)).map((m) => ({
        id: str(m.id || N.uid(), 60),
        type: ['in', 'out', 'adjust'].includes(m.type) ? m.type : 'in',
        amount: int(m.amount),
        desc: str(m.desc, 120),
        date: m.date,
        createdAt: int(m.createdAt) || Date.now(),
      })).sort(byDateDesc),
      tasks: arr(raw.tasks).filter((t) => t && isISO(t.date)).map((t) => ({
        id: str(t.id || N.uid(), 60),
        title: str(t.title || 'Tarefa', 120),
        type: ['prova', 'trabalho', 'tarefa', 'outro'].includes(t.type) ? t.type : 'tarefa',
        subject: str(t.subject, 60),
        date: t.date,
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
      })),
      installments: arr(raw.installments).filter((p) => p && isISO(p.firstDate)).map((p) => ({
        id: str(p.id || N.uid(), 60),
        desc: str(p.desc || 'Compra parcelada', 80),
        amount: int(p.amount),
        count: Math.min(120, Math.max(1, int(p.count) || 1)),
        firstDate: p.firstDate,
        createdAt: int(p.createdAt) || Date.now(),
      })),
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

  const find = (list, id) => list.find((x) => x.id === id);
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
    addExpense(e) {
      const item = { id: N.uid(), createdAt: Date.now(), desc: '', ...e };
      data.expenses.push(item);
      commit();
      return item;
    },
    updateExpense(id, patch) {
      const e = find(data.expenses, id);
      if (!e) return;
      Object.assign(e, patch);
      commit();
    },
    deleteExpense(id) {
      data.expenses = data.expenses.filter((e) => e.id !== id);
      commit();
    },
    sumMonth(ym) {
      return sum(data.expenses.filter((e) => e.date.slice(0, 7) === ym));
    },

    /* Dívidas */
    debt: (id) => find(data.debts, id),
    paid: (d) => sum(d.payments),
    remaining: (d) => Math.max(0, d.amount - sum(d.payments)),
    addDebt(d) {
      const item = { id: N.uid(), createdAt: Date.now(), desc: '', settled: false, settledAt: null, payments: [], ...d };
      data.debts.push(item);
      commit();
      return item;
    },
    updateDebt(id, patch) {
      const d = find(data.debts, id);
      if (!d) return;
      Object.assign(d, patch);
      if (d.settled && S.remaining(d) > 0) { d.settled = false; d.settledAt = null; }
      commit();
    },
    deleteDebt(id) {
      data.debts = data.debts.filter((d) => d.id !== id);
      commit();
    },
    /** Retorna true se a dívida ficou quitada com esse pagamento. */
    addPayment(id, { amount, date, note }) {
      const d = find(data.debts, id);
      if (!d) return false;
      d.payments.push({ id: N.uid(), amount, date, note: note || '', auto: false, createdAt: Date.now() });
      d.payments.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
      if (S.remaining(d) <= 0) { d.settled = true; d.settledAt = date; }
      commit();
      return d.settled;
    },
    deletePayment(id, pid) {
      const d = find(data.debts, id);
      if (!d) return;
      d.payments = d.payments.filter((p) => p.id !== pid);
      if (d.settled && S.remaining(d) > 0) { d.settled = false; d.settledAt = null; }
      commit();
    },
    /** Quitar: o que faltar vira um pagamento "Quitação" no histórico. */
    settleDebt(id, date) {
      const d = find(data.debts, id);
      if (!d) return;
      const rem = S.remaining(d);
      const when = date || N.todayISO();
      if (rem > 0) d.payments.push({ id: N.uid(), amount: rem, date: when, note: 'Quitação', auto: true, createdAt: Date.now() });
      d.settled = true;
      d.settledAt = when;
      commit();
    },
    reopenDebt(id) {
      const d = find(data.debts, id);
      if (!d) return;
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
    deleteMovement(id) {
      data.movements = data.movements.filter((m) => m.id !== id);
      commit();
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
        !['expenses', 'debts', 'movements', 'tasks', 'subs', 'installments'].some((k) => Array.isArray(raw[k]))) {
        throw new Error('não é um backup do Axis');
      }
      const parsed = normalize(raw);
      return {
        data: parsed,
        exportedAt: obj.exportedAt || null,
        counts: {
          expenses: parsed.expenses.length, debts: parsed.debts.length, movements: parsed.movements.length,
          tasks: parsed.tasks.length, subs: parsed.subs.length, installments: parsed.installments.length,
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

    /* Assinaturas */
    sub: (id) => find(data.subs, id),
    addSub(s) {
      const item = { id: N.uid(), createdAt: Date.now(), active: true, ...s };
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
      const item = { id: N.uid(), createdAt: Date.now(), ...p };
      data.installments.push(item);
      commit();
      return item;
    },
    updateInst(id, patch) {
      const p = find(data.installments, id);
      if (!p) return;
      Object.assign(p, patch);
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
      let paid = 0;
      while (paid < p.count && S.dueDate(p, paid) < today) paid++;
      const left = p.count - paid;
      return {
        paid, left,
        next: left ? S.dueDate(p, paid) : null,
        last: S.dueDate(p, p.count - 1),
        remaining: left * p.amount,
        done: left === 0,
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

    wipe() {
      data = empty();
      commit();
    },
  };

  N.store = S;
})();
