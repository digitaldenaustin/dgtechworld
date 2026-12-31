// Pure checks for the admin's spoken-word reader and buying rule. Node 22.6+.
import assert from "node:assert/strict";
import { amount, parseSaid } from "../lib/speech.ts";
import { offerFrom } from "../lib/offer.ts";
const both = (t) => { const x = parseSaid(t); return `${x.cost ?? ""}/${x.price ?? ""}`; };
for (const [t, want] of [["Paid 200, sell for 320, battery 91%", "200/320"], ["I paid two hundred and fifty dollars, sell it for three twenty, 256GB", "250/320"], ["bought it for $1,200 asking 1,450 firm", "1200/1450"], ["paid 200, no, paid 180", "180/"], ["pagué 150 y vender en 240", "150/240"], ["256GB battery 91 percent unlocked", "/"], ["Compré por 90, pido 150 dólares", "90/150"]]) assert.equal(both(t), want, t);
const x = parseSaid("paid two hundred, sell for 320, 256GB, battery 91%, unlocked, small scratch");
assert.deepEqual([x.storage, x.battery, x.unlocked], ["256GB", "91%", true]);
assert.ok(!/200|320|paid/i.test(x.rest) && /small scratch/.test(x.rest), "buyers never see amounts");
assert.equal(parseSaid("not unlocked, locked to AT&T").unlocked, false);
assert.deepEqual([amount("$1,200.50"), amount(""), Number.isNaN(amount("abc"))], [120050, null, true]);
assert.deepEqual(offerFrom(43500), [22500, 31500]);
assert.deepEqual(offerFrom(26800), [12500, 16500]);
assert.equal(offerFrom(5000), null);
console.log("Desk checks passed");
