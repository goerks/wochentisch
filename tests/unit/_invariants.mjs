// Invarianten des Zustands (Architektur 4.1), nach jeder Store-Operation geprüft.
import assert from 'node:assert/strict';

export function checkInvariants(s) {
  const nums = [];
  for (const d of s.dishes) if (d.card !== null) nums.push(d.card);
  nums.push(...s.blanks, ...s.retired);
  assert.equal(new Set(nums).size, nums.length, 'Nummer mehrfach vergeben: ' + JSON.stringify(nums.sort((a, b) => a - b)));
  for (const n of nums) assert.ok(Number.isInteger(n) && n >= 0 && n <= 239, 'Nummer ausserhalb: ' + n);
  const ids = new Set(s.dishes.map((d) => d.id));
  assert.equal(ids.size, s.dishes.length, 'doppelte Gericht-ID');
  for (const [k, day] of Object.entries(s.meals)) {
    assert.match(k, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Object.keys(day).length > 0, 'leerer Tag gespeichert ' + k);
    for (const [m, v] of Object.entries(day)) {
      assert.ok(m === 'M' || m === 'A', 'Mahlzeit ' + m);
      assert.ok(v.length > 0, 'leere Mahlzeit ' + k + m);
      for (const id of v) assert.ok(ids.has(id), 'unbekannte ID ' + id);
    }
  }
  for (const t of s.templates) {
    assert.equal(t.meals.length, 14, 'Vorlage mit 14 Positionen');
    for (const v of t.meals) for (const id of v) assert.ok(ids.has(id), 'unbekannte ID in Vorlage ' + id);
  }
  assert.deepEqual([...s.blanks], [...s.blanks].sort((a, b) => a - b), 'blanks nicht aufsteigend');
}

export class FakeStorage {
  constructor(init = {}) {
    this.m = new Map(Object.entries(init));
    this.failSet = null;
    this.failGet = false;
    this.writes = 0;
  }
  getItem(k) {
    if (this.failGet) throw new Error('gesperrt');
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    if (this.failSet) throw this.failSet;
    this.writes++;
    this.m.set(k, String(v));
  }
  removeItem(k) {
    this.m.delete(k);
  }
  keys() {
    return [...this.m.keys()];
  }
}
