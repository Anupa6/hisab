import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPaisa, formatNPR } from '../src/money.js';
import { shares, balances, settle } from '../src/split.js';

test('toPaisa reads valid amounts', () => {
  assert.equal(toPaisa('1250.50'), 125050);
  assert.equal(toPaisa('1,000'), 100000);
  assert.equal(toPaisa('0.5'), 50);
  assert.equal(toPaisa(' 99 '), 9900);
});

test('toPaisa rejects bad amounts', () => {
  for (const bad of ['', 'abc', '-5', '0', '0.00', '1.234', '1e3', '12.', null, undefined]) assert.equal(toPaisa(bad), null, String(bad));
});

test('formatNPR uses Nepali digit grouping', () => {
  assert.equal(formatNPR(0), 'Rs 0.00');
  assert.equal(formatNPR(999), 'Rs 9.99');
  assert.equal(formatNPR(100000), 'Rs 1,000.00');
  assert.equal(formatNPR(12345678), 'Rs 1,23,456.78');
  assert.equal(formatNPR(123456700), 'Rs 12,34,567.00');
  assert.equal(formatNPR(-5050), '-Rs 50.50');
});

test('shares always add up exactly and differ by at most one paisa', () => {
  for (const amount of [1, 2, 100, 101, 9999, 1000003]) {
    for (const n of [1, 2, 3, 4, 7]) {
      const ids = Array.from({ length: n }, (_, i) => 'p' + i);
      for (const offset of [0, 1, 5]) {
        const s = Object.values(shares(amount, ids, offset));
        assert.equal(s.reduce((a, b) => a + b, 0), amount);
        assert.ok(Math.max(...s) - Math.min(...s) <= 1);
      }
    }
  }
});

test('balances sum to zero and the payer is credited', () => {
  const people = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const expenses = [
    { amount: 30000, paidBy: 'a', splitAmong: ['a', 'b', 'c'] },
    { amount: 10000, paidBy: 'b', splitAmong: ['b', 'c'] },
  ];
  const bal = balances(people, expenses);
  assert.equal(Object.values(bal).reduce((x, y) => x + y, 0), 0);
  assert.deepEqual(bal, { a: 20000, b: -5000, c: -15000 });
});

test('settle clears every balance using at most people-1 payments', () => {
  const bal = { a: 20000, b: -5000, c: -15000 };
  const pay = settle(bal);
  assert.ok(pay.length <= 2);
  const after = { ...bal };
  for (const p of pay) { after[p.from] += p.amount; after[p.to] -= p.amount; assert.ok(p.amount > 0); }
  assert.deepEqual(Object.values(after), [0, 0, 0]);
});

test('settle handles a random group and an already-even group', () => {
  assert.deepEqual(settle({ a: 0, b: 0 }), []);
  let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 200; round++) {
    const n = 2 + Math.floor(rnd() * 6), people = Array.from({ length: n }, (_, i) => ({ id: 'p' + i }));
    const expenses = Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => {
      const split = people.filter(() => rnd() < 0.6).map(p => p.id);
      return { amount: 1 + Math.floor(rnd() * 500000), paidBy: people[Math.floor(rnd() * n)].id, splitAmong: split.length ? split : [people[0].id] };
    });
    const bal = balances(people, expenses), pay = settle(bal), after = { ...bal };
    for (const p of pay) { after[p.from] += p.amount; after[p.to] -= p.amount; }
    assert.ok(Object.values(after).every(v => v === 0));
    assert.ok(pay.length <= n - 1);
  }
});
