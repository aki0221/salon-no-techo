(function () {
  "use strict";
  const {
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
    pay,
    order,
    receive,
    cash,
    leads,
  } = Salon;
  const key = "salon-no-techo.demo.v1";
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const icons = {
    book: "M4 4h14a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2V4Zm0 12h16M8 4v12m3-7h5",
    home: "m3 10 9-7 9 7v10h-6v-7H9v7H3Z",
    calendar: "M4 6h16v15H4zM4 10h16M8 3v5m8-5v5",
    box: "m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 5 9-5m-9 5v9M7 5l10 5",
    wallet: "M3 7l13-4 2 4M3 7h18v13H3zM21 12h-6v4h6",
    people:
      "M16 20c0-5-2-7-6-7s-7 2-7 7m11-12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm3 5c3 0 5 3 5 6",
    phone:
      "M6 3l4 5-2 2c1 3 4 6 7 7l2-3 5 3c-1 4-3 5-6 4C9 19 4 14 2 7c0-2 1-3 4-4Z",
    cup: "M3 8h13v6a6 6 0 0 1-12 0zm13 1h2a3 3 0 0 1 0 6h-2M2 21h17M7 3v2m5-2v2",
    receipt: "M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm3 6h8m-8 4h6",
    arrow: "m9 5 7 7-7 7",
    back: "m15 5-7 7 7 7",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l4 2",
    qr: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h3v3h4v4h-4m-3-4v4",
    chat: "M3 4h18v13H9l-6 4Zm4 5h10m-10 4h6",
    store:
      "M3 10l2-6h14l2 6M3 10c1 3 4 3 6 0 2 3 4 3 6 0 2 3 5 3 6 0M5 13v7h14v-7",
    check: "m4 12 5 5L20 6",
    x: "m5 5 14 14M19 5 5 19",
    list: "M9 6h11M9 12h11M9 18h11M3 6h1m-1 6h1m-1 6h1",
    drop: "M12 3c-3 5-7 9-7 12a7 7 0 0 0 14 0c0-3-4-7-7-12Z",
    scissors:
      "M9 9 20 20M20 4 9 15M9 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-4-10v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
  };
  const ic = (k, cl = "") =>
    `<svg class="icon ${cl}" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`;
  const btn = (label, act, arg = "", style = "btn") =>
    `<button class="${style}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
  const arrow = ic("arrow", "chev");
  const tag = (s, c = "") => `<span class="tag ${c}">${esc(s)}</span>`;
  const blank = (t) => `<p class="blank">${t}</p>`;
  const fd = (day, long = false) =>
    new Intl.DateTimeFormat("ja-JP", {
      ...(long ? { year: "numeric" } : {}),
      month: "long",
      day: "numeric",
      weekday: "short",
      timeZone: "UTC",
    }).format(new Date(day + "T12:00:00Z"));
  const sections = {
    home: ["今日の店", "home"],
    schedule: ["予約帳", "calendar"],
    inventory: ["在庫と発注", "box"],
    accounts: ["会計と日締め", "wallet"],
    clients: ["お客様の手帖", "people"],
    chores: ["店のしごと", "list"],
  };
  let saving = false;
  let page = location.hash === "#customer" ? "customer" : "home",
    day = today,
    data,
    draft = {},
    inventoryTab = "stock",
    noticeTimer;
  const read = () => JSON.parse(localStorage.getItem(key) || "null") || seed();
  data = read();
  function toast(t) {
    $("#notice").textContent = t;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 3400);
  }
  const dialog = $("#sheet");
  function modal(title, html) {
    $("#dialog-body").innerHTML =
      `<header class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" data-act="dismiss" aria-label="閉じる">${ic("x")}</button></header>${html}`;
    if (!dialog.open) dialog.showModal();
  }
  function errorMsg(msg) {
    if (dialog.open) {
      let w = $("#dialog-error");
      if (!w) {
        w = document.createElement("p");
        w.id = "dialog-error";
        w.className = "warn";
        w.setAttribute("role", "alert");
        $("#dialog-body").append(w);
      }
      w.textContent = msg;
    } else toast(msg);
  }
  async function change(fn, msg, after) {
    if (saving) return;
    saving = true;
    const run = () => {
      const s = read();
      fn(s);
      localStorage.setItem(key, JSON.stringify(s));
      data = s;
    };
    try {
      if (navigator.locks) await navigator.locks.request(key, run);
      else run();
      dialog.close();
      render();
      if (after) after();
      if (msg) toast(msg);
    } catch (e) {
      errorMsg(e.message);
    } finally {
      saving = false;
    }
  }
  function goto(p) {
    page = p;
    day = today;
    dialog.close();
    history.replaceState(
      null,
      "",
      p === "customer" ? "#customer" : location.pathname + location.search,
    );
    render();
    window.scrollTo(0, 0);
  }
  function dayNav() {
    return `<div class="date-control"><button class="icon-btn" aria-label="前日" data-act="prev" ${day <= today ? "disabled" : ""}>${ic("back")}</button><span>${fd(day)}</span><button class="icon-btn" aria-label="翌日" data-act="next">${arrow}</button></div>`;
  }
  function header() {
    const title = page === "customer" ? "お客様の予約" : sections[page][0];
    return `<header class="top"><div><h1>${title}</h1><p class="date">${fd(day, true)}　<span class="demo">体験版</span></p></div><div class="top-actions">${btn(ic("qr") + "<span>QRコード</span>", "share", "", "btn")} ${btn(ic(page === "customer" ? "book" : "chat") + `<span>${page === "customer" ? "店主画面" : "お客様画面"}</span>`, "page", page === "customer" ? "home" : "customer", "btn")}</div></header>`;
  }
  function sidebar() {
    return `<div class="brand"><span class="logo">${ic("book")}</span>サロンの手帖</div><nav aria-label="店主メニュー" class="nav">${Object.entries(
      sections,
    )
      .map(([p, [title, icon]]) =>
        btn(ic(icon) + title, "page", p, p === page ? "active" : ""),
      )
      .join(
        "",
      )}</nav><div class="side-bottom">${btn(ic("chat") + "お客様画面を試す", "page", "customer", "side-action")}${btn(ic("qr") + "アクセス用QRコード", "share", "", "side-action")}<div class="store"><span class="storemark">${ic("store")}</span><div><b>美容室 こもれび</b><small>デモ店舗</small></div></div></div>`;
  }
  const sorted = () =>
    data.bookings
      .filter((b) => b.day === day)
      .sort((a, b) => a.start - b.start);
  function appts() {
    const rows = [
      ...sorted(),
      lunchFor(data, day),
      ...data.breaks.filter((b) => b.day === day),
    ].sort((a, b) => a.start - b.start);
    return `<div class="panel">${rows
      .map((b) => {
        const rest = !b.service,
          sub = rest
            ? `${time(b.start)}〜${time(b.end)}`
            : services[b.service].name;
        const inner = `<time>${time(b.start)}</time><i class="marker ${rest ? "rest" : b.source === "店頭" ? "warm" : ""}"></i><span class="stack"><strong>${esc(b.name)}${rest ? "" : " 様"}</strong><small>${sub}</small></span><span class="tail">${tag(rest ? "受付休止" : b.paid ? "会計済" : "予約", rest ? "gold" : b.paid ? "gray" : "")}</span>`;
        return rest
          ? b.id === "lunch"
            ? `<div class="appt">${inner}</div>`
            : btn(inner, "viewBreak", b.id, "appt")
          : btn(inner, "detail", b.id, "appt");
      })
      .join("")}</div>`;
  }
  const sec = (name, action = "") =>
    `<div class="section-head"><h2>${name}</h2>${action}</div>`;
  function task(icon, label, sub, a, arg, tone = "") {
    return btn(
      `<span class="action-icon ${tone}">${ic(icon)}</span><span class="stack"><strong>${label}</strong><small>${sub}</small></span><span class="tail">${arrow}</span>`,
      a,
      arg,
      "task",
    );
  }
  function home() {
    const next = sorted().find((b) => !b.paid),
      orders = data.orders.filter((o) => o.received < o.quantity),
      low = goods.filter((g, i) => data.stock[i] <= g.low),
      done = data.chores[day] || [];
    const hero = `<section class="hero"><img alt="" src="./assets/salon.jpg"><div class="hero-content"><div class="hero-label">${next ? "次のお客様" : "本日の予約"}</div><h2>${next ? esc(next.name) + ' <small style="font-size:.53em;color:inherit">様</small>' : "お会計はすべて完了"}</h2><p class="hero-sub">${ic("clock")} ${next ? `${time(next.start)}–${time(finish(next))}　｜　${services[next.service].name}` : "お疲れさまでした"}</p>${next ? btn("予約をひらく " + arrow, "detail", next.id) : btn("今日を締める " + arrow, "page", "accounts")}</div></section>`;
    const qa = [
      ["phone", "電話の予約", "booking", ""],
      ["cup", "休みを入れる", "break", ""],
      ["box", "荷物を確認", "deliveries", ""],
      ["wallet", "お会計", "checkoutNext", ""],
    ];
    return (
      hero +
      sec("すぐ使う操作") +
      `<div class="quick">${qa.map(([i, l, a, arg], n) => btn(`<span class="action-icon tone${n}">${ic(i)}</span>${l}${arrow}`, a, arg, "")).join("")}</div><div class="cols"><section>${sec("今日の予定", btn("予約帳へ " + arrow, "page", "schedule", "link-btn"))}${appts()}</section><section>${sec("店のしごと", btn("一覧へ " + arrow, "page", "chores", "link-btn"))}<div class="panel">${task("box", "届く荷物", `${orders.length}件の注文を確認`, "deliveries", "", "tone2")}${task("drop", "棚の確認", `残り少ない品が${low.length}種類`, "page", "inventory")}${task("check", "閉店の支度", `${done.length} / 3 件完了`, "page", "chores", "tone1")}</div></section></div>`
    );
  }
  function inventory() {
    const tabs = `<div class="chips">${[
      ["stock", "棚を見る"],
      ["orders", "注文・納品"],
      ["invoices", "請求・支払い"],
    ]
      .map(([k, l]) =>
        btn(l, "itab", k, "chip " + (k === inventoryTab ? "selected" : "")),
      )
      .join("")}</div>`;
    if (inventoryTab === "stock")
      return (
        tabs +
        sec("棚の在庫") +
        `<div class="grid3">${goods.map((g, i) => `<section class="panel pane"><div class="between"><span class="action-icon tone${i}">${ic(["drop", "box", "store"][i])}</span>${tag(data.stock[i] <= g.low ? "残り少ない" : "在庫あり", data.stock[i] <= g.low ? "gold" : "")}</div><h3 style="margin-top:12px">${g.name}</h3><p class="stat">${data.stock[i]} <small>${g.unit}</small></p><small>${g.supplier}</small><div class="actions">${btn("数を直す", "count", i)}${data.orders.some((o) => o.product === i && o.received < o.quantity) ? btn("注文済みを見る", "itab", "orders") : btn("注文する", "order", i, "btn primary")}</div></section>`).join("")}</div>`
      );
    return (
      tabs +
      sec(inventoryTab === "orders" ? "注文と検品" : "請求と支払い") +
      `<div class="panel">${data.orders
        .slice()
        .reverse()
        .map((o) => {
          const g = goods[o.product],
            remain = o.quantity - o.received;
          return `<section class="entry"><div class="between"><h3>${g.name}</h3>${tag(inventoryTab === "orders" ? (remain ? (o.arrived ? "検品待ち" : "到着待ち") : "納品完了") : o.settled ? "支払済" : o.billed === null ? "請求書待ち" : o.billed !== o.received ? "数量に差があります" : "支払予定", remain ? "gold" : "")}</div><small>${g.supplier}</small><p>注文 ${o.quantity}${g.unit}　検品済 ${o.received}${g.unit}　未着・未検品 ${remain}${g.unit}</p>${inventoryTab === "orders" ? `<div class="actions">${remain ? btn(o.arrived ? "中身を確かめる" : "荷物を受け取った", o.arrived ? "inspect" : "arrive", o.id, "btn primary") : ""}</div>` : `<p>請求 ${o.billed === null ? "未登録" : o.billed + g.unit + " ／ " + yen(g.price * o.billed)}</p><div class="actions">${!o.settled ? btn("請求数を記録", "invoice", o.id) : ""}${!o.settled && o.billed === o.received && o.billed === o.quantity ? btn("支払済みにする", "settle", o.id, "btn primary") : ""}</div>`}</section>`;
        })
        .join("")}</div>`
    );
  }
  function accounts() {
    const paid = sorted().filter((b) => b.paid),
      cl = data.closing[day],
      exp = data.expenses[day] || [];
    return (
      sec("本日の売上", dayNav()) +
      `<div class="grid3">${[
        ["合計", paid],
        ["現金", paid.filter((b) => b.paid === "現金")],
        ["端末決済", paid.filter((b) => b.paid === "端末")],
      ]
        .map(
          ([l, bs]) =>
            `<div class="panel pane"><small>${l}</small><p class="stat">${yen(bs.reduce((n, b) => n + b.amount, 0))}</p></div>`,
        )
        .join("")}</div>` +
      sec("レジを締める") +
      `<section class="panel pane"><p>釣銭準備金 ${yen(20000)}　／　現金経費 ${yen(exp.reduce((n, e) => n + e.amount, 0))}</p><b>予定の現金残高　${yen(cash(data, day))}</b>${cl ? `<p>締め済み　実額 ${yen(cl.actual)}　差額 ${yen(cl.actual - cash(data, day))}</p>` : ""}<div class="actions">${btn("現金経費を記録", "expense")}${btn(cl ? "もう一度照合する" : "現金を数えて締める", "closing", "", "btn primary")}</div></section>` +
      sec("会計の記録") +
      `<div class="panel">${paid.map((b) => task("receipt", esc(b.name) + " 様", b.paid + "　" + yen(b.amount), "receipt", b.id)).join("") || blank("この日の会計はまだありません。")}</div>`
    );
  }
  function clients() {
    const names = [
      ...new Set([
        ...data.visits.map((v) => v.name),
        ...data.bookings.map((b) => b.name),
      ]),
    ];
    return (
      sec("再来のご案内") +
      `<div class="panel">${
        leads(data, day)
          .map((v) =>
            task(
              "chat",
              esc(v.name) + " 様",
              fd(v.due) + "ごろのご案内を希望",
              "lead",
              v.name,
            ),
          )
          .join("") || blank("今日ご案内する方はいません。")
      }</div>` +
      sec("お客様一覧") +
      `<div class="panel">${names.map((n) => task("people", esc(n) + " 様", `来店記録 ${data.visits.filter((v) => v.name === n).length} 件`, "history", n)).join("")}</div>`
    );
  }
  const chores = [
    "器具の手入れを確認",
    "タオルの洗濯・補充",
    "床・水回りの清掃",
  ];
  function work() {
    const done = data.chores[day] || [];
    return (
      sec("今日の手入れ", dayNav()) +
      `<div class="panel">${chores.map((c, i) => task("check", c, done.includes(i) ? "完了・押して戻す" : "未完了・押して記録", "chore", i, done.includes(i) ? "" : "tone2")).join("")}</div>` +
      sec("営業の支度") +
      `<div class="panel">${task("box", "注文・納品を確認", "届いた荷物を検品", "deliveries", "")}${task("wallet", "仕入代金の支払い", "請求数と検品数を照合", "bills", "")}${task("receipt", "今日を締める", "現金を数えて売上と照合", "page", "accounts")}</div>`
    );
  }
  function customer() {
    const mine = data.bookings.filter((b) => b.name === guest && !b.paid);
    return (
      `<section class="hero"><img alt="" src="./assets/salon.jpg"><div class="hero-content"><div class="hero-label">お客様用デモ</div><h2>美容室 こもれび</h2><p class="hero-sub">体験 花子 様の予約メニュー</p>${btn("予約する " + arrow, "booking")}</div></section>` +
      sec("ご予約") +
      `<div class="panel">${mine.map((b) => task("calendar", fd(b.day) + "　" + time(b.start), services[b.service].name, "detail", b.id)).join("") || blank("現在、ご予約はありません。")}</div><p class="footnote">LINEから開く画面の体験版です。予約はこのブラウザー内に保存されます。</p>`
    );
  }
  function render() {
    document.body.classList.toggle("guest-mode", page === "customer");
    $("#sidebar").innerHTML = sidebar();
    const pages = {
      home,
      schedule: () =>
        sec("一日の予定", dayNav()) +
        `<div class="actions" style="margin-bottom:14px">${btn(ic("phone") + " 電話の予約", "booking", "", "btn primary")}${btn(ic("cup") + " 休みを入れる", "break")}</div>` +
        appts(),
      inventory,
      accounts,
      clients,
      chores: work,
      customer,
    };
    $("#main").innerHTML =
      header() +
      pages[page]() +
      `<p class="footnote">架空の店舗・お客様で体験できます。実際の予約・注文・決済・メッセージ送信は行われません。</p>${page === "home" ? btn("デモを最初から試す", "resetDemo", "", "link-btn") : ""}`;
    document.title =
      (sections[page]?.[0] || "お客様の予約") + " ｜ サロンの手帖";
    for (const b of document.querySelectorAll(".top-actions button"))
      b.setAttribute("aria-label", b.textContent.trim());
  }

  function booking(b) {
    draft = {
      edit: b?.id,
      name: b?.name || (page === "customer" ? guest : "山田 花子"),
      newName: false,
      service: b?.service || "cut",
      day: b?.day || day,
      start: null,
      source: b?.source || (page === "customer" ? "LINE体験" : "電話"),
    };
    drawBooking();
  }
  function drawBooking() {
    const d = draft,
      names = [
        ...new Set([
          "山田 花子",
          "佐藤 美和",
          "小林 直子",
          ...data.visits.map((v) => v.name),
          ...data.bookings.map((b) => b.name),
        ]),
      ];
    const avail = slots(data, d.day, d.service, d.edit),
      choose = (l, a, k, v) => btn(l, a, k, "chip " + (v ? "selected" : ""));
    let nextDay = d.day;
    if (!avail.length) {
      for (let n = 1; n <= 30; n++) {
        nextDay = dateAt(d.day, n);
        if (slots(data, nextDay, d.service, d.edit).length) break;
      }
    }
    modal(
      d.edit ? "予約を変更" : page === "customer" ? "予約する" : "電話の予約",
      `<p class="field">施術を選ぶ</p><div class="chips">${Object.entries(
        services,
      )
        .map(([k, v]) => choose(v.name, "service", k, k === d.service))
        .join(
          "",
        )}</div><small>${services[d.service].minutes}分（片付け込み）　${yen(services[d.service].price)}</small><label class="field" for="bday">予約日</label><input id="bday" type="date" min="${today}" value="${d.day}"><p class="field">予約できる開始時間</p><div class="chips">${avail.map((n) => choose(time(n), "slot", n, n === d.start)).join("") || "この日は空きがありません。" + btn("空きのある次の日へ", "bday", nextDay)}</div>${page === "customer" ? `<p class="field">${guest} 様</p>` : `<label class="field" for="bname">お客様</label><select id="bname">${names.map((n) => `<option ${n === d.name && !d.newName ? "selected" : ""}>${esc(n)}</option>`).join("")}<option value="__new" ${d.newName ? "selected" : ""}>初めてのお客様</option></select>${d.newName ? `<label class="field" for="newname">デモ用のお名前</label><input class="input" maxlength="30" id="newname" value="${esc(d.name)}" placeholder="例　田中 葵">` : ""}`}${d.start !== null ? `<p class="field">${fd(d.day)}　${time(d.start)}〜${time(d.start + services[d.service].minutes)}</p>` : ""}<div class="actions"><button data-act="saveBooking" class="btn primary" ${d.start === null ? "disabled" : ""}>${d.edit ? "変更を確定" : "この内容で予約する"}</button></div>`,
    );
  }
  const bfind = (bid) => data.bookings.find((b) => b.id === bid);
  const ofind = (oid) => data.orders.find((o) => o.id === oid);
  function detail(bid) {
    const b = bfind(bid);
    if (!b) return;
    const v = data.visits.filter((v) => v.name === b.name).at(-1);
    modal(
      "予約の内容",
      `<p class="total serif">${esc(b.name)} 様</p><p>${fd(b.day)}　${time(b.start)}〜${time(finish(b))}</p><p>${services[b.service].name}　${yen(services[b.service].price)}</p>${page !== "customer" ? `<hr class="sep"><small>前回来店の記録</small><p>${v ? fd(v.day) + "　" + esc(v.memo || services[v.service].name) : "初回来店"}</p>` : ""}<div class="actions">${b.paid ? btn("領収書を見る", "receipt", bid) : `${page !== "customer" ? btn("お会計へ", "payform", bid, "btn primary") + btn("15分おしている", "delay", bid) : ""}${btn("予約を変える", "edit", bid)}${btn("予約を取り消す", "cancel", bid)}`}</div>`,
    );
  }
  function checkout(bid) {
    const b = bfind(bid);
    if (!b) return;
    modal(
      "お会計",
      `<h3>${esc(b.name)} 様</h3><p>${services[b.service].name}　${yen(services[b.service].price)}</p><label class="check"><input type="checkbox" id="retail" data-arg="${bid}" ${data.stock[2] ? "" : "disabled"}>店販シャンプーを追加（${yen(2200)}）</label><label class="check"><input type="checkbox" id="consent">6週間後のご案内を希望</label><hr class="sep"><div class="between"><b>お支払い合計</b><span class="total" id="paytotal">${yen(services[b.service].price)}</span></div><div class="actions">${btn("現金を受け取った", "paycash", bid, "btn primary")}${btn("端末で支払済み", "paycard", bid)}</div>`,
    );
  }
  function receipt(bid) {
    const b = bfind(bid);
    if (!b?.paid) return;
    const html = `<div class="pane"><h2>領収書（見本）</h2><p>${fd(b.day, true)}　No. ${esc(b.id.slice(0, 8))}</p><br><h3>${esc(b.name)} 様</h3><p class="total">${yen(b.amount)}</p><p>${services[b.service].name}　${yen(services[b.service].price)}</p>${b.retail ? "<p>店販シャンプー　¥2,200</p>" : ""}<p>お支払方法　${b.paid}</p><hr class="sep"><b>美容室 こもれび（架空店舗）</b></div>`;
    $("#print-receipt").innerHTML = html;
    modal("領収書", html + btn("印刷する", "print"));
  }
  function numDialog(title, label, act, arg, val, min, max, sub = "") {
    modal(
      title,
      `${sub}<label class="field" for="amount">${label}</label><input class="input" type="number" step="1" min="${min}" max="${max}" id="amount" value="${val}"><div class="actions">${btn("確認して記録", "num-" + act, arg, "btn primary")}</div>`,
    );
  }
  function amount() {
    const el = $("#amount");
    if (!el.value || !el.checkValidity() || !Number.isSafeInteger(+el.value))
      throw Error("範囲内の整数を入力してください。");
    return +el.value;
  }
  function share() {
    const url = new URL("./", location.href);
    if (page === "customer") url.hash = "customer";
    const code = qrcode(0, "M");
    code.addData(url.href);
    code.make();
    const cell = 9,
      border = 4,
      n = code.getModuleCount(),
      canvas = document.createElement("canvas");
    canvas.width = canvas.height = (n + 2 * border) * cell;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#153d32";
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (code.isDark(y, x))
          ctx.fillRect((x + border) * cell, (y + border) * cell, cell, cell);
    const png = canvas.toDataURL("image/png");
    modal(
      "アクセス用QRコード",
      `<p>${page === "customer" ? "お客様の予約画面" : "今日の店"}をスマホでひらく</p><img class="qr" alt="サイトアクセス用QRコード" src="${png}"><p class="wrap">${esc(url.href)}</p><div class="actions"><a class="btn primary" download="salon-no-techo-qr.png" href="${png}">QRコードを保存</a></div>`,
    );
  }
  function breakForm(date) {
    modal(
      "休みを入れる",
      `<label class="field" for="offday">日付</label><input type="date" id="offday" min="${today}" value="${date}"><label class="field" for="offtime">時間帯</label><select id="offtime"><option value="full">終日</option><option value="am">午前（9時〜12時）</option><option value="pm">午後（13時〜18時）</option>${Array.from(
        { length: 18 },
        (_, i) => 540 + i * 30,
      )
        .map((t) => `<option value="${t}">${time(t)}〜${time(t + 30)}</option>`)
        .join(
          "",
        )}</select><div class="actions">${btn("この時間を休みにする", "saveBreak", "", "btn primary")}</div>`,
    );
  }
  function doBreak() {
    const d = $("#offday").value,
      t = $("#offtime").value;
    if (!d || d < today) throw Error("日付を選び直してください。");
    const [start, end] = { full: [540, 1080], am: [540, 720], pm: [780, 1080] }[
      t
    ] || [+t, +t + 30];
    change(
      (s) => {
        const clash = s.bookings.filter(
          (b) => b.day === d && b.start < end && finish(b) > start,
        );
        if (clash.length)
          throw Error(
            "予約と重なります。予約帳で時間を調整してください。対象：" +
              clash.map((b) => b.name + " 様").join("、"),
          );
        if (s.breaks.some((b) => b.day === d && b.start < end && start < b.end))
          throw Error("登録済みの休みと重なっています。");
        s.breaks.push({ id: id(), day: d, start, end, name: "お休み" });
        day = d;
      },
      "休みを予約帳に入れました",
      () => {
        page = "schedule";
        render();
      },
    );
  }
  function handle(a, arg) {
    if (a === "page") return goto(arg);
    if (a === "dismiss") return dialog.close();
    if (a === "resetDemo")
      return modal(
        "デモを最初に戻しますか",
        '<p>このブラウザーで試した予約・会計・仕入れを消去し、見本の一日に戻します。</p><div class="actions">' +
          btn("続けて使う", "dismiss") +
          btn("最初の状態に戻す", "resetYes", "", "btn primary") +
          "</div>",
      );
    if (a === "resetYes")
      return change((s) => {
        Object.assign(s, seed());
        inventoryTab = "stock";
        day = today;
      }, "デモを最初の状態に戻しました");
    if (a === "share") return share();
    if (a === "prev" || a === "next") {
      day = dateAt(day, a === "prev" ? -1 : 1);
      return render();
    }
    if (a === "booking" || a === "edit")
      return booking(a === "edit" ? bfind(arg) : null);
    if (a === "service" || a === "slot" || a === "bday") {
      if (a === "slot") draft.start = +arg;
      else {
        draft[a === "service" ? "service" : "day"] = arg;
        draft.start = null;
      }
      return drawBooking();
    }
    if (a === "saveBooking") {
      const d = { ...draft };
      return change(
        (s) => {
          book(s, d);
          if (page !== "customer") {
            page = "schedule";
            day = d.day;
          }
        },
        `${fd(d.day)} ${time(d.start)} の予約を確定しました`,
      );
    }
    if (a === "detail") return detail(arg);
    if (a === "delay")
      return change((s) => delay(s, arg), "予約帳に15分の延長を反映しました");
    if (a === "cancel")
      return modal(
        "予約を取り消しますか",
        `<p>${esc(bfind(arg).name)} 様　${fd(bfind(arg).day)} ${time(bfind(arg).start)}</p><div class="actions">${btn("予約を残す", "dismiss")}${btn("取り消しを確定", "cancelYes", arg, "btn primary")}</div>`,
      );
    if (a === "cancelYes")
      return change((s) => {
        if (!s.bookings.some((b) => b.id === arg && !b.paid))
          throw Error("取り消せる予約がありません。");
        s.bookings = s.bookings.filter((b) => b.id !== arg);
      }, "予約を取り消しました");
    if (a === "viewBreak") {
      const item = data.breaks.find((b) => b.id === arg);
      if (item)
        modal(
          "休みの予定",
          `<p>${fd(item.day)}　${time(item.start)}〜${time(item.end)}　${esc(item.name)}</p><div class="actions">${btn("この枠を営業に戻す", "removeBreak", arg)}</div>`,
        );
      return;
    }
    if (a === "removeBreak")
      return change((s) => {
        s.breaks = s.breaks.filter((b) => b.id !== arg);
      }, "予約を受けられる時間に戻しました");
    if (a === "break") return breakForm(day);
    if (a === "saveBreak") return doBreak();
    if (a === "checkoutNext") {
      const b = sorted().find((b) => !b.paid);
      return b ? checkout(b.id) : toast("本日の未会計の予約はありません");
    }
    if (a === "payform") return checkout(arg);
    if (a === "paycash" || a === "paycard") {
      const retail = $("#retail").checked,
        consent = $("#consent").checked;
      return change(
        (s) => pay(s, arg, a === "paycash" ? "現金" : "端末", retail, consent),
        "会計を記録しました",
        () => receipt(arg),
      );
    }
    if (a === "receipt") return receipt(arg);
    if (a === "print") return window.print();
    if (a === "deliveries" || a === "bills" || a === "itab") {
      inventoryTab = a === "itab" ? arg : a === "bills" ? "invoices" : "orders";
      return goto("inventory");
    }
    if (a === "count")
      return numDialog(
        goods[arg].name,
        "棚にある数（" + goods[arg].unit + "）",
        "count",
        arg,
        data.stock[arg],
        0,
        9999,
      );
    if (a === "order") {
      const g = goods[arg];
      return modal(
        "注文内容を確認",
        `<h3>${g.name}</h3><p>${g.supplier}　${g.pack}${g.unit}　${yen(g.pack * g.price)}</p><p class="footnote">デモでは取引先に連絡した想定で記録します。</p><div class="actions">${btn("注文した", "sendOrder", arg, "btn primary")}</div>`,
      );
    }
    if (a === "sendOrder")
      return change((s) => order(s, +arg), "注文を記録しました");
    if (a === "arrive")
      return change((s) => {
        const o = s.orders.find((o) => o.id === arg);
        if (o.received >= o.quantity) throw Error("検品済みです。");
        o.arrived = true;
      }, "受け取りました。検品待ちです");
    if (a === "inspect" || a === "invoice") {
      const o = ofind(arg),
        g = goods[o.product];
      return numDialog(
        a === "inspect" ? "中身を確かめる" : "請求書を確かめる",
        g.name + "（" + g.unit + "）",
        a,
        arg,
        a === "inspect" ? o.quantity - o.received : (o.billed ?? o.quantity),
        1,
        a === "inspect" ? o.quantity - o.received : 9999,
        `<p>注文 ${o.quantity}${g.unit}　検品済 ${o.received}${g.unit}</p>`,
      );
    }
    if (a === "settle")
      return change((s) => {
        const o = s.orders.find((o) => o.id === arg);
        if (o.billed !== o.quantity || o.billed !== o.received)
          throw Error("請求数と検品数を確認してください。");
        o.settled = true;
      }, "支払いを記録しました");
    if (a === "closing")
      return numDialog(
        "現金を数えて締める",
        "実際に数えた現金（円）",
        "close",
        "",
        data.closing[day]?.actual ?? "",
        0,
        99999999,
        `<p>予定残高 ${yen(cash(data, day))}</p><p>未会計の予約　${sorted().filter((b) => !b.paid).length}件</p>`,
      );
    if (a === "expense")
      return numDialog(
        "現金経費を記録",
        "金額（円）",
        "expense",
        "",
        "",
        1,
        999999,
        '<label class="field" for="purpose">使いみち</label><select id="purpose"><option>消耗品</option><option>交通費</option><option>その他</option></select>',
      );
    if (a.startsWith("num-")) {
      const n = amount(),
        purpose = $("#purpose")?.value;
      return change((s) => {
        if (a === "num-count") s.stock[arg] = n;
        if (a === "num-inspect") receive(s, arg, n);
        if (a === "num-invoice") {
          const o = s.orders.find((o) => o.id === arg);
          if (o.settled) throw Error("支払済みの請求です。");
          o.billed = n;
        }
        if (a === "num-close") s.closing[day] = { actual: n };
        if (a === "num-expense") {
          (s.expenses[day] ??= []).push({ purpose, amount: n });
          delete s.closing[day];
        }
      }, "記録しました");
    }
    if (a === "chore")
      return change((s) => {
        const items = (s.chores[day] ??= []);
        s.chores[day] = items.includes(+arg)
          ? items.filter((x) => x !== +arg)
          : [...items, +arg];
      }, "作業状況を更新しました");
    if (a === "history")
      return modal(
        esc(arg) + " 様の手帖",
        data.visits
          .filter((v) => v.name === arg)
          .slice()
          .reverse()
          .map(
            (v) =>
              `<div class="entry"><b>${fd(v.day)}　${services[v.service].name}</b><p>${esc(v.memo)}</p></div>`,
          )
          .join("") || blank("来店記録はまだありません。"),
      );
    if (a === "lead")
      return modal(
        "再来のご案内",
        `<p>${esc(arg)} 様</p><p class="panel pane">先日はご来店ありがとうございました。お話ししたお手入れの時期が近づきました。よろしければ空き時間をご覧ください。</p><div class="actions">${btn("案内済みにする（体験）", "sent", arg, "btn primary")}</div>`,
      );
    if (a === "sent")
      return change((s) => {
        const v = leads(s, day).find((v) => v.name === arg);
        if (!v) throw Error("案内の対象が変わりました。");
        v.sent = true;
      }, "ご案内済みとして記録しました");
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (b) {
      try {
        handle(b.dataset.act, b.dataset.arg);
      } catch (err) {
        errorMsg(err.message);
      }
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "newname") draft.name = e.target.value;
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "bday") {
      if (e.target.value >= today) handle("bday", e.target.value);
      else {
        drawBooking();
        errorMsg("デモ開始日以降の日付を選んでください。");
      }
    }
    if (e.target.id === "bname") {
      draft.newName = e.target.value === "__new";
      draft.name = draft.newName ? "" : e.target.value;
      drawBooking();
    }
    if (e.target.id === "retail")
      $("#paytotal").textContent = yen(
        services[bfind(e.target.dataset.arg).service].price +
          (e.target.checked ? 2200 : 0),
      );
  });
  window.addEventListener("storage", (e) => {
    if (e.key === key) {
      data = read();
      render();
    }
  });
  render();
})();
