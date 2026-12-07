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
  const slotsOk = (slots) => {
    for (const [k, v] of Object.entries(slots)) {
      assert.match(k, /^[0-6][MA]$/);
      assert.ok(v.length > 0, 'leerer Slot ' + k);
      for (const id of v) assert.ok(ids.has(id), 'unbekannte ID ' + id);
    }
  };
  for (const [k, w] of Object.entries(s.weeks)) {
    assert.ok(Object.keys(w.slots).length > 0, 'leere Woche gespeichert ' + k);
    slotsOk(w.slots);
  }
  for (const t of s.templates) slotsOk(t.slots);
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
