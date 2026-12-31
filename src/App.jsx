import { useEffect, useMemo, useState } from 'react';
import { toPaisa, formatNPR } from './money.js';
import { balances, settle } from './split.js';
import { load, save } from './storage.js';

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const COLORS = ['#2dd4bf', '#f472b6', '#a78bfa', '#67e8f9', '#f9a8d4', '#c4b5fd'];

export default function App() {
  const [{ people, expenses }, setData] = useState(load);
  const [name, setName] = useState('');
  const [what, setWhat] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [among, setAmong] = useState(null); // null = everyone
  const [msg, setMsg] = useState('');

  useEffect(() => save({ people, expenses }), [people, expenses]);

  const nameOf = id => people.find(p => p.id === id)?.name ?? '?';
  const color = id => COLORS[Math.max(0, people.findIndex(p => p.id === id)) % COLORS.length];
  const bal = useMemo(() => balances(people, expenses), [people, expenses]);
  const payments = useMemo(() => settle(bal), [bal]);
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const payer = people.some(p => p.id === paidBy) ? paidBy : people[0]?.id ?? '';
  const chosen = among ? among.filter(id => people.some(p => p.id === id)) : people.map(p => p.id);

  function addPerson(e) {
    e.preventDefault();
    const n = name.trim().slice(0, 20);
    if (!n) return;
    if (people.some(p => p.name.toLowerCase() === n.toLowerCase())) return setMsg(`${n} is already in the group.`);
    setData(d => ({ ...d, people: [...d.people, { id: uid(), name: n }] }));
    setName(''); setMsg('');
  }
  function removePerson(id) {
    if (expenses.some(e => e.paidBy === id || e.splitAmong.includes(id))) return setMsg(`${nameOf(id)} is in some expenses, so they cannot be removed. Delete those expenses first.`);
    setData(d => ({ ...d, people: d.people.filter(p => p.id !== id) })); setMsg('');
  }
  function addExpense(e) {
    e.preventDefault();
    const paisa = toPaisa(amount);
    if (people.length < 2) return setMsg('Add at least two people first.');
    if (!what.trim()) return setMsg('What was it for?');
    if (paisa === null) return setMsg('Enter an amount like 1250 or 1250.50.');
    if (!chosen.length) return setMsg('Pick at least one person to share it with.');
    setData(d => ({ ...d, expenses: [...d.expenses, { id: uid(), what: what.trim().slice(0, 40), amount: paisa, paidBy: payer, splitAmong: chosen, at: Date.now() }] }));
    setWhat(''); setAmount(''); setAmong(null); setMsg('');
  }
  const removeExpense = id => setData(d => ({ ...d, expenses: d.expenses.filter(x => x.id !== id) }));
  function reset() { if (confirm('Delete everyone and every expense? This cannot be undone.')) { setData({ people: [], expenses: [] }); setMsg(''); } }
  async function copySummary() {
    const lines = ['Hisab summary', `Total spent: ${formatNPR(total)}`, ''];
    if (payments.length) { lines.push('Who pays whom:'); payments.forEach(p => lines.push(`- ${nameOf(p.from)} pays ${nameOf(p.to)} ${formatNPR(p.amount)}`)); } else lines.push('Everyone is settled up.');
    try { await navigator.clipboard.writeText(lines.join('\n')); setMsg('Copied. Paste it into your group chat.'); } catch { setMsg('Could not copy. Select the text and copy it yourself.'); }
  }
  const toggle = id => setAmong(chosen.includes(id) ? chosen.filter(x => x !== id) : [...chosen, id]);

  return (
    <main>
      <header>
        <h1>Hisab <span>हिसाब</span></h1>
        <p>Split shared costs between roommates and see exactly who pays whom, in Nepali rupees.</p>
      </header>

      <section className="card">
        <h2>1 · Who is in the group?</h2>
        <form className="row" onSubmit={addPerson}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Name, e.g. Sita" maxLength={20} aria-label="Person name" />
          <button>Add person</button>
        </form>
        <ul className="chips">
          {people.map(p => (
            <li key={p.id} style={{ borderColor: color(p.id) }}>
              <i style={{ background: color(p.id) }} />{p.name}
              <button className="x" onClick={() => removePerson(p.id)} aria-label={`Remove ${p.name}`}>×</button>
            </li>
          ))}
          {!people.length && <li className="hint">Add at least two people to begin.</li>}
        </ul>
      </section>

      <section className="card">
        <h2>2 · Add an expense</h2>
        <form className="grid" onSubmit={addExpense}>
          <input value={what} onChange={e => setWhat(e.target.value)} placeholder="What for? e.g. Rent, momo night" maxLength={40} aria-label="What was it for" />
          <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount (Rs)" inputMode="decimal" aria-label="Amount in rupees" />
          <label>Paid by
            <select value={payer} onChange={e => setPaidBy(e.target.value)} disabled={!people.length}>
              {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Shared between</legend>
            {people.map(p => (
              <label key={p.id} className="check"><input type="checkbox" checked={chosen.includes(p.id)} onChange={() => toggle(p.id)} />{p.name}</label>
            ))}
          </fieldset>
          <button className="primary">Add expense</button>
        </form>
      </section>

      {msg && <p className="msg" role="status">{msg}</p>}

      <section className="card">
        <h2>3 · Expenses <small>total {formatNPR(total)}</small></h2>
        {expenses.length ? (
          <ul className="list">
            {[...expenses].reverse().map(e => (
              <li key={e.id}>
                <div><b>{e.what}</b><span>{nameOf(e.paidBy)} paid · split {e.splitAmong.length === people.length ? 'with everyone' : e.splitAmong.map(nameOf).join(', ')}</span></div>
                <strong>{formatNPR(e.amount)}</strong>
                <button className="x" onClick={() => removeExpense(e.id)} aria-label={`Delete ${e.what}`}>×</button>
              </li>
            ))}
          </ul>
        ) : <p className="hint">No expenses yet.</p>}
      </section>

      <section className="card">
        <h2>4 · Who owes what</h2>
        <ul className="bal">
          {people.map(p => (
            <li key={p.id}><i style={{ background: color(p.id) }} />{p.name}
              <strong className={bal[p.id] > 0 ? 'plus' : bal[p.id] < 0 ? 'minus' : ''}>{bal[p.id] > 0 ? 'gets back ' : bal[p.id] < 0 ? 'owes ' : 'is even '}{bal[p.id] ? formatNPR(Math.abs(bal[p.id])) : ''}</strong>
            </li>
          ))}
        </ul>
        <h3>Settle up</h3>
        {payments.length ? (
          <ul className="pay">{payments.map((p, i) => <li key={i}><b style={{ color: color(p.from) }}>{nameOf(p.from)}</b> pays <b style={{ color: color(p.to) }}>{nameOf(p.to)}</b> <strong>{formatNPR(p.amount)}</strong></li>)}</ul>
        ) : <p className="hint">{expenses.length ? 'Everyone is settled up. 🎉' : 'Add an expense to see payments.'}</p>}
        <div className="row end">
          <button onClick={copySummary} disabled={!expenses.length}>Copy summary</button>
          <button className="danger" onClick={reset} disabled={!people.length && !expenses.length}>Reset everything</button>
        </div>
      </section>

      <footer>Saved only in this browser. Amounts are kept in paisa, so splits are always exact.</footer>
    </main>
  );
}
