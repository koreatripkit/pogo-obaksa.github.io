/* 프롬프트랩 — Suno·Kling 프롬프트 조립 */
(function () {
  "use strict";

  var D = window.PL;
  var lang = (document.documentElement.lang || "ko").toLowerCase().indexOf("en") === 0 ? "en" : "ko";

  var T = {
    ko: {
      copyFail: "복사에 실패했어요. 직접 선택해 주세요",
      shareFallback: "프롬프트를 복사했어요. 원하는 곳에 붙여 넣으세요",
      shareFail: "공유를 취소했어요"
    },
    en: {
      copyFail: "Couldn’t copy. Please select the text and copy it.",
      shareFallback: "Prompt copied. Paste it wherever you need it.",
      shareFail: "Share cancelled."
    }
  }[lang];

  var toastTimer = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function toast(message) {
    var el = $("#plToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "plToast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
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
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copy(text, okMessage) {
    var value = String(text || "");
    if (!value) { toast(T.copyFail); return Promise.resolve(false); }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value).then(function () {
        toast(okMessage); return true;
      }, function () {
        var ok = fallbackCopy(value);
        toast(ok ? okMessage : T.copyFail);
        return ok;
      });
    }
    var ok = fallbackCopy(value);
    toast(ok ? okMessage : T.copyFail);
    return Promise.resolve(ok);
  }

  function share(title, text) {
    if (navigator.share) {
      return navigator.share({ title: title, text: text, url: window.location.href }).catch(function (err) {
        if (err && err.name !== "AbortError") copy(text, T.shareFallback);
      });
    }
    return copy(text, T.shareFallback);
  }

  /* ---------- 선택 상태 ---------- */

  function checkedValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }

  function checkedList(name) {
    return $$('input[name="' + name + '"]:checked').map(function (el) { return el.value; });
  }

  function setRadio(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) el.checked = true;
  }

  function setChecked(name, values) {
    var wanted = values || [];
    $$('input[name="' + name + '"]').forEach(function (el) {
      el.checked = wanted.indexOf(el.value) !== -1;
    });
  }

  function syncSegs(root) {
    $$(".seg", root || document).forEach(function (seg) {
      $$("label", seg).forEach(function (label) {
        var input = label.querySelector("input");
        label.classList.toggle("is-on", !!(input && input.checked));
      });
    });
  }

  function clearPresets(container) {
    $$(".preset", container).forEach(function (btn) { btn.classList.remove("is-on"); });
  }

  function markPreset(container, id) {
    clearPresets(container);
    var btn = $('.preset[data-preset="' + id + '"]', container);
    if (btn) btn.classList.add("is-on");
  }

  /* ---------- 문장 만들기 ---------- */

  function joinList(items) {
    var list = items.filter(Boolean);
    if (list.length === 0) return "";
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + " and " + list[1];
    return list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
  }

  function sunoState() {
    return {
      genre: checkedValue("sunoGenre") || "pop",
      vocal: checkedValue("sunoVocal") || "female",
      mood: checkedValue("sunoMood") || "warm",
      instruments: checkedList("sunoInst"),
      bpm: parseInt(($("#sunoBpm") || {}).value, 10) || 100,
      flavor: (function () {
        var on = $(".preset.is-on", $("#sunoPresets"));
        var id = on ? on.getAttribute("data-preset") : "";
        return (id && D.suno.presets[id] && D.suno.presets[id].flavor) || "";
      })()
    };
  }

  function klingState() {
    var el = $("#klingSubject");
    var subject = el ? el.value.replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "") : "";
    return {
      subject: subject || "a quiet everyday scene",
      camera: checkedValue("klingCamera") || "zoom",
      light: checkedValue("klingLight") || "morning",
      look: checkedValue("klingLook") || "photo",
      ratio: checkedValue("klingRatio") || "9:16"
    };
  }

  function buildSunoStyle(s) {
    var g = D.suno.genres[s.genre] || D.suno.genres.pop;
    var parts = [];
    if (s.flavor) parts.push(s.flavor);
    parts.push((D.suno.moods[s.mood] || D.suno.moods.warm) + " " + g.word);
    parts.push(D.suno.vocals[s.vocal] || D.suno.vocals.female);
    var insts = s.instruments.map(function (id) { return D.suno.instruments[id]; });
    if (insts.length) parts.push(joinList(insts));
    parts.push(s.bpm + " BPM");
    parts.push(g.prod);
    return parts.join(", ");
  }

  function buildKlingPrompt(k) {
    var camera = D.kling.cameras[k.camera] || D.kling.cameras.zoom;
    var light = D.kling.lights[k.light] || D.kling.lights.morning;
    var look = D.kling.looks[k.look] || D.kling.looks.photo;
    var ratio = D.kling.ratios[k.ratio] || D.kling.ratios["9:16"];
    return ratio + " shot of " + k.subject + ". " +
      "Camera: " + camera + ". " +
      "Lighting: " + light + ". " +
      "Look: " + look + ". " +
      "Smooth steady motion, consistent subject and details across frames, natural colors, no text or watermark.";
  }

  function buildKlingNegative(k) {
    var seen = {};
    var out = [];
    D.kling.negativeBase.concat(D.kling.negativeByLook[k.look] || []).forEach(function (word) {
      var key = word.toLowerCase();
      if (!seen[key]) { seen[key] = true; out.push(word); }
    });
    return out.join(", ");
  }

  function renderSuno() {
    var s = sunoState();
    var styleEl = $("#sunoStyleText");
    var lyricsEl = $("#sunoLyricsText");
    var bpmOut = $("#bpmValue");
    if (bpmOut) bpmOut.textContent = s.bpm + " BPM";
    if (styleEl) styleEl.textContent = buildSunoStyle(s);
    if (lyricsEl) lyricsEl.textContent = D.suno.lyrics[lang] || D.suno.lyrics.ko;
  }

  function renderKling() {
    var k = klingState();
    var p = $("#klingPromptText");
    var n = $("#klingNegText");
    if (p) p.textContent = buildKlingPrompt(k);
    if (n) n.textContent = buildKlingNegative(k);
  }

  function renderAll() {
    renderSuno();
    renderKling();
  }

  /* ---------- 프리셋 ---------- */

  function applySunoPreset(id) {
    var p = D.suno.presets[id];
    if (!p) return;
    setRadio("sunoGenre", p.genre);
    setRadio("sunoVocal", p.vocal);
    setRadio("sunoMood", p.mood);
    setChecked("sunoInst", p.instruments);
    var bpm = $("#sunoBpm");
    if (bpm) bpm.value = String(p.bpm);
    markPreset($("#sunoPresets"), id);
    syncSegs($("#sunoForm"));
    renderSuno();
  }

  function applyKlingPreset(id) {
    var p = D.kling.presets[id];
    if (!p) return;
    var subject = $("#klingSubject");
    if (subject) subject.value = p.subject;
    setRadio("klingCamera", p.camera);
    setRadio("klingLight", p.light);
    setRadio("klingLook", p.look);
    setRadio("klingRatio", p.ratio);
    markPreset($("#klingPresets"), id);
    syncSegs($("#klingForm"));
    renderKling();
  }

  function addKeyword(text) {
    var el = $("#klingSubject");
    if (!el) return;
    var current = el.value.replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "");
    if (!current) {
      el.value = text;
    } else if (current.toLowerCase().indexOf(text.toLowerCase()) === -1) {
      el.value = current + ", " + text;
    }
    clearPresets($("#klingPresets"));
    el.focus();
    renderKling();
  }

  /* ---------- 이벤트 ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    var sunoForm = $("#sunoForm");
    var klingForm = $("#klingForm");

    if (sunoForm) {
      sunoForm.addEventListener("change", function () {
        clearPresets($("#sunoPresets"));
        // 장르·보컬·분위기를 직접 바꾸면 프리셋의 flavor는 더 이상 맞지 않는다
        renderSuno();
        syncSegs(sunoForm);
      });
      sunoForm.addEventListener("input", function (e) {
        if (e.target && e.target.id === "sunoBpm") {
          clearPresets($("#sunoPresets"));
          renderSuno();
        }
      });
    }

    if (klingForm) {
      klingForm.addEventListener("change", function () {
        clearPresets($("#klingPresets"));
        renderKling();
        syncSegs(klingForm);
      });
      klingForm.addEventListener("input", function (e) {
        if (e.target && e.target.id === "klingSubject") {
          clearPresets($("#klingPresets"));
          renderKling();
        }
      });
    }

    var sunoPresets = $("#sunoPresets");
    if (sunoPresets) {
      sunoPresets.addEventListener("click", function (e) {
        var btn = e.target.closest(".preset");
        if (btn) applySunoPreset(btn.getAttribute("data-preset"));
      });
    }

    var klingPresets = $("#klingPresets");
    if (klingPresets) {
      klingPresets.addEventListener("click", function (e) {
        var btn = e.target.closest(".preset");
        if (btn) applyKlingPreset(btn.getAttribute("data-preset"));
      });
    }

    var chips = $("#klingChips");
    if (chips) {
      chips.addEventListener("click", function (e) {
        var btn = e.target.closest(".kw-chip");
        if (btn) addKeyword(btn.getAttribute("data-kw"));
      });
    }

    document.addEventListener("click", function (e) {
      var copyBtn = e.target.closest("[data-copy]");
      if (copyBtn) {
        var target = document.getElementById(copyBtn.getAttribute("data-copy"));
        var text = target ? target.textContent : "";
        copy(text, copyBtn.getAttribute("data-copy-msg") || "복사했어요").then(function (ok) {
          if (!ok) return;
          copyBtn.classList.add("is-clicked");
          setTimeout(function () { copyBtn.classList.remove("is-clicked"); }, 1200);
        });
        return;
      }
      var shareBtn = e.target.closest("[data-share]");
      if (shareBtn) {
        var shareTarget = document.getElementById(shareBtn.getAttribute("data-share"));
        var shareText = shareTarget ? shareTarget.textContent : "";
        share(shareBtn.getAttribute("data-share-title") || document.title, shareText);
      }
    });

    // 기본값 정리: 프리셋 표시와 세그먼트 상태를 실제 선택값에 맞춘다
    var kballad = $("#sunoPresets");
    if (kballad && checkedValue("sunoGenre") === "ballad" && checkedValue("sunoMood") === "emotional") {
      markPreset(kballad, "kballad");
    }
    var baby = $("#klingPresets");
    if (baby && checkedValue("klingCamera") === "zoom" && checkedValue("klingRatio") === "9:16") {
      markPreset(baby, "baby");
    }

    syncSegs(document);
    renderAll();
  });

  window.PLApp = { render: renderAll, copy: copy, toast: toast };
})();
