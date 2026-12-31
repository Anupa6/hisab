// Money is stored as whole paisa (1 rupee = 100 paisa) so there are no floating point errors.

/** "1250.50" -> 125050. Returns null when the text is not a positive amount with at most 2 decimals. */
export function toPaisa(text) {
  const t = String(text ?? '').trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [r, p = ''] = t.split('.');
  const paisa = Number(r) * 100 + Number(p.padEnd(2, '0'));
  return Number.isSafeInteger(paisa) && paisa > 0 && paisa <= 100_000_000_00 ? paisa : null;
}

/** 12345678 -> "Rs 1,23,456.78" (Nepali/Indian digit grouping: last three digits, then pairs). */
export function formatNPR(paisa) {
  const neg = paisa < 0, abs = Math.abs(paisa);
  let rupees = String(Math.floor(abs / 100));
  if (rupees.length > 3) {
    const head = rupees.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    rupees = head + ',' + rupees.slice(-3);
  }
  return (neg ? '-' : '') + 'Rs ' + rupees + '.' + String(abs % 100).padStart(2, '0');
}
