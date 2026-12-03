/* 봉투각 — 가족 호칭·촌수 검색기 */
(function () {
  "use strict";

  var CATS = ["전체", "친가", "외가", "시댁", "처가", "우리집"];
  var currentCat = "전체";
  var query = "";

  function norm(text) {
    return String(text == null ? "" : text).toLowerCase().replace(/[\s·,.\-()]/g, "");
  }

  function haystack(item) {
    var parts = [item.t, item.h, item.cat, item.rel, item.call, item.refer, (item.keys || []).join(" ")];
    return norm(parts.join(" "));
  }

  function matches(item) {
    if (currentCat !== "전체" && item.cat !== currentCat) return false;
    if (!query) return true;
    var hay = haystack(item);
    return query.split(" ").filter(Boolean).every(function (word) {
      return hay.indexOf(norm(word)) !== -1;
    });
  }

  function card(item) {
    var chonClass = item.inlaw ? "chon is-inlaw" : "chon";
    return '<article class="term">' +
      '<div class="term-top"><h3>' + item.t + ' <span class="hanja">' + item.h + "</span></h3>" +
      '<span class="' + chonClass + '">' + item.chon + "</span></div>" +
      '<p class="rel">' + item.rel + "</p>" +
      "<dl>" +
      "<dt>직접 부르는 말</dt><dd>" + item.call + "</dd>" +
      "<dt>남에게 지칭</dt><dd>" + item.refer + "</dd>" +
      "</dl>" +
      (item.tip ? '<p class="tip">' + item.tip + "</p>" : "") +
      "</article>";
  }

  function score(item) {
    if (!query) return 0;
    var q = norm(query);
    if (norm(item.t) === q) return 0;
    var keys = (item.keys || []).map(norm);
    if (keys.indexOf(q) !== -1) return 1;
    if (norm(item.t).indexOf(q) !== -1) return 2;
    if (keys.some(function (k) { return k.indexOf(q) !== -1; })) return 3;
    return 4;
  }

  function render() {
    var grid = document.getElementById("termGrid");
    var list = window.TERMS.filter(matches);
    if (query) {
      list = list.map(function (item, i) { return { item: item, i: i, s: score(item) }; })
        .sort(function (a, b) { return a.s - b.s || a.i - b.i; })
        .map(function (x) { return x.item; });
    }
    grid.innerHTML = list.length
      ? list.map(card).join("")
      : '<p class="term-empty">“' + (query || "검색어") + '”에 맞는 호칭을 찾지 못했어요. “남편 누나”, “외숙모”, “처남”처럼 관계를 풀어서 검색해 보세요.</p>';

    var status = document.getElementById("searchStatus");
    status.textContent = (currentCat === "전체" ? "전체" : currentCat) + " " + list.length + "개" +
      (query ? " · “" + query + "” 검색 결과" : "");

    document.querySelectorAll("#termFilters .filter").forEach(function (btn) {
      btn.classList.toggle("is-on", btn.getAttribute("data-cat") === currentCat);
      btn.setAttribute("aria-pressed", btn.getAttribute("data-cat") === currentCat ? "true" : "false");
    });
  }

  function counts() {
    var all = window.TERMS.length;
    CATS.forEach(function (cat) {
      var el = document.querySelector('#termFilters .filter[data-cat="' + cat + '"] .count');
      if (!el) return;
      el.textContent = cat === "전체" ? all : window.TERMS.filter(function (t) { return t.cat === cat; }).length;
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!window.TERMS || !document.getElementById("termGrid")) return;
    counts();

    document.getElementById("termFilters").addEventListener("click", function (e) {
      var btn = e.target.closest(".filter");
      if (!btn) return;
      currentCat = btn.getAttribute("data-cat");
      render();
    });

    var input = document.getElementById("termSearch");
    input.addEventListener("input", function () {
      query = input.value.trim();
      render();
    });

    document.getElementById("clearSearch") && document.getElementById("clearSearch").addEventListener("click", function () {
      input.value = "";
      query = "";
      input.focus();
      render();
    });

    render();
  });
})();
