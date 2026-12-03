/* 봉투각 — 경조사 봉투 작성 가이드 & 미리보기 */
(function () {
  "use strict";

  var BT = window.BT;

  var PRESETS = {
    wedding: {
      name: "결혼",
      options: [
        { v: "祝 結婚", label: "祝 結婚 (축 결혼)" },
        { v: "祝 華婚", label: "祝 華婚 (축 화혼)" },
        { v: "祝 婚姻", label: "祝 婚姻 (축 혼인)" }
      ]
    },
    funeral: {
      name: "장례",
      options: [
        { v: "賻 儀", label: "賻 儀 (부의)" },
        { v: "謹 弔", label: "謹 弔 (근조)" },
        { v: "追 慕", label: "追 慕 (추모)" }
      ]
    },
    birthday: {
      name: "돌·백일",
      options: [
        { v: "祝 壽", label: "祝 壽 (축 수)" },
        { v: "祝 百日", label: "祝 百日 (축 백일)" }
      ]
    },
    opening: {
      name: "개업",
      options: [
        { v: "祝 發展", label: "祝 發展 (축 발전)" },
        { v: "祝 開業", label: "祝 開業 (축 개업)" }
      ]
    }
  };

  var side = "front";

  function el(id) { return document.getElementById(id); }

  function hasHanja(text) { return /[\u4e00-\u9fff]/.test(text); }

  function currentEvent() { return BT.radioValue("envEvent") || "wedding"; }

  function fillOptions() {
    var kind = currentEvent();
    var select = el("phrase");
    select.innerHTML = PRESETS[kind].options.map(function (o) {
      return '<option value="' + o.v + '">' + o.label + "</option>";
    }).join("");
    render();
  }

  function summaryText() {
    var kind = PRESETS[currentEvent()].name;
    var phrase = el("phrase").value;
    var org = el("envOrg").value.trim();
    var name = el("envName").value.trim() || "이름";
    return [
      "[봉투각] 봉투 작성 요약",
      "· 종류: " + kind,
      "· 앞면: " + phrase + " (가운데 세로쓰기)",
      "· 뒷면: " + (org ? org + " / " : "") + name + " (왼쪽 아래 세로쓰기)",
      "· 규격: 100 × 205mm 장방형 봉투",
      "· 펜: 검정. 금액은 봉투에 쓰지 않습니다.",
      "· 기준: pogo-obaksa.github.io/bongtu/envelope.html"
    ].join("\n");
  }

  function render() {
    var phrase = el("phrase").value || PRESETS[currentEvent()].options[0].v;
    var org = el("envOrg").value.trim();
    var name = el("envName").value.trim() || "이름";

    var front = el("frontText");
    front.textContent = phrase;
    front.classList.toggle("is-hangul", !hasHanja(phrase));

    el("senderOrg").textContent = org ? org + " " : "";
    el("senderName").textContent = name;

    el("env").classList.toggle("is-back", side === "back");
    el("tabFront").classList.toggle("is-on", side === "front");
    el("tabBack").classList.toggle("is-on", side === "back");
    el("tabFront").setAttribute("aria-selected", side === "front" ? "true" : "false");
    el("tabBack").setAttribute("aria-selected", side === "back" ? "true" : "false");
    el("envCaption").textContent = side === "front"
      ? "앞면 · 문구를 가운데에 세로로 씁니다"
      : "뒷면 · 왼쪽 아래에 소속과 이름을 세로로 씁니다";

    el("copyText").value = summaryText();
    BT.setShare(el("shareBtn"), PRESETS[currentEvent()].name + " 봉투는 " + phrase + " — 봉투각");
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!el("env") || !el("phrase")) return;

    document.querySelectorAll('input[name="envEvent"]').forEach(function (input) {
      input.addEventListener("change", fillOptions);
    });

    ["phrase", "envOrg", "envName"].forEach(function (id) {
      el(id).addEventListener("input", render);
      el(id).addEventListener("change", render);
    });

    el("tabFront").addEventListener("click", function () { side = "front"; render(); });
    el("tabBack").addEventListener("click", function () { side = "back"; render(); });

    fillOptions();
  });
})();
