export type DynamicModuleType =
  | 'EXAMINATIONS'
  | 'FEES'
  | 'HR_PAYROLL'
  | 'STUDENT_PROGRESS'
  | 'CUSTOM';

export type DynamicCalculationType = 'INPUT' | 'FIXED' | 'PERCENTAGE' | 'FORMULA';

export interface DynamicParameterDef {
  id: string;
  key: string;
  label: string;
  module: DynamicModuleType;
  inputType: 'NUMBER' | 'PERCENTAGE' | 'CURRENCY';
  calculationType: DynamicCalculationType;
  defaultValue: number;
  formula?: string | null;
  weightage?: number | null;
  sortOrder: number;
  isActive: boolean;
}

/**
 * Safe recursive-descent math formula evaluator (no eval / Function).
 * Supports +, -, *, /, %, parentheses, numbers, and variable identifiers.
 */
export function evaluateFormula(
  expression: string,
  variables: Record<string, number>,
): number {
  const tokens: Array<{ type: 'num' | 'id' | 'op'; value: string }> = [];
  let i = 0;
  const src = expression.trim();
  while (i < src.length) {
    const ch = src[i]!;
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < src.length && /[0-9.]/.test(src[i]!)) {
        numStr += src[i];
        i += 1;
      }
      tokens.push({ type: 'num', value: numStr });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let idStr = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i]!)) {
        idStr += src[i];
        i += 1;
      }
      tokens.push({ type: 'id', value: idStr });
      continue;
    }
    if ('+-*/%()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    throw new Error(`Unsupported character "${ch}" in formula`);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume()!.value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseFactor();
    while (
      peek()?.type === 'op' &&
      (peek()!.value === '*' || peek()!.value === '/' || peek()!.value === '%')
    ) {
      const op = consume()!.value;
      const right = parseFactor();
      if (op === '*') left *= right;
      else if (op === '/') left = right === 0 ? 0 : left / right;
      else left = right === 0 ? 0 : left % right;
    }
    return left;
  }

  function parseFactor(): number {
    const t = peek();
    if (!t) return 0;
    if (t.type === 'op' && t.value === '-') {
      consume();
      return -parseFactor();
    }
    if (t.type === 'op' && t.value === '+') {
      consume();
      return parseFactor();
    }
    if (t.type === 'op' && t.value === '(') {
      consume();
      const val = parseExpression();
      if (peek()?.type === 'op' && peek()!.value === ')') {
        consume();
      }
      return val;
    }
    if (t.type === 'num') {
      consume();
      const n = Number(t.value);
      return Number.isFinite(n) ? n : 0;
    }
    if (t.type === 'id') {
      consume();
      const val = variables[t.value];
      return typeof val === 'number' && Number.isFinite(val) ? val : 0;
    }
    return 0;
  }

  const result = parseExpression();
  return Number.isFinite(result) ? Math.round(result * 100) / 100 : 0;
}

export interface DynamicCalculationResult {
  values: Record<string, number>;
  breakdown: Array<{
    key: string;
    label: string;
    calculationType: DynamicCalculationType;
    computedValue: number;
  }>;
  total: number;
}

export function computeDynamicParameters(
  parameters: DynamicParameterDef[],
  inputs: Record<string, number>,
): DynamicCalculationResult {
  const ordered = [...parameters]
    .filter((p) => p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const values: Record<string, number> = { ...inputs };
  const breakdown: DynamicCalculationResult['breakdown'] = [];
  let total = 0;

  for (const param of ordered) {
    let val = 0;
    if (param.calculationType === 'INPUT') {
      val = typeof inputs[param.key] === 'number' ? inputs[param.key]! : param.defaultValue;
    } else if (param.calculationType === 'FIXED') {
      val = param.defaultValue;
    } else if (param.calculationType === 'PERCENTAGE') {
      const base =
        param.formula && param.formula.trim().length > 0
          ? evaluateFormula(param.formula, values)
          : total;
      const pct = param.weightage ?? param.defaultValue;
      val = Math.round(((base * pct) / 100) * 100) / 100;
    } else if (param.calculationType === 'FORMULA') {
      val = param.formula ? evaluateFormula(param.formula, values) : param.defaultValue;
    }
    values[param.key] = val;
    breakdown.push({
      key: param.key,
      label: param.label,
      calculationType: param.calculationType,
      computedValue: val,
    });
    if (param.calculationType !== 'FORMULA') {
      total = Math.round((total + val) * 100) / 100;
    } else {
      // If a formula is explicitly marked as total/net or is the last formula, reflect it;
      // otherwise add non-summary formulas.
      if (param.key.toLowerCase().includes('total') || param.key.toLowerCase().includes('net')) {
        total = val;
      } else {
        total = Math.round((total + val) * 100) / 100;
      }
    }
  }

  return { values, breakdown, total };
}
