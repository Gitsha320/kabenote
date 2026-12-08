(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var EN = document.documentElement.lang === "en";
  var KEY = "kn-kikoku";

  // ---------- 文言（日本語 / English） ----------
  var T = EN ? {
    yen: function (n) { return "¥" + Math.round(n).toLocaleString("en-US"); },
    months: function (n) { return n + (n === 1 ? " month" : " months"); },
    needDates: "Enter the month you started working and the month you plan to leave.",
    tooShort: "You need at least 6 months of pension payments to get a refund.",
    net: function (n) { return n >= 0 ? "You will get back about " + T.yen(n) + " in total." : "You will need to pay about " + T.yen(-n) + " more than you get back."; },
    basis: function (m, used) { return "Pension: " + T.months(m) + (m > 60 ? " (only 60 months count)" : "") + ". Refund rate: " + used + "."; },
    rows: ["Average monthly pay (incl. bonus)", "Refund before tax", "Tax taken (20.42%)", "Refund you receive first", "Tax you can get back by filing", "Residence tax left to pay"],
    rtYear: function (y) { return "Residence tax for income in " + y; },
    left: function (r, t) { return T.yen(r) + " left (of " + T.yen(t) + ")"; },
    paid: "already paid"
  } : {
    yen: function (n) { return Math.round(n).toLocaleString("ja-JP") + "円"; },
    months: function (n) { return n + "か月"; },
    needDates: "働き始めた月と、帰国する月を入れてください。",
    tooShort: "年金に入っていた期間が6か月未満のため、脱退一時金は受け取れません。",
    net: function (n) { return n >= 0 ? "差し引きで、約" + T.yen(n) + "が手元に戻る計算です。" : "差し引きで、約" + T.yen(-n) + "を払う計算です。"; },
    basis: function (m, used) { return "年金に入っていた期間：" + T.months(m) + (m > 60 ? "（計算に使うのは60か月まで）" : "") + "。支給率：" + used + "。"; },
    rows: ["平均の月給（ボーナス込み）", "脱退一時金（税金を引く前）", "引かれる税金（20.42%）", "最初に振り込まれる金額", "申告すると戻る税金", "帰国前に払う住民税の残り"],
    rtYear: function (y) { return y + "年の収入にかかる住民税"; },
    left: function (r, t) { return "残り " + T.yen(r) + "（年額 " + T.yen(t) + "）"; },
    paid: "払い終わり"
  };

  // ---------- 脱退一時金 ----------
  // 厚生年金：平均標準報酬額 × 支給率（保険料率18.3%×1/2×月数の区分）。2021年4月以降は60か月まで。
  var KOSEI_RATE = { 6: 0.5, 12: 1.1, 18: 1.6, 24: 2.2, 30: 2.7, 36: 3.3, 42: 3.8, 48: 4.4, 54: 4.9, 60: 5.5 };
  // 国民年金：2026年4月〜2027年3月に最後に保険料を払った場合、6か月で53,760円（以後6か月ごとに同額ずつ増える）
  var KOKUMIN_UNIT = 8960;
  function band(m) { return m < 6 ? 0 : Math.min(60, Math.floor(m / 6) * 6); }

  // 退職所得として申告したときの所得税（復興税込み）
  function incomeTax(k) {
    if (k <= 0) return 0;
    var t;
    if (k <= 1950000) t = k * 0.05;
    else if (k <= 3300000) t = k * 0.10 - 97500;
    else if (k <= 6950000) t = k * 0.20 - 427500;
    else if (k <= 9000000) t = k * 0.23 - 636000;
    else if (k <= 18000000) t = k * 0.33 - 1536000;
    else t = k * 0.40 - 2796000;
    return Math.floor(t * 1.021);
  }

  // ---------- 住民税（前の年の収入に、翌年6月〜その次の5月に払う） ----------
  function kyuyoShotoku(inc) {
    if (inc <= 650000) return 0;
    if (inc < 1900000) return inc - 650000;
    var ded;
    if (inc <= 3600000) ded = inc * 0.3 + 80000;
    else if (inc <= 6600000) ded = inc * 0.2 + 440000;
    else if (inc <= 8500000) ded = inc * 0.1 + 1100000;
    else ded = 1950000;
    return Math.floor(inc - ded);
  }
  function juminzei(inc) {
    var s = kyuyoShotoku(inc);
    if (s <= 450000) return 0; // 非課税（単身の目安）
    var base = Math.max(0, Math.floor((s - inc * 0.15 - 430000) / 1000) * 1000);
    var shotokuwari = Math.max(0, Math.floor((base * 0.10 - 2500) / 100) * 100);
    return shotokuwari + 5000; // 均等割（森林環境税を含む）
  }

  // ---------- state ----------
  var now = new Date();
  var D = { ay: 2024, am: 4, ly: now.getFullYear() + 1, lm: 3, pay: 220000, bonus: 0, type: "kosei" };
  var S = (function () { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s.pay === "number") return Object.assign({}, D, s); } catch (e) {} return Object.assign({}, D); })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function num(str) { var d = String(str == null ? "" : str).replace(/[^\d]/g, ""); return d ? Math.min(parseInt(d, 10), 99999999) : 0; }
  function fmt(n) { return n ? n.toLocaleString(EN ? "en-US" : "ja-JP") : ""; }

  function calc() {
    var a = S.ay * 12 + (S.am - 1), l = S.ly * 12 + (S.lm - 1);
    var m = l - a; // 資格を失う月（出国の月）は数えない
    var r = { m: m, ok: m >= 6 };
    var yearPay = S.pay * 12 + S.bonus;
    // 年金
    if (S.type === "kosei") {
      var avg = Math.min(S.pay, 650000) + Math.min(S.bonus, 3000000) / 12;
      var rate = KOSEI_RATE[band(m)] || 0;
      r.avg = avg; r.rateLabel = rate.toFixed(1); r.gross = Math.floor(avg * rate);
      r.withheld = Math.floor(r.gross * 0.2042);
      var yrs = Math.max(1, Math.ceil(m / 12)), ded = Math.max(800000, 400000 * yrs);
      var taxable = Math.floor(Math.max(0, r.gross - ded) / 2 / 1000) * 1000;
      r.back = Math.max(0, r.withheld - incomeTax(taxable));
    } else {
      r.avg = 0; r.gross = KOKUMIN_UNIT * band(m); r.withheld = 0; r.back = 0;
      r.rateLabel = (EN ? "National Pension, " : "国民年金・") + T.yen(KOKUMIN_UNIT) + " × " + band(m);
    }
    if (!r.ok) { r.gross = r.withheld = r.back = 0; }
    r.first = r.gross - r.withheld;
    // 住民税：1月1日に日本に住んでいた年の前年分がかかる
    r.rt = []; r.rtLeft = 0;
    for (var y = S.ay; y < S.ly; y++) {
      var from = Math.max(a, y * 12), to = Math.min(l - 1, y * 12 + 11);
      var mo = Math.max(0, to - from + 1);
      if (!mo) continue;
      var inc = Math.round(yearPay * mo / 12);
      var tax = juminzei(inc);
      var start = (y + 1) * 12 + 5; // 翌年6月から12回
      var left = 0;
      for (var i = 0; i < 12; i++) if (start + i >= l) left++;
      var amt = Math.round(tax * left / 12);
      r.rt.push({ y: y, tax: tax, left: amt });
      r.rtLeft += amt;
    }
    r.net = r.first + r.back - r.rtLeft;
    return r;
  }

  function bar(id, v, max) {
    var el = $(id); el.querySelector(".kk-v").textContent = T.yen(v);
    el.querySelector(".kk-fill").style.width = (max ? Math.max(v ? 2 : 0, v / max * 100) : 0) + "%";
  }

  function render() {
    var a = S.ay * 12 + S.am, l = S.ly * 12 + S.lm;
    if (!S.ay || !S.ly || l <= a) {
      $("net").textContent = "—"; $("basis").textContent = T.needDates; $("detail").innerHTML = "";
      ["b-first", "b-back", "b-rt"].forEach(function (id) { bar(id, 0, 0); });
      save(); return;
    }
    var r = calc();
    var max = Math.max(r.first, r.back, r.rtLeft, 1);
    bar("b-first", r.first, max); bar("b-back", r.back, max); bar("b-rt", r.rtLeft, max);
    $("net").textContent = (r.net < 0 ? "−" : "") + T.yen(Math.abs(r.net));
    $("net").parentNode.className = r.net < 0 ? "minus" : "plus";
    $("basis").textContent = r.ok ? T.net(r.net) + " " + T.basis(r.m, r.rateLabel) : T.tooShort;
    var rows = [];
    if (S.type === "kosei") rows.push([T.rows[0], T.yen(r.avg)]);
    rows.push([T.rows[1], T.yen(r.gross)]);
    if (S.type === "kosei") { rows.push([T.rows[2], "−" + T.yen(r.withheld)]); rows.push([T.rows[3], T.yen(r.first)]); rows.push([T.rows[4], T.yen(r.back)]); }
    r.rt.forEach(function (x) { rows.push([T.rtYear(x.y), x.left ? T.left(x.left, x.tax) : T.paid]); });
    rows.push([T.rows[5], T.yen(r.rtLeft)]);
    $("detail").innerHTML = rows.map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("");
    $("b-back").hidden = S.type !== "kosei";
    save();
  }

  // ---------- 入力 ----------
  function yearOpts(sel, from, to) { for (var y = from; y <= to; y++) { var o = document.createElement("option"); o.value = y; o.textContent = EN ? y : y + "年"; sel.appendChild(o); } }
  function monthOpts(sel) { for (var m = 1; m <= 12; m++) { var o = document.createElement("option"); o.value = m; o.textContent = EN ? ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][m - 1] : m + "月"; sel.appendChild(o); } }
  var cy = now.getFullYear();
  yearOpts($("ay"), cy - 12, cy); yearOpts($("ly"), cy - 1, cy + 6); monthOpts($("am")); monthOpts($("lm"));

  function fill() {
    $("ay").value = S.ay; $("am").value = S.am; $("ly").value = S.ly; $("lm").value = S.lm;
    $("pay").value = fmt(S.pay); $("bonus").value = fmt(S.bonus);
    document.querySelectorAll('input[name="type"]').forEach(function (x) { x.checked = x.value === S.type; });
  }
  ["ay", "am", "ly", "lm"].forEach(function (k) { $(k).addEventListener("change", function (e) { S[k] = parseInt(e.target.value, 10); render(); }); });
  ["pay", "bonus"].forEach(function (k) {
    $(k).addEventListener("input", function (e) { S[k] = num(e.target.value); render(); });
    $(k).addEventListener("blur", function (e) { e.target.value = fmt(S[k]); });
  });
  document.querySelectorAll('input[name="type"]').forEach(function (x) { x.addEventListener("change", function () { S.type = x.value; render(); }); });

  fill(); render();
})();
