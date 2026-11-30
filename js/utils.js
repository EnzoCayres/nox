/* Axis · utilitários: formatação pt-BR, datas e avaliador de contas */
(function () {
  'use strict';
  const N = (window.Nox = window.Nox || {});

  /* ---------- Dinheiro (sempre em centavos inteiros) ---------- */
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const num2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const numFree = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 8 });

  /** 123456 -> "R$ 1.234,56" */
  N.fmt = (cents) => brl.format((cents || 0) / 100).replace(/ /g, ' ');
  /** 123456 -> "1.234,56" (para preencher campos) */
  N.fmtNum = (cents) => num2.format((cents || 0) / 100);
  /** número livre (calculadora) -> "1.234,5" */
  N.fmtFree = (v) => (Number.isInteger(v) ? numFree.format(v)
    : new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 8 }).format(v));
  /** reais (float) -> centavos (int), sem erro de ponto flutuante */
  N.toCents = (v) => Math.round(Number((v * 100).toFixed(4)));

  /* ---------- Datas ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  N.toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  N.todayISO = () => N.toISO(new Date());
  N.currentYM = () => N.todayISO().slice(0, 7);

  /** "2026-11-30" -> "30/11/2026" */
  N.fmtDate = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  };

  /** "2026-11" -> "Novembro de 2026" */
  N.monthLabel = (ym) => {
    const [y, m] = ym.split('-').map(Number);
    return `${cap(MONTHS[m - 1])} de ${y}`;
  };

  N.shiftYM = (ym, delta) => {
    let [y, m] = ym.split('-').map(Number);
    m += delta;
    while (m < 1) { m += 12; y--; }
    while (m > 12) { m -= 12; y++; }
    return `${y}-${pad(m)}`;
  };

  /** Data válida no mês (dia 31 vira 30, 29 ou 28 quando o mês é menor). */
  N.dateOn = (y, m, d) => {
    const last = new Date(y, m, 0).getDate();
    return `${y}-${pad(m)}-${pad(Math.min(d, last))}`;
  };
  /** Soma meses mantendo o dia (31/01 + 1 mês = 28 ou 29/02). */
  N.addMonths = (iso, k) => {
    const [y, m, d] = iso.split('-').map(Number);
    const [yy, mm] = N.shiftYM(`${y}-${pad(m)}`, k).split('-').map(Number);
    return N.dateOn(yy, mm, d);
  };
  N.addDays = (iso, k) => {
    const [y, m, d] = iso.split('-').map(Number);
    return N.toISO(new Date(y, m - 1, d + k));
  };
  /** Diferença em dias entre duas datas ISO (b - a). */
  N.daysBetween = (a, b) => {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  };
  N.monthShort = (ym) => MONTHS[Number(ym.slice(5, 7)) - 1].slice(0, 3);
  N.monthName = (m) => MONTHS[m - 1];

  /** Cabeçalho de dia: "Hoje · 30/11/2026", "Ontem · …", "Sexta · 27/11/2026" */
  N.dayLabel = (iso) => {
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    const [Y, M, D] = iso.split('-').map(Number);
    const date = N.fmtDate(iso);
    if (iso === N.todayISO()) return `Hoje · ${date}`;
    if (iso === N.toISO(yest)) return `Ontem · ${date}`;
    return `${cap(WEEKDAYS[new Date(Y, M - 1, D).getDay()])} · ${date}`;
  };

  /* ---------- Diversos ---------- */
  N.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  N.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Avaliador de contas ("45+12,90-5") ----------
     Aceita vírgula ou ponto como decimal, ponto como milhar (1.234,56),
     + - * / × ÷ x, parênteses e sinal negativo. Retorna número em reais ou null. */
  function parseNumberToken(tok) {
    let t = tok;
    if (t.includes(',')) {
      t = t.replace(/\./g, '');
      if ((t.match(/,/g) || []).length > 1) return NaN;
      t = t.replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
      t = t.replace(/\./g, ''); // 1.500 -> 1500
    } else if ((t.match(/\./g) || []).length > 1) {
      return NaN;
    }
    if (t === '.' || t === '') return NaN;
    return parseFloat(t);
  }

  N.evalExpr = function (input) {
    if (input == null) return null;
    let s = String(input)
      .replace(/R\$/gi, '')
      .replace(/\s+/g, '')
      .replace(/[×xX]/g, '*')
      .replace(/÷/g, '/')
      .replace(/[−–—]/g, '-');
    s = s.replace(/[+\-*/]+$/, ''); // ignora operador no final enquanto digita
    if (!s) return null;

    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[\d.,]/.test(c)) {
        let j = i;
        while (j < s.length && /[\d.,]/.test(s[j])) j++;
        const v = parseNumberToken(s.slice(i, j));
        if (!Number.isFinite(v)) return null;
        tokens.push({ t: 'n', v });
        i = j;
      } else if ('+-*/()'.includes(c)) {
        tokens.push({ t: c });
        i++;
      } else {
        return null;
      }
    }

    let p = 0;
    const peek = () => tokens[p];
    function expr() {
      let v = term();
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        const op = tokens[p++].t;
        const r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    }
    function term() {
      let v = factor();
      while (peek() && (peek().t === '*' || peek().t === '/')) {
        const op = tokens[p++].t;
        const r = factor();
        if (op === '/') {
          if (r === 0) throw new Error('div0');
          v /= r;
        } else v *= r;
      }
      return v;
    }
    function factor() {
      const tk = tokens[p++];
      if (!tk) throw new Error('fim');
      if (tk.t === '-') return -factor();
      if (tk.t === '+') return factor();
      if (tk.t === 'n') return tk.v;
      if (tk.t === '(') {
        const v = expr();
        if (peek() && peek().t === ')') p++;
        return v;
      }
      throw new Error('token');
    }
    try {
      const v = expr();
      if (p !== tokens.length) return null;
      return Number.isFinite(v) ? v : null;
    } catch (e) {
      return null;
    }
  };

  /** Tem alguma operação além de um sinal negativo inicial? */
  N.hasOperator = (s) => /[+\-*/×÷−x]/i.test(String(s).trim().replace(/^[-−]/, ''));

  /** Texto do campo -> centavos (ou null se inválido/vazio) */
  N.parseMoney = (s) => {
    const v = N.evalExpr(s);
    return v == null ? null : N.toCents(v);
  };
})();
