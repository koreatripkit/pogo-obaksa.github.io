/* 폰셈 공통 스크립트 — 메뉴, 복사 토스트, 공유, 숫자 서식 */
(function () {
  "use strict";

  var toastTimer = null;

  function toast(message) {
    var el = document.getElementById("ptToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "ptToast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message || "복사했어요";
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2000);
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copy(text, message) {
    var value = text == null ? "" : String(text);
    if (!value) { toast("복사할 내용이 없어요"); return Promise.resolve(false); }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value).then(
        function () { toast(message || "복사했어요"); return true; },
        function () {
          var ok = fallbackCopy(value);
          toast(ok ? (message || "복사했어요") : "복사에 실패했어요. 직접 선택해 주세요");
          return ok;
        }
      );
    }
    var ok = fallbackCopy(value);
    toast(ok ? (message || "복사했어요") : "복사에 실패했어요. 직접 선택해 주세요");
    return Promise.resolve(ok);
  }

  function share(options) {
    var opt = options || {};
    var title = opt.title || document.title;
    var text = opt.text || "";
    var url = opt.url || window.location.href;
    if (navigator.share) {
      return navigator.share({ title: title, text: text, url: url }).catch(function (err) {
        if (err && err.name !== "AbortError") copy(url, "링크를 복사했어요. 원하는 곳에 붙여 넣으세요");
      });
    }
    return copy(url, "링크를 복사했어요. 원하는 곳에 붙여 넣으세요");
  }

  /* ---------- 숫자 ---------- */

  function num(value) {
    var n = Number(String(value == null ? "" : value).replace(/[^0-9.-]/g, ""));
    return isFinite(n) ? n : 0;
  }

  function comma(n) {
    return Math.round(num(n)).toLocaleString("ko-KR");
  }

  function won(n) { return comma(n) + "원"; }

  function manwon(n) {
    n = Math.round(num(n));
    if (n % 10000 === 0) return comma(n / 10000) + "만 원";
    return comma(n) + "원";
  }

  /* ---------- 계산기 UI ---------- */

  function bindSeg(root) {
    var scope = root || document;
    scope.querySelectorAll(".seg").forEach(function (seg) {
      var inputs = seg.querySelectorAll('input[type="radio"], input[type="checkbox"]');
      inputs.forEach(function (input) {
        input.addEventListener("change", function () {
          if (input.type === "radio") {
            inputs.forEach(function (other) {
              if (other !== input && other.type === "radio" && other.name === input.name) other.checked = false;
            });
          }
          inputs.forEach(function (other) {
            var label = other.closest("label");
            if (label) label.classList.toggle("is-on", other.checked);
          });
        });
      });
      inputs.forEach(function (input) {
        var label = input.closest("label");
        if (label) label.classList.toggle("is-on", input.checked);
      });
    });
  }

  function radioValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }

  /* 숫자 입력: blur 될 때 1,000 단위 쉼표 */
  function bindMoneyInputs(root) {
    (root || document).querySelectorAll("input[data-money]").forEach(function (input) {
      input.addEventListener("focus", function () {
        // 쉼표가 있어도 통째로 선택해 바로 덮어쓸 수 있게
        input.select();
      });
      input.addEventListener("blur", function () {
        var v = num(input.value);
        input.value = v ? comma(v) : "";
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  }

  function setShare(button, text) {
    if (button) button.setAttribute("data-share-text", text || "");
  }

  function bindCopyTargets(root) {
    (root || document).addEventListener("click", function (e) {
      var btn = e.target.closest("[data-copy-target]");
      if (!btn) return;
      var target = document.getElementById(btn.getAttribute("data-copy-target"));
      if (!target) return;
      var val = target.value != null ? target.value : target.textContent;
      copy(val.replace(/[ \t]+/g, " ").trim(), btn.getAttribute("data-copy-message") || "복사했어요");
    });
  }

  function bindShareButtons(root) {
    (root || document).addEventListener("click", function (e) {
      var btn = e.target.closest("[data-share-trigger]");
      if (!btn) return;
      share({
        title: btn.getAttribute("data-share-title") || document.title,
        text: btn.getAttribute("data-share-text") || "",
        url: btn.getAttribute("data-share-url") || window.location.href
      });
    });
  }

  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("mainNav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "닫기" : "메뉴";
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "메뉴";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    bindSeg(document);
    bindMoneyInputs(document);
    bindCopyTargets(document);
    bindShareButtons(document);
  });

  window.PT = {
    toast: toast,
    copy: copy,
    share: share,
    num: num,
    comma: comma,
    won: won,
    manwon: manwon,
    radioValue: radioValue,
    setShare: setShare,
    bindSeg: bindSeg
  };
})();
