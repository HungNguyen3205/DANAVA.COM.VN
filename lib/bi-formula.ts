/**
 * Bộ tính công thức an toàn cho Mô phỏng KPI / Kế hoạch kinh doanh. KHÔNG dùng eval / new Function.
 *
 * Ngữ pháp (đệ quy xuống):
 *   expr   := term (('+' | '-') term)*
 *   term   := unary (('*' | '/') unary)*
 *   unary  := '-' unary | '+' unary | atom
 *   atom   := số | biến | hàm '(' expr (',' expr)* ')' | '(' expr ')'
 * Chỉ cho: số thập phân (vd. 12, 0.5), biến trong danh sách cho phép, + - * / ( ) và hàm min/max/round/ceil/floor.
 * Không có chuỗi, dấu chấm truy cập thuộc tính, ngoặc vuông, gán… → mọi thứ khác là lỗi cú pháp.
 * Chia cho 0 (hoặc kết quả không hữu hạn) → giá trị null, không ném lỗi.
 */

export const FORMULA_MAX_LENGTH = 300;
const MAX_TOKENS = 200;
const MAX_DEPTH = 32;
const MAX_ARGS = 10;

export const FORMULA_FUNCTIONS = ['min', 'max', 'round', 'ceil', 'floor'] as const;
export type FormulaFn = (typeof FORMULA_FUNCTIONS)[number];
const isFn = (s: string): s is FormulaFn => (FORMULA_FUNCTIONS as readonly string[]).includes(s);

export type FormulaErrorCode = 'empty' | 'too-long' | 'bad-char' | 'bad-number' | 'unknown-var' | 'unknown-fn' | 'syntax' | 'too-deep' | 'arity' | 'cycle';
export type FormulaError = { code: FormulaErrorCode; message: string; at?: number };

export type Ast =
  | { t: 'num'; v: number }
  | { t: 'var'; name: string }
  | { t: 'neg'; a: Ast }
  | { t: 'bin'; op: '+' | '-' | '*' | '/'; a: Ast; b: Ast }
  | { t: 'fn'; name: FormulaFn; args: Ast[] };

type Tok = { k: 'num'; v: number; at: number } | { k: 'id'; v: string; at: number } | { k: 'op'; v: string; at: number };

const err = (code: FormulaErrorCode, message: string, at?: number): FormulaError => ({ code, message, at });

export function tokenize(src: string): Tok[] | FormulaError {
  if (typeof src !== 'string') return err('syntax', 'Công thức phải là chữ.');
  if (src.length > FORMULA_MAX_LENGTH) return err('too-long', `Công thức tối đa ${FORMULA_MAX_LENGTH} ký tự.`);
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
    if (c >= '0' && c <= '9') {
      const m = /^\d+(\.\d+)?/.exec(src.slice(i))!;
      const after = src[i + m[0].length];
      if (after !== undefined && /[0-9A-Za-z_.]/.test(after)) return err('bad-number', `Số không hợp lệ ở vị trí ${i + 1}.`, i);
      const v = Number(m[0]);
      if (!Number.isFinite(v)) return err('bad-number', `Số quá lớn ở vị trí ${i + 1}.`, i);
      out.push({ k: 'num', v, at: i });
      i += m[0].length;
    } else if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      if (m[0].length > 40) return err('syntax', `Tên quá dài ở vị trí ${i + 1}.`, i);
      out.push({ k: 'id', v: m[0], at: i });
      i += m[0].length;
    } else if ('+-*/(),'.includes(c)) {
      out.push({ k: 'op', v: c, at: i });
      i++;
    } else {
      return err('bad-char', `Ký tự "${c}" không được dùng (vị trí ${i + 1}). Chỉ dùng số, tên biến, + - * / ( ) và min, max, round, ceil, floor.`, i);
    }
    if (out.length > MAX_TOKENS) return err('too-long', 'Công thức quá dài.');
  }
  return out;
}

export type Parsed = { ok: true; ast: Ast; refs: string[] } | { ok: false; error: FormulaError };

