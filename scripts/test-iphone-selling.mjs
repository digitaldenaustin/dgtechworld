import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  conditions,
  capacities,
  visibleRanges,
  finalPrice,
  bounds,
  toCSV,
  fromCSV,
  validate,
  newRow,
} from "../lib/selling.ts";
const dir = "supabase/migrations/";
const sql = readFileSync(
  dir + readdirSync(dir).find((p) => p.endsWith("_iphone_selling_catalog.sql")),
  "utf8",
);
const [specs, b] = sql
  .split("values ('iphone',")[1]
  .split("'")
  .filter((x) => x.startsWith("{"))
  .map((x) => JSON.parse(x));
const bases = [
  70, 80, 125, 135, 70, 125, 135, 165, 185, 180, 200, 250, 280, 200, 280, 320,
  350, 400, 350, 380, 400, 500, 550, 700, 750, 1343,
];
assert.deepEqual(
  b.rows.map((x) => x.base),
  bases.map((x) => 100 * x),
);
const groups = [
  "123",
  "123",
  "1234",
  "1234",
  "012",
  "123",
  "123",
  "1234",
  "1234",
  "123",
  "123",
  "1234",
  "234",
  "123",
  "123",
  "123",
  "1234",
  "234",
  "23",
  "23",
  "234",
  "234",
  "2345",
  "2345",
  "2345",
  "2345",
];
assert.equal(validate(b, specs), "");
for (const [i, r] of b.rows.entries()) {
  assert.deepEqual(
    r.caps,
    [...groups[i]].map((n) => capacities[n]),
  );
  conditions.forEach((c, j) =>
    capacities.forEach((s, k) =>
      assert.equal(
        finalPrice(r, b.rules, c, s),
        groups[i].includes(String(k))
          ? (bases[i] + [0, 20, 35, 50][j] + [0, 0, 30, 60, 90, 150][k]) * 100
          : null,
      ),
    ),
  );
}
const r = b.rows[8];
assert.deepEqual(
  conditions.map((c, j) => finalPrice(r, b.rules, c, r.caps[j])),
  [18500, 23500, 28000, 32500],
);
assert.deepEqual(bounds(r, b.rules), {
  model: "iPhone 14 Pro Max",
  minimum_cents: 18500,
  maximum_cents: 32500,
});
b.rules.Premium += 1000;
assert.equal(bounds(r, b.rules).maximum_cents, 33500);
r.over.Premium = 6500;
assert.equal(bounds(r, b.rules).maximum_cents, 34000);
r.min = 18000;
r.max = 35000;
assert.equal(bounds(r, b.rules).maximum_cents, 35000);
assert.equal(bounds(r, b.rules).minimum_cents, 18000);
r.active = false;
assert.equal(visibleRanges(b).length, 25);
b.rows.push(newRow("iPhone Unverified", 12345, specs));
assert.deepEqual(fromCSV(toCSV(b), b, specs), b);
assert.throws(() => fromCSV(toCSV(b).replace("N/A", "100"), b, specs));
assert.throws(() =>
  fromCSV(toCSV(b).replace("iPhone 13 mini", "iPhone 13"), b, specs),
);
b.rows.at(-1).active = true;
assert.ok(validate(b, specs));
console.log(
  "Passed 26 base prices, 624 configurations, examples, range edits, status, draft and CSV validation.",
);
