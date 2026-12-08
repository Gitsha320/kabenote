(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var EN = document.documentElement.lang === "en";
  var KEY = "kn-fgk-2026";
  var YEAR = 2026;

  var T = EN ? {
    yen: function (n) { return "¥" + Math.round(n).toLocaleString("en-US"); },
    about: function (n) { return "about " + T.yen(n); },
    zero: "¥0",
    mon: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
    safe: function (n) { return "Safer amount if your pay changes: <b>up to " + T.yen(n) + "</b>"; },
    inc: function (m, n, b) { return "Your 2026 pay: " + m + " months" + (b ? " plus part-time pay" : "") + ", about " + T.yen(n) + " in total."; },
    v: {
      ok: ["You can use furusato nozei", "No sign-up needed. Just donate online up to this amount by December 31, 2026. You pay the full amount when you donate. Later, everything above ¥2,000 comes back as lower tax."],
      next: ["You can use it. It comes off the residence tax you pay before leaving", "You'll still live in Japan on January 1, 2027, so your 2026 income is taxed. Your donation reduces that residence tax. Choose a tax representative before you leave."],
      leave: ["Don't donate this year", "If you leave Japan during 2026, there is no residence tax on your 2026 income, so your tax won't go down. You would pay almost the whole donation yourself."],
      low: ["Your tax won't go down", "With this pay, there is little or no residence tax to reduce. Any donation would mostly come out of your pocket."]
    },
    rows: ["2026 pay (estimate)", "Social insurance (15%)", "Income tax rate", "Residence tax (income part)", "Formula"]
  } : {
    yen: function (n) { return Math.round(n).toLocaleString("ja-JP") + "円"; },
    about: function (n) { return "約 " + T.yen(n); },
    zero: "0円",
    mon: null,
    safe: function (n) { return "給料が見込みとずれても超えにくい額：<b>" + T.yen(n) + "</b> まで"; },
    inc: function (m, n, b) { return "2026年に日本で受け取る給料：" + m + "か月分" + (b ? "＋アルバイト代" : "") + "、約" + T.yen(n) + "で計算しています。"; },
    v: {
      ok: ["ふるさと納税ができます", "加入や申し込みはいりません。2026年12月31日までに、この金額までネットで寄付するだけです。寄付するときは全額を自分で払い、あとで2,000円を超える分が、税金が安くなる形で戻ってきます。"],
      next: ["できます。帰国前に払う住民税から引かれます", "2027年1月1日もまだ日本に住んでいるので、2026年の収入に住民税がかかります。寄付の分はその住民税から引かれます。帰国前に納税管理人を決めておきましょう。"],
      leave: ["今年は寄付しないほうがいいです", "2026年中に帰国すると、2026年の収入に住民税がかかりません。税金が減らないので、寄付した分はほぼ全額が自己負担になります。"],
      low: ["寄付しても税金は減りません", "この給料だと、減らせる住民税がほとんどありません。寄付した分は、ほぼ自己負担になります。"]
    },
    rows: ["2026年の給料（見込み）", "社会保険料（15%）", "所得税率", "住民税の所得割", "上限額の式"]
  };

  // ---------- 2026年分の計算（/furusato/ と同じ式） ----------
  function kyuyoShotoku(inc) {
    if (inc <= 740000) return 0;
    if (inc < 2191000) return inc - 740000;
    var ded;
    if (inc <= 3600000) ded = inc * 0.3 + 80000;
    else if (inc <= 6600000) ded = inc * 0.2 + 440000;
    else if (inc <= 8500000) ded = inc * 0.1 + 1100000;
    else ded = 1950000;
    return Math.max(0, Math.floor(inc - ded));
  }
  function kiso(total) { return total <= 4890000 ? 1040000 : total <= 6550000 ? 670000 : total <= 23500000 ? 620000 : 0; }
  function taxRate(k) {
    if (k <= 0) return 0;
    if (k <= 1950000) return 0.05; if (k <= 3300000) return 0.10; if (k <= 6950000) return 0.20;
    if (k <= 9000000) return 0.23; if (k <= 18000000) return 0.33; if (k <= 40000000) return 0.40; return 0.45;
  }
  function compute(income, sp, dep) {
    var total = kyuyoShotoku(income), shaho = Math.round(income * 0.15);
    var spOk = sp && total <= 9000000;
    var kIT = Math.max(0, Math.floor((total - (kiso(total) + shaho + (spOk ? 380000 : 0) + dep * 380000)) / 1000) * 1000);
    var rate = taxRate(kIT);
    var kRT = Math.max(0, Math.floor((total - (430000 + shaho + (spOk ? 330000 : 0) + dep * 330000)) / 1000) * 1000);
    var diff = 50000 + (spOk ? 50000 : 0) + dep * 50000, adj = 0;
    if (kRT > 0) adj = kRT <= 2000000 ? Math.min(diff, kRT) * 0.05 : Math.max((diff - (kRT - 2000000)) * 0.05, 2500);
    var sw = Math.max(0, Math.floor(kRT * 0.1 - adj));
    var limit = sw > 0 ? Math.floor((sw * 0.2 / (0.9 - rate * 1.021) + 2000) / 1000) * 1000 : 0;
    return { shaho: shaho, rate: rate, sw: sw, limit: limit };
  }

  // ---------- state ----------
  var D = { ay: 2024, am: 4, pay: 220000, baito: 0, bonus: 0, plan: "stay", lm: 12, sp: false, dep: 0 };
  var S = (function () { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s.pay === "number" && s.ay) return Object.assign({}, D, s); } catch (e) {} return Object.assign({}, D); })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function num(str) { var d = String(str == null ? "" : str).replace(/[^\d]/g, ""); return d ? Math.min(parseInt(d, 10), 99999999) : 0; }
  function fmt(n) { return n ? n.toLocaleString(EN ? "en-US" : "ja-JP") : ""; }

  function render() {
    if (S.ay > YEAR) { S.ay = YEAR; }
    var start = S.ay === YEAR ? S.am : 1;
    var end = S.plan === "leave" ? Math.max(start - 1, S.lm - 1) : 12; // 帰国する月の給料は数えない目安
    var months = Math.max(0, end - start + 1);
    var income = S.pay * months + S.bonus + (S.baito || 0);
    var r = compute(income, S.sp, S.dep);
    $("lm").disabled = S.plan !== "leave";
    var key = S.plan === "leave" ? "leave" : r.limit <= 2000 ? "low" : S.plan === "next" ? "next" : "ok";
    var show = key === "ok" || key === "next";
    $("limit").textContent = show ? T.about(r.limit) : T.zero;
    $("safe").innerHTML = show ? T.safe(Math.floor(r.limit * 0.9 / 1000) * 1000) : "";
    var v = $("verdict");
    v.className = "verdict " + (key === "ok" || key === "next" ? "ok" : key === "low" ? "near" : "over");
    v.innerHTML = '<p class="vh">' + T.v[key][0] + '</p><p class="vs">' + T.v[key][1] + '</p>';
    $("gkShop").hidden = !show;
    document.querySelectorAll("#gkShop .amz-chip").forEach(function (c) { c.classList.toggle("on", show && r.limit >= +c.dataset.min && r.limit <= +c.dataset.max); });
    $("incNote").textContent = T.inc(months, income, S.baito);
    // 寄付の内訳バー（上限額いっぱいに寄付した場合）
    var bar = $("gkBar");
    bar.hidden = !show;
    if (show) {
      var back = r.limit - 2000;
      $("gkSelf").style.width = Math.max(4, 2000 / r.limit * 100) + "%";
      $("gkBack").style.width = (back / r.limit * 100) + "%";
      $("gkBackV").textContent = T.yen(back);
      $("gkGift").textContent = T.yen(Math.floor(r.limit * 0.3));
    }
    $("detail").innerHTML = [
      [T.rows[0], T.yen(income)], [T.rows[1], T.yen(r.shaho)], [T.rows[2], Math.round(r.rate * 100) + "%"],
      [T.rows[3], T.yen(r.sw)], [T.rows[4], (EN ? "income part × 20% ÷ (90% − " : "所得割 × 20% ÷ (90% − ") + Math.round(r.rate * 100) + "% × 1.021) + 2,000"]
    ].map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("");
    save();
  }

  function monthOpts(sel) { for (var m = 1; m <= 12; m++) { var o = document.createElement("option"); o.value = m; o.textContent = EN ? T.mon[m - 1] + " 2026" : "2026年" + m + "月"; sel.appendChild(o); } }
  monthOpts($("lm"));
  for (var y = YEAR; y >= YEAR - 20; y--) { var o = document.createElement("option"); o.value = y; o.textContent = EN ? y : y + "年"; $("ay").appendChild(o); }
  for (var m = 1; m <= 12; m++) { var o2 = document.createElement("option"); o2.value = m; o2.textContent = EN ? T.mon[m - 1] : m + "月"; $("am").appendChild(o2); }
  function radios(name, key, conv) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (x) {
      x.checked = String(S[key]) === x.value;
      x.addEventListener("change", function () { S[key] = conv ? conv(x.value) : x.value; render(); });
    });
  }
  radios("plan", "plan"); radios("sp", "sp", function (v) { return v === "true"; });
  $("ay").value = S.ay; $("am").value = S.am;
  $("ay").addEventListener("change", function (e) { S.ay = +e.target.value; render(); }); $("lm").value = S.lm; $("pay").value = fmt(S.pay); $("bonus").value = fmt(S.bonus); $("baito").value = fmt(S.baito); $("dep").value = S.dep;
  $("am").addEventListener("change", function (e) { S.am = +e.target.value; render(); });
  $("lm").addEventListener("change", function (e) { S.lm = +e.target.value; render(); });
  $("dep").addEventListener("input", function (e) { S.dep = Math.max(0, Math.min(9, parseInt(e.target.value, 10) || 0)); render(); });
  ["pay", "bonus", "baito"].forEach(function (k) {
    $(k).addEventListener("input", function (e) { S[k] = num(e.target.value); render(); });
    $(k).addEventListener("blur", function (e) { e.target.value = fmt(S[k]); });
  });
  render();
})();
