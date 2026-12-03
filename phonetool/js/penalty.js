/* 폰셈 — 약정 위약금·기변 타이밍 계산기 */
(function () {
  "use strict";

  var PT = window.PT;

  function el(id) { return document.getElementById(id); }
  function val(id) { return PT.num(el(id).value); }

  function type() { return PT.radioValue("contractType") || "subsidy"; }
  function months() { return Number(PT.radioValue("months") || 24); }

  /* 통신사 표준 산식
     공시지원금: 6개월(180일) 이전 전액, 이후 지원금 × 잔여개월 ÷ (약정개월 − 6)
     선택약정: 누적 할인액 기준, 24개월은 6개월 이전 100%·이후 잔여 ÷ 18,
              12개월은 3개월 이전 100%·이후 잔여 ÷ 9 */
  function penaltyAt(kind, total, elapsed, amount) {
    if (elapsed >= total) return 0;
    if (elapsed < 0) elapsed = 0;
    var remaining = total - elapsed;
    if (kind === "subsidy") {
      if (elapsed <= 6) return amount;
      return amount * remaining / (total - 6);
    }
    var received = amount * elapsed;
    var base = total === 12 ? 3 : 6;
    if (elapsed <= base) return received;
    return received * remaining / (total - base);
  }

  function fmt(n) { return PT.comma(Math.max(0, Math.round(n))); }

  function render() {
    var kind = type();
    var total = months();
    var elapsed = Math.min(Math.max(val("elapsed"), 0), total);
    var amount = val("amount");

    el("amountLabel").textContent = kind === "subsidy" ? "받은 지원금 (공통+추가)" : "월 할인액 (요금제 25%)";
    el("amountHelp").textContent = kind === "subsidy"
      ? "단말기를 살 때 받은 공통지원금과 추가지원금의 합계입니다."
      : "요금제 월정액의 25%입니다. 예: 99,000원 요금제 → 24,750원.";
    el("elapsedMax").textContent = String(total);
    if (elapsed > total) el("elapsed").value = String(total);

    var now = penaltyAt(kind, total, elapsed, amount);
    var in3 = penaltyAt(kind, total, Math.min(elapsed + 3, total), amount);
    var in6 = penaltyAt(kind, total, Math.min(elapsed + 6, total), amount);
    var at12 = penaltyAt(kind, total, Math.min(12, total), amount);

    el("penaltyAmount").innerHTML = fmt(now) + "<small>원</small>";
    el("penaltyCap").textContent = kind === "subsidy"
      ? "공시지원금 반환금 · " + elapsed + "개월 사용"
      : "선택약정 할인반환금 · " + elapsed + "개월 사용";

    var verdict = el("verdictBadge");
    var reason = el("reason");
    if (now === 0 && elapsed >= total) {
      verdict.textContent = "약정 만료 · 반환금 없음";
      reason.textContent = "약정 기간이 끝나 반환금이 0원입니다. 해지·기변해도 위약금이 없습니다.";
    } else if (now === 0) {
      verdict.textContent = "반환금 0원";
      reason.textContent = "아직 받은 요금 할인이 없어 반환금이 0원입니다. "
        + "다만 지원금을 받은 약정이라면 해지 시 지원금 반환금이 따로 생길 수 있으니 계약서를 확인하세요.";
    } else if (elapsed < (kind === "subsidy" ? 6 : (total === 12 ? 3 : 6))) {
      verdict.textContent = "초기 해지 구간 · 반환금 100%";
      reason.textContent = "지금 해지하면 받은 혜택 전액을 돌려줘야 합니다. " +
        ((kind === "subsidy" ? 6 : (total === 12 ? 3 : 6)) - elapsed) + "개월만 더 채우면 반환금이 줄어듭니다.";
    } else if (total - elapsed <= 3) {
      verdict.textContent = "약정 만료 임박";
      reason.textContent = "남은 기간이 " + (total - elapsed) + "개월입니다. 기다리면 지금(" + fmt(now) + "원)보다 " +
        fmt(now - penaltyAt(kind, total, total, amount)) + "원 아낄 수 있습니다.";
    } else {
      verdict.textContent = "중도 해지 구간";
      reason.textContent = "지금 해지하면 " + fmt(now) + "원, 3개월 뒤에는 " + fmt(in3) + "원, 6개월 뒤에는 " +
        fmt(in6) + "원입니다. 급하지 않다면 남은 기간을 채우는 편이 낫습니다.";
    }

    el("nowLabel").textContent = "지금 (" + elapsed + "개월 사용)";
    el("nowVal").textContent = fmt(now) + "원";
    el("elapsed").max = String(total);
    el("m3Val").textContent = fmt(in3) + "원";
    el("m6Val").textContent = fmt(in6) + "원";
    el("endVal").textContent = "0원";
    el("m3Label").textContent = (elapsed + 3 >= total ? "약정 만료" : (elapsed + 3) + "개월 사용");
    el("m6Label").textContent = (elapsed + 6 >= total ? "약정 만료" : (elapsed + 6) + "개월 사용");

    /* 월별 반환금 막대 */
    var max = 0;
    var series = [];
    for (var m = 0; m <= total; m++) {
      var v = penaltyAt(kind, total, m, amount);
      series.push(v);
      if (v > max) max = v;
    }
    el("miniChart").innerHTML = series.map(function (v, i) {
      var h = max > 0 ? Math.max(2, Math.round((v / max) * 100)) : 2;
      return '<span class="col' + (i === elapsed ? " is-now" : "") + '" title="' + i + "개월: " + fmt(v) + '원">' +
        '<span style="height:' + h + '%"></span></span>';
    }).join("");
    el("chartScale").textContent = "최고 " + fmt(max) + "원";

    var peak = series.indexOf(max);
    el("peakNote").textContent = max > 0
      ? "가장 높은 시점은 " + peak + "개월째(" + fmt(max) + "원)입니다. " +
        (kind === "choice" ? "선택약정 반환금은 중간에 가장 높고 끝으로 갈수록 줄어듭니다." : "공시지원금 반환금은 6개월 이후부터 줄어듭니다.")
      : "반환금이 발생하지 않는 조건입니다.";

    var tip = el("timingTip");
    if (kind === "subsidy") {
      tip.innerHTML = "<strong>기변 타이밍:</strong> 공시지원금 약정은 6개월이 지나면 반환금이 줄고, 통신사에 따라 <strong>18개월 이후 같은 통신사 기기변경</strong>이면 위약금을 유예해 주기도 합니다. 번호이동은 유예되지 않는 경우가 많으니 통신사에 확인하세요.";
    } else {
      tip.innerHTML = "<strong>기변 타이밍:</strong> 선택약정은 6개월(12개월 약정은 3개월)이 지나면 반환금이 누적 할인액 비율로 줄어듭니다. 같은 통신사 기기변경은 약정이 승계될 수 있고, 번호이동·해지는 반환금이 청구됩니다.";
    }

    var summary = [
      "[폰셈] 약정 위약금 계산",
      "· 약정: " + (kind === "subsidy" ? "공시지원금" : "선택약정 25%") + " / " + total + "개월 중 " + elapsed + "개월 사용",
      "· 기준 금액: " + PT.won(amount) + (kind === "choice" ? " (월 할인)" : " (지원금)"),
      "· 지금 해지 시 예상 반환금: " + fmt(now) + "원",
      "· 3개월 후: " + fmt(in3) + "원 / 6개월 후: " + fmt(in6) + "원",
      "· 기준: pogo-obaksa.github.io/phonetool/penalty.html"
    ].join("\n");
    el("copyText").value = summary;
    PT.setShare(el("shareBtn"), "예상 위약금 " + fmt(now) + "원 — 폰셈");
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!el("penaltyForm")) return;

    document.querySelectorAll('input[name="contractType"]').forEach(function (input) {
      input.addEventListener("change", function () {
        var isChoice = input.value === "choice";
        el("amount").value = isChoice ? "24,750" : "400,000";
        render();
      });
    });

    el("penaltyForm").addEventListener("input", function (e) {
      if (e.target.matches("input[data-money], #elapsed")) render();
    });
    el("penaltyForm").addEventListener("change", render);
    el("penaltyForm").addEventListener("submit", function (e) {
      e.preventDefault();
      render();
      el("result").scrollIntoView({ behavior: "smooth", block: "start" });
      PT.toast("위약금을 다시 계산했어요");
    });

    render();
  });
})();