/** Phân tích công thức; `vars` = danh sách tên biến được phép (so khớp chính xác, có phân biệt hoa thường). */
export function parseFormula(src: string, vars: readonly string[]): Parsed {
  const toks = tokenize(src);
  if (!Array.isArray(toks)) return { ok: false, error: toks };
  if (!toks.length) return { ok: false, error: err('empty', 'Công thức đang trống.') };
  const allowed = new Set(vars);
  const refs = new Set<string>();
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => { const t = toks[p]; return !!t && t.k === 'op' && t.v === v; };
  const where = () => (toks[p] ? `vị trí ${toks[p].at + 1}` : 'cuối công thức');

  class Fail { e: FormulaError; constructor(e: FormulaError) { this.e = e; } }
  const fail = (code: FormulaErrorCode, m: string): never => { throw new Fail(err(code, m, toks[p]?.at)); };

  const expr = (d: number): Ast => {
    if (d > MAX_DEPTH) fail('too-deep', 'Công thức lồng quá nhiều tầng.');
    let a = term(d);
    while (isOp('+') || isOp('-')) { const op = toks[p++].v as '+' | '-'; a = { t: 'bin', op, a, b: term(d) }; }
    return a;
  };
  const term = (d: number): Ast => {
    let a = unary(d);
    while (isOp('*') || isOp('/')) { const op = toks[p++].v as '*' | '/'; a = { t: 'bin', op, a, b: unary(d) }; }
    return a;
  };
  const unary = (d: number): Ast => {
    if (d > MAX_DEPTH) fail('too-deep', 'Công thức lồng quá nhiều tầng.');
    if (isOp('-')) { p++; return { t: 'neg', a: unary(d + 1) }; }
    if (isOp('+')) { p++; return unary(d + 1); }
    return atom(d);
  };
  const atom = (d: number): Ast => {
    const t = peek();
    if (!t) return fail('syntax', 'Công thức kết thúc giữa chừng.');
    if (t.k === 'num') { p++; return { t: 'num', v: t.v }; }
    if (t.k === 'id') {
      p++;
      if (isOp('(')) {
        if (!isFn(t.v)) return fail('unknown-fn', `Hàm "${t.v}" không được hỗ trợ (chỉ min, max, round, ceil, floor).`);
        p++;
        const args: Ast[] = [];
        if (!isOp(')')) {
          args.push(expr(d + 1));
          while (isOp(',')) { p++; args.push(expr(d + 1)); if (args.length > MAX_ARGS) fail('arity', `Hàm ${t.v} nhận tối đa ${MAX_ARGS} giá trị.`); }
        }
        if (!isOp(')')) return fail('syntax', `Thiếu dấu ")" ở ${where()}.`);
        p++;
        const one = t.v === 'round' || t.v === 'ceil' || t.v === 'floor';
        if (one ? args.length !== 1 : args.length < 1) fail('arity', one ? `Hàm ${t.v} nhận đúng 1 giá trị.` : `Hàm ${t.v} cần ít nhất 1 giá trị.`);
        return { t: 'fn', name: t.v, args };
      }
      if (!allowed.has(t.v)) return fail(isFn(t.v) ? 'syntax' : 'unknown-var', isFn(t.v) ? `Hàm ${t.v} cần dấu ngoặc.` : `Biến "${t.v}" không có trong danh sách cho phép.`);
      refs.add(t.v);
      return { t: 'var', name: t.v };
    }
    if (t.v === '(') {
      p++;
      const a = expr(d + 1);
      if (!isOp(')')) return fail('syntax', `Thiếu dấu ")" ở ${where()}.`);
      p++;
      return a;
    }
    return fail('syntax', `Không mong đợi "${t.v}" ở ${where()}.`);
  };

  try {
    const ast = expr(0);
    if (p < toks.length) return { ok: false, error: err('syntax', `Thừa "${toks[p].v}" ở ${where()}.`, toks[p].at) };
    return { ok: true, ast, refs: [...refs] };
  } catch (e) {
    if (e instanceof Fail) return { ok: false, error: e.e };
    throw e;
  }
}

/** Tính giá trị. Biến lấy bằng Map (không đọc thuộc tính object → không chạm prototype). null = chia 0 / thiếu biến / không hữu hạn. */
export function evalAst(ast: Ast, env: ReadonlyMap<string, number | null>): number | null {
  switch (ast.t) {
    case 'num': return ast.v;
    case 'var': { const v = env.get(ast.name); return typeof v === 'number' && Number.isFinite(v) ? v : null; }
    case 'neg': { const a = evalAst(ast.a, env); return a === null ? null : -a; }
    case 'bin': {
      const a = evalAst(ast.a, env), b = evalAst(ast.b, env);
      if (a === null || b === null) return null;
      let r: number;
      if (ast.op === '+') r = a + b;
      else if (ast.op === '-') r = a - b;
      else if (ast.op === '*') r = a * b;
      else { if (b === 0) return null; r = a / b; }
      return Number.isFinite(r) ? r : null;
    }
    case 'fn': {
      const xs = ast.args.map(x => evalAst(x, env));
      if (xs.some(x => x === null)) return null;
      const n = xs as number[];
      if (ast.name === 'min') return Math.min(...n);
      if (ast.name === 'max') return Math.max(...n);
      if (ast.name === 'round') return Math.round(n[0]);
      if (ast.name === 'ceil') return Math.ceil(n[0]);
      return Math.floor(n[0]);
    }
  }
}

