const KEY = 'hisab.v1';

/** Read saved data, ignoring anything that does not look right. */
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    const people = Array.isArray(d?.people) ? d.people.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string') : [];
    const ids = new Set(people.map(p => p.id));
    const expenses = Array.isArray(d?.expenses) ? d.expenses.filter(e => e && typeof e.id === 'string' && typeof e.what === 'string'
      && Number.isSafeInteger(e.amount) && e.amount > 0 && ids.has(e.paidBy)
      && Array.isArray(e.splitAmong) && e.splitAmong.length > 0 && e.splitAmong.every(id => ids.has(id))) : [];
    return { people, expenses };
  } catch { return { people: [], expenses: [] }; }
}

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep working in memory */ }
}
