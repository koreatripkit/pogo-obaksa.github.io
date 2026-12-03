/* 폰셈 — 공시지원금 vs 선택약정 25% 판독기 */
(function () {
  "use strict";

  var PT = window.PT;

  function el(id) { return document.getElementById(id); }
  function val(id) { return PT.num(el(id).value); }

  function calc(months) {
    var plan = val("planPrice");
    var subsidy = val("subsidy");
    var extra = val("extra");
    var choiceExtra = val("choiceExtra");
    var monthly = Math.round(plan * 0.25);

    var subsidyTotal = subsidy + extra;
    var choiceTotal = monthly * months + choiceExtra;
    return {
      plan: plan, months: months, monthly: monthly,
      subsidy: subsidy, extra: extra, choiceExtra: choiceExtra,
      subsidyTotal: subsidyTotal, choiceTotal: choiceTotal,
      diff: choiceTotal - subsidyTotal
    };
  }

  function render() {
    var months = Number(PT.radioValue("months") || 24);
    var r = calc(months);
    var r24 = calc(24);
    var r12 = calc(12);

    el("monthlyDiscount").textContent = PT.won(r.monthly);
    el("subsidyTotal").textContent = PT.won(r.subsidyTotal);
    el("subsidyGrand").textContent = PT.won(r.subsidyTotal);
    el("choiceDiscount").textContent = PT.won(r.monthly * r.months);
    el("choiceTotal").textContent = PT.won(r.choiceTotal);
    el("subsidySupport").textContent = "공통 " + PT.won(r.subsidy) + " + 추가 " + PT.won(r.extra);
    el("choiceSupport").textContent = r.choiceExtra ? "추가지원금 " + PT.won(r.choiceExtra) : "지원금 없음";
    el("sub24").textContent = PT.won(r24.subsidyTotal);
    el("choice24").textContent = PT.won(r24.choiceTotal);
    el("sub12").textContent = PT.won(r12.subsidyTotal);
    el("choice12").textContent = PT.won(r12.choiceTotal);
    el("rowTotalLabel").textContent = "총 혜택 (" + months + "개월)";

    var diff = r.diff;
    var badge = el("winnerBadge");
    var reason = el("reason");
    var abs = Math.abs(diff);

    if (diff > 0) {
      badge.textContent = "선택약정 25%가 " + months + "개월에 " + PT.comma(abs) + "원 더 유리";
      el("rowChoice").classList.add("is-win");
      el("rowSubsidy").classList.remove("is-win");
    } else if (diff < 0) {
      badge.textContent = "공시지원금이 " + months + "개월에 " + PT.comma(abs) + "원 더 유리";
      el("rowSubsidy").classList.add("is-win");
      el("rowChoice").classList.remove("is-win");
    } else {
      badge.textContent = "두 방식의 " + months + "개월 혜택이 같습니다";
      el("rowChoice").classList.remove("is-win");
      el("rowSubsidy").classList.remove("is-win");
    }

    var breakeven = r.monthly > 0 ? Math.round((r.subsidyTotal - r.choiceExtra) / (0.25 * months)) : 0;
    if (breakeven > 0) {
      reason.textContent = "손익분기 요금제는 월 " + PT.comma(breakeven) + "원입니다. 월 요금제가 이보다 비싸면 선택약정 25%가, " +
        "싸면 공시지원금이 유리합니다. 지금 입력한 요금제는 월 " + PT.comma(r.plan) + "원입니다.";
    } else {
      reason.textContent = "지원금이 커서 손익분기 요금제가 0원 아래입니다. 이 조건에서는 공시지원금이 유리합니다.";
    }

    el("diffNote").textContent = (diff >= 0 ? "+" : "−") + PT.comma(abs) + "원";

    var max = Math.max(r.choiceTotal, r.subsidyTotal, 1);
    el("barSubsidy").style.width = Math.round((r.subsidyTotal / max) * 100) + "%";
    el("barChoice").style.width = Math.round((r.choiceTotal / max) * 100) + "%";
    el("barSubsidyV").textContent = PT.won(r.subsidyTotal);
    el("barChoiceV").textContent = PT.won(r.choiceTotal);

    var summary = [
      "[폰셈] 공시지원금 vs 선택약정 25% (" + months + "개월)",
      "· 월 요금제: " + PT.won(r.plan) + " → 선택약정 할인 " + PT.won(r.monthly) + "/월",
      "· 공시지원금 방식: " + PT.won(r.subsidyTotal) + " (" + el("subsidySupport").textContent + ")",
      "· 선택약정 방식: " + PT.won(r.choiceTotal) + " (요금할인 " + PT.won(r.monthly * months) + " + 추가지원금 " + PT.won(r.choiceExtra) + ")",
      "· 결론: " + badge.textContent,
      "· 기준: pogo-obaksa.github.io/phonetool/subsidy.html"
    ].join("\n");

    el("copyText").value = summary;
    PT.setShare(el("shareBtn"), "공시지원금 vs 선택약정 " + months + "개월: " + badge.textContent);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!el("subsidyForm")) return;

    el("subsidyForm").addEventListener("input", function (e) {
      if (e.target.matches("input[data-money]")) render();
    });
    el("subsidyForm").addEventListener("change", render);
    el("subsidyForm").addEventListener("submit", function (e) {
      e.preventDefault();
      render();
      el("result").scrollIntoView({ behavior: "smooth", block: "start" });
      PT.toast("혜택을 다시 계산했어요");
    });

    render();
  });
})();
