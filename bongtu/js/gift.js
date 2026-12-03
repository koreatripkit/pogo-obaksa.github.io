/* 봉투각 — 축의금·부의금 진단기 */
(function () {
  "use strict";

  var BT = window.BT;
  var STEPS = [30000, 50000, 70000, 100000, 150000, 200000, 300000, 500000, 1000000];

  var REL_LABEL = {
    colleague: "직장 동료",
    senior: "선후배·상사",
    friend: "친구",
    acquaintance: "지인·안면",
    relative: "친척",
    family: "가족·가까운 친척"
  };
  var CLOSE_LABEL = { low: "인사만 하는 사이", mid: "가끔 연락하는 사이", high: "자주 만나는 절친" };
  var ATTEND_LABEL = { yes: "직접 참석(식사)", envelope: "봉투만 전달", mobile: "모바일 송금" };
  var ATTEND_LABEL_FUNERAL = { yes: "직접 조문", envelope: "봉투만 전달", mobile: "모바일 송금" };
  var VENUE_LABEL = { standard: "일반 예식장·생활홀", hotel: "호텔·고급 예식장" };

  /* 관계 × 친밀도 기본 금액 (결혼식 참석·일반 예식장 / 장례식 조문) */
  var WEDDING = {
    colleague:    { low: 50000,  mid: 100000, high: 150000 },
    senior:       { low: 50000,  mid: 100000, high: 150000 },
    friend:       { low: 50000,  mid: 100000, high: 200000 },
    acquaintance: { low: 30000,  mid: 50000,  high: 100000 },
    relative:     { low: 50000,  mid: 100000, high: 200000 },
    family:       { low: 100000, mid: 200000, high: 300000 }
  };
  var FUNERAL = {
    colleague:    { low: 50000,  mid: 50000,  high: 100000 },
    senior:       { low: 50000,  mid: 100000, high: 100000 },
    friend:       { low: 50000,  mid: 100000, high: 200000 },
    acquaintance: { low: 30000,  mid: 50000,  high: 50000 },
    relative:     { low: 100000, mid: 100000, high: 200000 },
    family:       { low: 200000, mid: 300000, high: 500000 }
  };

  var ATTEND_ADJ = { yes: 0, envelope: -50000, mobile: -50000 };

  function snap(value) {
    var best = STEPS[0];
    var diff = Infinity;
    STEPS.forEach(function (s) {
      var d = Math.abs(s - value);
      if (d < diff) { diff = d; best = s; }
    });
    return best;
  }

  /* 추천 금액별로 실제로 많이 쓰이는 범위 */
  var RANGES = {
    30000: [30000, 50000],
    50000: [30000, 100000],
    70000: [50000, 100000],
    100000: [50000, 150000],
    150000: [100000, 200000],
    200000: [150000, 300000],
    300000: [200000, 500000],
    500000: [300000, 500000],
    1000000: [500000, 1000000]
  };

  function neighbors(amount) {
    var pair = RANGES[amount] || [amount, amount];
    return { low: pair[0], high: pair[1] };
  }

  function el(id) { return document.getElementById(id); }

  function compute() {
    var event = BT.radioValue("event") || "wedding";
    var rel = BT.radioValue("relation") || "colleague";
    var close = BT.radioValue("closeness") || "mid";
    var attend = BT.radioValue("attend") || "yes";
    var venue = BT.radioValue("venue") || "standard";

    var table = event === "wedding" ? WEDDING : FUNERAL;
    var base = table[rel][close];
    var rows = [];
    rows.push({ k: (event === "wedding" ? "결혼식" : "장례식") + " · " + REL_LABEL[rel] + " 기준", v: base });

    if (event === "wedding") {
      var adj = ATTEND_ADJ[attend] || 0;
      if (adj !== 0) rows.push({ k: ATTEND_LABEL[attend] + " 조정", v: adj });
      if (venue === "hotel") rows.push({ k: "호텔·고급 예식장 조정", v: 50000 });
    } else {
      rows.push({ k: "장례식은 식대·장소를 따지지 않음", v: 0 });
    }

    var raw = base;
    rows.forEach(function (r, i) { if (i > 0) raw += r.v; });
    var amount = snap(raw);
    var range = neighbors(amount);

    return {
      event: event, rel: rel, close: close, attend: attend, venue: venue,
      base: base, raw: raw, amount: amount, range: range, rows: rows
    };
  }

  function reasonText(r) {
    var parts = [];
    if (r.event === "wedding") {
      parts.push("결혼식 " + (r.attend === "yes" ? "참석" : "불참") + "·" + REL_LABEL[r.rel] + " 기준으로 " + BT.moneyText(r.base) + "이 가장 흔합니다");
      if (r.rel === "family") parts.push("가족·가까운 친척은 집안에서 정한 금액을 먼저 확인하세요");
      if (r.attend === "yes") parts.push("식사 비용(1인 약 5만 9천 원)을 생각하면 식대보다 적게 내지는 않는 편이 좋습니다");
      else parts.push("식사를 하지 않으므로 참석할 때보다 한 단계 낮춥니다");
      if (r.venue === "hotel") parts.push("호텔·고급 예식장은 식대가 높아 한 단계 올렸습니다");
    } else {
      parts.push("장례식은 식대를 따지지 않고 관계의 거리로 정합니다");
      parts.push(REL_LABEL[r.rel] + "·" + CLOSE_LABEL[r.close] + " 기준 " + BT.moneyText(r.base) + "이 무난합니다");
      if (r.rel === "family") parts.push("가까운 가족은 장례비 분담 성격이라 집안 기준이 우선입니다");
    }
    if (r.rel === "colleague" || r.rel === "senior") parts.push("부서에서 함께 걷는다면 그 금액을 따르는 것이 가장 편합니다");
    return parts.join(". ") + ".";
  }

  function render() {
    var r = compute();
    var eventName = r.event === "wedding" ? "축의금" : "부의금";

    el("amount").innerHTML = BT.comma(r.amount / 10000) + "<small>만 원</small>";
    el("range").textContent = BT.moneyText(r.range.low) + " ~ " + BT.moneyText(r.range.high) + " 사이";
    el("verdictBadge").textContent = eventName + " 참고 금액";
    el("reason").textContent = reasonText(r);

    var html = r.rows.map(function (row, i) {
      var val = i === 0
        ? BT.comma(row.v) + "원"
        : (row.v === 0 ? "조정 없음" : (row.v > 0 ? "+" : "−") + BT.comma(Math.abs(row.v)) + "원");
      return '<div class="r-row"><span class="r-k">' + row.k + '</span><span class="r-dots"></span><span class="r-v">' + val + "</span></div>";
    }).join("");
    html += '<div class="r-row is-total"><span class="r-k">추천 금액</span><span class="r-dots"></span><span class="r-v">' + BT.comma(r.amount) + "원</span></div>";
    el("receipt").innerHTML = html;

    var cands = [30000, 50000, 100000, 150000, 200000, 300000];
    el("candidates").innerHTML = cands.map(function (c) {
      return '<span class="cand' + (c === r.amount ? " is-best" : "") + '">' + BT.moneyText(c) + "</span>";
    }).join("");

    var summary = [
      "[봉투각] " + eventName + " 진단 결과",
      "· 경조사: " + (r.event === "wedding" ? "결혼식" : "장례식"),
      "· 관계: " + REL_LABEL[r.rel] + " / 친밀도: " + CLOSE_LABEL[r.close],
      "· 참석: " + (r.event === "wedding" ? ATTEND_LABEL[r.attend] : ATTEND_LABEL_FUNERAL[r.attend]) + (r.event === "wedding" ? " / 장소: " + VENUE_LABEL[r.venue] : ""),
      "· 추천: " + BT.moneyText(r.amount) + " (" + BT.moneyText(r.range.low) + "~" + BT.moneyText(r.range.high) + " 사이)",
      "· 이유: " + reasonText(r),
      "· 기준: 2026년 공개 조사·관례 참고 (pogo-obaksa.github.io/bongtu/gift.html)"
    ].join("\n");

    el("copyText").value = summary;
    BT.setShare(el("shareBtn"), eventName + " " + BT.moneyText(r.amount) + " 추천 — 봉투각");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = el("giftForm");
    if (!form) return;

    form.addEventListener("change", function (e) {
      if (e.target.name === "event") {
        var isFuneral = e.target.value === "funeral";
        el("venueField").hidden = isFuneral;
        el("attendHelp").textContent = isFuneral
          ? "장례식은 식대를 따지지 않아 참석 여부로 금액을 크게 조정하지 않습니다."
          : "식사 여부에 따라 한 단계 조정합니다.";
      }
      render();
    });

    el("giftForm").addEventListener("submit", function (e) {
      e.preventDefault();
      render();
      el("result").scrollIntoView({ behavior: "smooth", block: "start" });
      BT.toast("금액을 다시 계산했어요");
    });

    render();
  });
})();
