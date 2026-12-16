const test = require("node:test");
const assert = require("node:assert/strict");
const {
  seed,
  today,
  dateAt,
  slots,
  book,
  pay,
  order,
  receive,
  cash,
  leads,
} = require("../site/model.js");

test("only full services fit between existing bookings, lunch and private time", () => {
  const s = seed();
  assert.deepEqual(slots(s, today, "cut"), [780, 960]);
  assert.deepEqual(slots(s, today, "perm"), []);
});
test("both booking channels use one slot, and a rejected move preserves its original", () => {
  const s = seed(),
    req = {
      day: today,
      start: 780,
      service: "cut",
      name: "体験 花子",
      source: "LINE体験",
    };
  const bid = book(s, req);
  assert.throws(() => book(s, { ...req, source: "電話" }));
  assert.throws(() => book(s, { ...req, edit: bid, start: 840 }));
  assert.equal(s.bookings.find((b) => b.id === bid).start, 780);
});
test("receipt and sale are linked, repeat checkout cannot double count", () => {
  const s = seed();
  pay(s, "b2", "現金", true, true);
  assert.equal(s.stock[2], 4);
  assert.throws(() => pay(s, "b2", "現金", true, true));
  assert.equal(cash(s, today), 20000 + 4400 + 9900 + 2200);
  s.expenses[today] = [{ amount: 1200 }];
  assert.equal(cash(s, today), 35300);
});
test("a parcel and a partial delivery have separate stock effects", () => {
  const s = seed();
  order(s, 0);
  const o = s.orders.at(-1);
  assert.throws(() => order(s, 0));
  s.stock[0] = 0;
  assert.throws(() => receive(s, o.id, 4));
  o.arrived = true;
  receive(s, o.id, 4);
  assert.equal(s.stock[0], 4);
  assert.equal(o.quantity - o.received, 2);
  o.billed = 6;
  assert.equal(o.billed - o.received, 2);
  assert.throws(() => receive(s, o.id, 4));
  o.arrived = true;
  receive(s, o.id, 2);
  assert.equal(s.stock[0], 6);
});
test("a future booking removes a consenting first-time customer from the reminder list", () => {
  const s = seed(),
    name = "高橋 由美";
  assert.deepEqual(
    leads(s, today).map((v) => v.name),
    [name],
  );
  book(s, {
    day: dateAt(today, 1),
    start: 540,
    service: "cut",
    name,
    source: "電話",
  });
  assert.deepEqual(leads(s, today), []);
});
test("a treatment overrun moves the entire lunch break, or names the conflicting booking without mutation", () => {
  const { delay, lunchFor } = require("../site/model.js");
  const s = seed();
  delay(s, "b2");
  assert.equal(lunchFor(s, today).start, 735);
  assert.equal(lunchFor(s, today).end, 795);
  assert.deepEqual(slots(s, today, "cut"), [960]);
  const occupied = seed();
  book(occupied, {
    day: today,
    start: 780,
    service: "cut",
    name: "体験客",
    source: "電話",
  });
  assert.throws(() => delay(occupied, "b2"), /体験客/);
  assert.equal(lunchFor(occupied, today).start, 720);
  assert.equal(occupied.bookings.find((b) => b.id === "b2").delay, undefined);
});