export type Evaluated = { ok: true; value: number | null } | { ok: false; error: FormulaError };

/** Phân tích + tính một công thức với các biến cho trước (biến cho phép = khoá của env). */
export function evaluate(src: string, env: Record<string, number | null> | ReadonlyMap<string, number | null>): Evaluated {
  const m = env instanceof Map ? env : new Map(Object.entries(env));
  const p = parseFormula(src, [...m.keys()]);
  if (!p.ok) return p;
  return { ok: true, value: evalAst(p.ast, m) };
}

/**
 * Tính một bộ công thức có tham chiếu lẫn nhau (vd. cpl = budget / leads, leads là công thức khác).
 * Tự sắp thứ tự theo phụ thuộc; tham chiếu vòng → lỗi 'cycle' cho các công thức trong vòng.
 */
export function evaluateSet(formulas: Record<string, string>, inputs: Record<string, number>): { values: Record<string, number | null>; errors: Record<string, FormulaError> } {
  const keys = Object.keys(formulas);
  const names = [...Object.keys(inputs), ...keys];
  const parsed = new Map<string, Ast>();
  const deps = new Map<string, string[]>();
  const errors: Record<string, FormulaError> = {};
  for (const k of keys) {
    const p = parseFormula(formulas[k], names.filter(n => n !== k));
    if (p.ok) { parsed.set(k, p.ast); deps.set(k, p.refs.filter(r => keys.includes(r))); }
    else errors[k] = p.error;
  }
  const env = new Map<string, number | null>(Object.entries(inputs).map(([k, v]) => [k, Number.isFinite(v) ? v : null]));
  const state = new Map<string, 1 | 2>(); // 1 = đang tính, 2 = xong
  const visit = (k: string, stack: string[]): boolean => {
    if (state.get(k) === 2) return true;
    if (state.get(k) === 1) {
      for (const x of stack.slice(stack.indexOf(k))) errors[x] = err('cycle', `Công thức tham chiếu vòng: ${[...stack.slice(stack.indexOf(k)), k].join(' → ')}.`);
      return false;
    }
    state.set(k, 1);
    let ok = !errors[k];
    for (const d of deps.get(k) || []) if (!visit(d, [...stack, k])) ok = false;
    state.set(k, 2);
    env.set(k, ok && !errors[k] && parsed.has(k) ? evalAst(parsed.get(k)!, env) : null);
    return ok && !errors[k];
  };
  for (const k of keys) visit(k, []);
  const values: Record<string, number | null> = {};
  for (const k of keys) values[k] = errors[k] ? null : (env.get(k) ?? null);
  return { values, errors };
}

const OP_WORD = { '+': '+', '-': '−', '*': '×', '/': '÷' } as const;
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2 } as const;
const FN_WORD: Record<FormulaFn, string> = { min: 'nhỏ nhất của', max: 'lớn nhất của', round: 'làm tròn', ceil: 'làm tròn lên', floor: 'làm tròn xuống' };

/** Diễn giải công thức bằng lời, vd. "Số buổi mỗi tháng × Số chỗ mỗi buổi". */
export function formulaToText(ast: Ast, label: (name: string) => string, parentPrec = 0): string {
  switch (ast.t) {
    case 'num': return ast.v.toLocaleString('vi-VN');
    case 'var': return label(ast.name);
    case 'neg': return `−${formulaToText(ast.a, label, 3)}`;
    case 'fn': return `${FN_WORD[ast.name]} (${ast.args.map(a => formulaToText(a, label)).join('; ')})`;
    case 'bin': {
      const pr = PREC[ast.op];
      const s = `${formulaToText(ast.a, label, pr)} ${OP_WORD[ast.op]} ${formulaToText(ast.b, label, pr + (ast.op === '-' || ast.op === '/' ? 1 : 0))}`;
      return pr < parentPrec ? `(${s})` : s;
    }
  }
}
