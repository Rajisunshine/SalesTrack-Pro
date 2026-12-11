/**
 * Round a floating-point number to 4 decimal places to avoid IEEE 754 noise
 * (e.g., 0.1 + 0.2 -> 0.3) while preserving decimal precision.
 */
export function roundNumeric(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 10000) / 10000;
}

/**
 * Validate and parse a numeric input string (supports positive, negative, zero, and decimals).
 */
export function parseNumericInput(rawValue) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return { valid: false, value: 0, error: 'Please enter a number.' };
  }
  const trimmed = String(rawValue).trim();
  if (trimmed === '') {
    return { valid: false, value: 0, error: 'Please enter a number.' };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { valid: false, value: 0, error: 'Invalid number entered.' };
  }
  return { valid: true, value: parsed, error: null };
}

/**
 * Add a positive, negative, or zero adjustment to an existing numeric value.
 */
export function applyNumericAdjustment(currentValue, delta) {
  const base = Number.isFinite(Number(currentValue)) ? Number(currentValue) : 0;
  const change = Number.isFinite(Number(delta)) ? Number(delta) : 0;
  return roundNumeric(base + change);
}
