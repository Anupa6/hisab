// Pure logic: who owes what. Everything here works in whole paisa.

/**
 * Split `amount` between `ids` as evenly as possible. The leftover paisa go one each to
 * the first people, starting at `offset` so the same person is not always the one who pays extra.
 */
export function shares(amount, ids, offset = 0) {
  const n = ids.length, base = Math.floor(amount / n), extra = amount - base * n, out = {};
  ids.forEach((id, i) => { out[id] = base + (((i - offset % n) + n) % n < extra ? 1 : 0); });
  return out;
}

/** Net balance per person in paisa: positive = is owed money, negative = owes money. */
export function balances(people, expenses) {
  const bal = Object.fromEntries(people.map(p => [p.id, 0]));
  expenses.forEach((e, k) => {
    bal[e.paidBy] += e.amount;
    const s = shares(e.amount, e.splitAmong, k);
    for (const id in s) bal[id] -= s[id];
  });
  return bal;
}

/**
 * Turn balances into payments: repeatedly the person who owes most pays the person who is owed most.
 * That settles everyone in at most (people - 1) payments. (The true minimum is a hard problem; this is the standard greedy answer.)
 */
export function settle(bal) {
  const debtors = [], creditors = [];
  for (const id in bal) {
    if (bal[id] < 0) debtors.push({ id, left: -bal[id] });
    else if (bal[id] > 0) creditors.push({ id, left: bal[id] });
  }
  const byLeft = (a, b) => b.left - a.left || a.id.localeCompare(b.id);
  const payments = [];
  while (debtors.length && creditors.length) {
    debtors.sort(byLeft); creditors.sort(byLeft);
    const d = debtors[0], c = creditors[0], amount = Math.min(d.left, c.left);
    payments.push({ from: d.id, to: c.id, amount });
    d.left -= amount; c.left -= amount;
    if (d.left === 0) debtors.shift();
    if (c.left === 0) creditors.shift();
  }
  return payments;
}
