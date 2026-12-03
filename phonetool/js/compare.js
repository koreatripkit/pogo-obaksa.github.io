/* 폰셈 — 자급제+알뜰폰 vs 통신사 24개월 총액 비교 */
(function () {
  "use strict";

  var PT = window.PT;
  var MONTHS = 24;

  var PRESETS = {
    flagship: { devicePrice: 1690000, ownPrice: 1390000, subsidy: 500000, extra: 150000, planPrice: 110000, mvnoPrice: 33000 },
    budget: { devicePrice: 690000, ownPrice: 590000, subsidy: 250000, extra: 100000, planPrice: 55000, mvnoPrice: 22000 }
  };

  function el(id) { return document.getElementById(id); }
  function val(id) { return PT.num(el(id).value); }

  function applyPreset(key) {
    var p = PRESETS[key];
    if (!p) return;
    el("devicePrice").value = PT.comma(p.devicePrice);
    el("ownPrice").value = PT.comma(p.ownPrice);
    el("subsidy").value = PT.comma(p.subsidy);
    el("extra").value = PT.comma(p.extra);
    el("planPrice").value = PT.comma(p.planPrice);
    el("mvnoPrice").value = PT.comma(p.mvnoPrice);
  }

  function compute() {
    var devicePrice = val("devicePrice");
    var ownPrice = val("ownPrice");
    var subsidy = val("subsidy");
    var extra = val("extra");
    var planPrice = val("planPrice");
    var mvnoPrice = val("mvnoPrice");

    var telDevice = Math.max(0, devicePrice - subsidy - extra);
    var telPlan = planPrice * MONTHS;
    var telTotal = telDevice + telPlan;

    var ownDevice = ownPrice;
    var ownPlan = mvnoPrice * MONTHS;
    var ownTotal = ownDevice + ownPlan;

    var diff = telTotal - ownTotal;
    var winner = diff > 0 ? "own" : (diff < 0 ? "tel" : "tie");
    var mvnoMax = Math.floor((telTotal - ownDevice) / MONTHS);

    return {
      devicePrice: devicePrice, ownPrice: ownPrice, subsidy: subsidy, extra: extra,
      planPrice: planPrice, mvnoPrice: mvnoPrice,
      telDevice: telDevice, telPlan: telPlan, telTotal: telTotal,
      ownDevice: ownDevice, ownPlan: ownPlan, ownTotal: ownTotal,
      diff: diff, winner: winner, mvnoMax: mvnoMax
    };
  }

  function render() {
    var r = compute();
    var max = Math.max(r.telTotal, r.ownTotal) || 1;

    el("ownDevice").textContent = PT.won(r.ownDevice);
    el("ownPlan").textContent = PT.won(r.ownPlan);
    el("ownTotal").textContent = PT.won(r.ownTotal);
    el("ownMonthly").textContent = PT.won(r.ownTotal / MONTHS);
    el("telDevice").textContent = PT.won(r.telDevice);
    el("telPlan").textContent = PT.won(r.telPlan);
    el("telTotal").textContent = PT.won(r.telTotal);
    el("telMonthly").textContent = PT.won(r.telTotal / MONTHS);

    el("telSupport").textContent = "공통지원금 " + PT.comma(r.subsidy) + "원 + 추가지원금 " + PT.comma(r.extra) + "원";

    el("barOwn").style.width = Math.round((r.ownTotal / max) * 100) + "%";
    el("barTel").style.width = Math.round((r.telTotal / max) * 100) + "%";
    el("barOwnV").textContent = PT.won(r.ownTotal);
    el("barTelV").textContent = PT.won(r.telTotal);

    var badge = el("winnerBadge");
    var reason = el("reason");
    var diffAbs = Math.abs(r.diff);

    if (r.winner === "own") {
      badge.textContent = "자급제+알뜰폰이 24개월에 " + PT.comma(diffAbs) + "원 저렴 (월 " + PT.comma(diffAbs / MONTHS) + "원)";
      reason.textContent = "통신사 지원금 " + PT.comma(r.subsidy + r.extra) + "원을 받아도, 월 요금 차이 " +
        PT.comma((r.planPrice - r.mvnoPrice) * MONTHS) + "원(24개월)이 더 큽니다. 알뜰폰 월 요금이 " +
        PT.comma(r.mvnoMax) + "원 이하면 자급제+알뜰폰 쪽이 유리합니다.";
    } else if (r.winner === "tel") {
      badge.textContent = "통신사 약정이 24개월에 " + PT.comma(diffAbs) + "원 저렴 (월 " + PT.comma(diffAbs / MONTHS) + "원)";
      reason.textContent = "통신사 지원금 " + PT.comma(r.subsidy + r.extra) + "원이 월 요금 차이(" +
        PT.comma((r.planPrice - r.mvnoPrice) * MONTHS) + "원/24개월)보다 큽니다. 요금제를 낮출 수 있다면 다시 계산해 보세요.";
    } else {
      badge.textContent = "두 방법의 24개월 총액이 같습니다";
      reason.textContent = "단말기 가격 차이와 24개월 요금 차이가 정확히 상쇄됩니다. 데이터 사용량과 결합할인을 함께 보세요.";
    }

    el("telTotal").classList.toggle("is-win", r.winner === "tel");
    el("ownTotal").classList.toggle("is-win", r.winner === "own");
    el("telHead").classList.toggle("is-win", r.winner === "tel");
    el("ownHead").classList.toggle("is-win", r.winner === "own");

    var summary = [
      "[폰셈] 자급제+알뜰폰 vs 통신사 24개월 비교",
      "· 단말기: 출고가 " + PT.won(r.devicePrice) + " / 자급제 구매가 " + PT.won(r.ownPrice),
      "· 통신사: 공통지원금 " + PT.won(r.subsidy) + " + 추가지원금 " + PT.won(r.extra) + " → 실구매 " + PT.won(r.telDevice),
      "· 요금: 통신사 월 " + PT.won(r.planPrice) + " / 알뜰폰 월 " + PT.won(r.mvnoPrice),
      "· 24개월 총액: 자급제+알뜰폰 " + PT.won(r.ownTotal) + " / 통신사 " + PT.won(r.telTotal),
      "· 결론: " + badge.textContent,
      "· 기준: pogo-obaksa.github.io/phonetool/compare.html"
    ].join("\n");

    el("copyText").value = summary;
    PT.setShare(el("shareBtn"), "24개월 통신비 " + PT.won(r.ownTotal) + " vs " + PT.won(r.telTotal) + " — 폰셈");
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!el("compareForm")) return;

    document.querySelectorAll('input[name="preset"]').forEach(function (input) {
      input.addEventListener("change", function () {
        applyPreset(input.value);
        render();
      });
    });

    el("compareForm").addEventListener("input", function (e) {
      if (e.target.matches("input[data-money]")) {
        // 직접 고치면 프리셋 선택을 '직접 입력'으로
        var custom = document.querySelector('input[name="preset"][value="custom"]');
        if (custom && !custom.checked && e.target.id !== "noop") {
          custom.checked = true;
          document.querySelectorAll('input[name="preset"]').forEach(function (i) {
            var label = i.closest("label");
            if (label) label.classList.toggle("is-on", i.checked);
          });
        }
        render();
      }
    });
    el("compareForm").addEventListener("change", render);

    el("compareForm").addEventListener("submit", function (e) {
      e.preventDefault();
      render();
      el("result").scrollIntoView({ behavior: "smooth", block: "start" });
      PT.toast("24개월 총액을 다시 계산했어요");
    });

    render();
  });
})();
