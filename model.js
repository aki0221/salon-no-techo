/* Shared rules for the owner and customer demo views. */
(function (root) {
  "use strict";
  const today = "2026-06-16";
  const guest = "体験 花子";
  const services = {
    cut: { name: "カット", minutes: 60, price: 4400 },
    color: { name: "カラーとカット", minutes: 120, price: 9900 },
    perm: { name: "パーマ", minutes: 150, price: 12100 },
  };
  const goods = [
    {
      name: "カラー剤 7番",
      unit: "本",
      pack: 6,
      price: 680,
      low: 2,
      supplier: "みどり美容商会",
    },
    {
      name: "ニトリル手袋",
      unit: "箱",
      pack: 2,
      price: 1200,
      low: 1,
      supplier: "みどり美容商会",
    },
    {
      name: "店販シャンプー",
      unit: "本",
      pack: 4,
      price: 1100,
      low: 2,
      supplier: "花野ヘアケア",
    },
  ];
  const yen = (n) => "¥" + n.toLocaleString("ja-JP");
  const time = (n) =>
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0");
  const id = () => crypto.randomUUID();
  function dateAt(day, delta = 0) {
    const d = new Date(day + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  }
  function seed() {
    return {
      bookings: [
        {
          id: "b1",
          day: today,
          start: 540,
          service: "cut",
          name: "小林 直子",
          paid: "現金",
          amount: 4400,
          source: "電話",
        },
        {
          id: "b2",
          day: today,
          start: 600,
          service: "color",
          name: "山田 花子",
          source: "店頭",
        },
        {
          id: "b3",
          day: today,
          start: 840,
          service: "color",
          name: "佐藤 美和",
          source: "LINE体験",
        },
      ],
      lunchByDay: {},
      breaks: [{ id: "p1", day: today, start: 1020, end: 1050, name: "私用" }],
      stock: [2, 1, 5],
      orders: [
        {
          id: "o1",
          product: 1,
          quantity: 2,
          received: 0,
          arrived: false,
          billed: null,
          settled: false,
        },
      ],
      expenses: {},
      closing: {},
      chores: {},
      visits: [
        {
          name: "山田 花子",
          day: "2026-04-28",
          service: "color",
          memo: "7番のブラウン、肩につく長さ",
        },
        {
          name: "佐藤 美和",
          day: "2026-05-12",
          service: "color",
          memo: "前髪は長め",
        },
        {
          name: "高橋 由美",
          day: "2026-05-05",
          service: "cut",
          memo: "毛先を整える",
          consent: true,
          due: today,
        },
      ],
    };
  }
  const finish = (b) => b.start + services[b.service].minutes + (b.delay || 0);
  function lunchFor(s, day) {
    const start = s.lunchByDay?.[day] ?? 720;
    return { id: "lunch", start, end: start + 60, name: "昼休み" };
  }
  function blocks(s, day, skip) {
    const lunch = lunchFor(s, day);
    return [
      lunch,
      ...s.breaks.filter((b) => b.day === day),
      ...s.bookings
        .filter((b) => b.day === day && b.id !== skip)
        .map((b) => ({ ...b, end: finish(b) })),
    ];
  }
  function free(s, day, start, end, skip) {
    return (
      day >= today &&
      start >= 540 &&
      end <= 1080 &&
      end > start &&
      !blocks(s, day, skip).some((b) => start < b.end && end > b.start)
    );
  }
  function slots(s, day, service, skip) {
    const found = [];
    for (let start = 540; start < 1080; start += 30) {
      if (free(s, day, start, start + services[service].minutes, skip))
        found.push(start);
    }
    return found;
  }
  function delay(s, bid) {
    const b = s.bookings.find((b) => b.id === bid);
    if (!b || b.paid) throw Error("施術中の予約を選んでください。");
    const end = finish(b) + 15,
      lunch = lunchFor(s, b.day);
    if (end > 1080) throw Error("閉店時間を過ぎます。予定を調整してください。");
    const moveLunch = b.start < lunch.end && end > lunch.start;
    const blockedEnd = moveLunch ? end + 60 : end;
    const conflict = blocks(s, b.day, b.id).find(
      (x) => x.id !== "lunch" && b.start < x.end && blockedEnd > x.start,
    );
    if (conflict || blockedEnd > 1080)
      throw Error(
        (conflict
          ? conflict.name + " の予定と重なります。"
          : "閉店時間を過ぎます。") + "予約帳で調整してから記録してください。",
      );
    if (moveLunch) (s.lunchByDay ??= {})[b.day] = end;
    b.delay = (b.delay || 0) + 15;
  }
  function book(s, { day, start, service, name, source, edit }) {
    const prev = edit && s.bookings.find((b) => b.id === edit);
    if (edit && (!prev || prev.paid)) throw Error("この予約は変更できません。");
    if (
      !name.trim() ||
      !services[service] ||
      !slots(s, day, service, edit).includes(start)
    )
      throw Error("この枠は予約できません。空き時間を選び直してください。");
    const row = {
      id: edit || id(),
      day,
      start,
      service,
      name: name.trim(),
      source,
      delay: 0,
    };
    if (prev) Object.assign(prev, row);
    else s.bookings.push(row);
    return row.id;
  }
  function pay(s, bid, method, retail, consent) {
    const b = s.bookings.find((b) => b.id === bid);
    if (!b || b.paid)
      throw Error("会計状況が変わりました。予約帳を確認してください。");
    if (retail && s.stock[2] < 1)
      throw Error("店販シャンプーの在庫がありません。");
    b.amount = services[b.service].price + (retail ? 2200 : 0);
    b.paid = method;
    b.retail = retail;
    if (retail) s.stock[2]--;
    s.visits.push({
      name: b.name,
      day: b.day,
      service: b.service,
      memo: "",
      consent,
      due: dateAt(b.day, 42),
    });
    delete s.closing[b.day];
  }
  function order(s, i) {
    if (s.orders.some((o) => o.product === i && o.received < o.quantity))
      throw Error("この品はすでに注文済みです。");
    s.orders.push({
      id: id(),
      product: i,
      quantity: goods[i].pack,
      received: 0,
      arrived: false,
      billed: null,
      settled: false,
    });
  }
  function receive(s, oid, count) {
    const o = s.orders.find((o) => o.id === oid);
    if (
      !o ||
      !o.arrived ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > o.quantity - o.received
    )
      throw Error("届いた数量を確認してください。");
    o.received += count;
    s.stock[o.product] += count;
    o.arrived = false;
  }
  function cash(s, day) {
    return (
      20000 +
      s.bookings
        .filter((b) => b.day === day && b.paid === "現金")
        .reduce((n, b) => n + b.amount, 0) -
      (s.expenses[day] || []).reduce((n, e) => n + e.amount, 0)
    );
  }
  function leads(s, day) {
    const latest = new Map();
    for (const v of [...s.visits].sort((a, b) => a.day.localeCompare(b.day)))
      latest.set(v.name, v);
    return [...latest.values()].filter(
      (v) =>
        v.consent &&
        v.due <= day &&
        !v.sent &&
        !s.bookings.some((b) => b.name === v.name && !b.paid && b.day >= day),
    );
  }
  const api = {
    today,
    guest,
    services,
    goods,
    yen,
    time,
    dateAt,
    id,
    seed,
    finish,
    lunchFor,
    delay,
    slots,
    book,
    free,
    pay,
    order,
    receive,
    cash,
    leads,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Salon = api;
})(globalThis);
