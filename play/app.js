/* 🐵 오늘 뭐 하고 놀지? — 화면 그리기 + 체크 저장(localStorage) */
(function () {
  "use strict";

  var MONTHS = window.PLAY_MONTHS || [];
  var PLACES = window.PLAY_PLACES || { groups: [], refs: [], note: "", updated: "" };
  var REFS = window.PLAY_REFS || {};

  var BANDS = [
    { id: 1, icon: "🍼", title: "1~12개월 · 아기", word: "아기", from: 1, to: 12 },
    { id: 2, icon: "🐥", title: "13~24개월 · 걸음마", word: "걸음마", from: 13, to: 24 },
    { id: 3, icon: "🎒", title: "25~36개월 · 꼬마", word: "꼬마", from: 25, to: 36 }
  ];

  var TAG_CLASS = { "대근육": "t-da", "소근육": "t-so", "언어": "t-eo", "감각": "t-gam", "사회성": "t-sa" };
  var KEY = "play.v1";

  var state = { month: null, group: 0 };

  /* ── 저장 ── */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return {};
      var obj = JSON.parse(raw);
      return (obj && typeof obj === "object") ? obj : {};
    } catch (e) { return {}; }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  function checks() {
    var all = load();
    var list = all[state.month];
    return Array.isArray(list) ? list : [];
  }
  function toggleCheck(m, idx) {
    var all = load();
    var list = Array.isArray(all[m]) ? all[m].slice() : [];
    var at = list.indexOf(idx);
    if (at >= 0) list.splice(at, 1); else list.push(idx);
    if (list.length) all[m] = list; else delete all[m];
    save(all);
    return list;
  }
  function doneCount(m) {
    var all = load();
    return Array.isArray(all[m]) ? all[m].length : 0;
  }

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function bandOf(m) {
    return BANDS[m <= 12 ? 0 : (m <= 24 ? 1 : 2)];
  }
  function refsFor(m) {
    var key = m <= 3 ? 1 : m <= 6 ? 4 : m <= 9 ? 7 : m <= 12 ? 10 : m <= 24 ? 13 : 25;
    return REFS[key] || [];
  }
  function telHref(tel) { return "tel:" + String(tel).replace(/[^0-9+]/g, ""); }
  function mapHref(name) { return "https://map.naver.com/p/search/" + encodeURIComponent(name); }

  /* ── 개월수 그리드 ── */
  function renderBands() {
    var host = document.getElementById("bandList");
    host.innerHTML = "";
    BANDS.forEach(function (band) {
      var card = el("div", "card bandcard");
      card.setAttribute("data-band", String(band.id));

      var head = el("div", "bandhead");
      head.appendChild(el("span", "pill", band.icon + " " + esc(band.title)));
      card.appendChild(head);

      var grid = el("div", "mgrid");
      for (var m = band.from; m <= band.to; m++) {
        var btn = el("button", "mbtn");
        btn.type = "button";
        btn.setAttribute("data-month", String(m));
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", m + "개월 놀이 보기");
        if (doneCount(m) > 0) btn.classList.add("done");
        btn.appendChild(el("span", "num", String(m)));
        btn.appendChild(el("span", "unit", "개월"));
        btn.appendChild(el("span", "dotmark"));
        btn.addEventListener("click", function (ev) {
          selectMonth(parseInt(ev.currentTarget.getAttribute("data-month"), 10), true);
        });
        grid.appendChild(btn);
      }
      card.appendChild(grid);
      host.appendChild(card);
    });
  }

  function paintBands() {
    Array.prototype.forEach.call(document.querySelectorAll(".mbtn"), function (btn) {
      var m = parseInt(btn.getAttribute("data-month"), 10);
      btn.setAttribute("aria-pressed", m === state.month ? "true" : "false");
      if (doneCount(m) > 0) btn.classList.add("done"); else btn.classList.remove("done");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".quickbtn"), function (btn) {
      btn.classList.toggle("on", parseInt(btn.getAttribute("data-jump"), 10) === state.month);
    });
  }

  /* ── 개월 상세 ── */
  function renderDetail() {
    var host = document.getElementById("monthDetail");
    host.innerHTML = "";
    if (!state.month) {
      var hint = el("div", "card");
      hint.style.textAlign = "center";
      hint.appendChild(el("p", "dev", "<b>먼저 개월수를 골라 주세요 🍼</b><br>위에서 우리 아이 개월수를 누르면 오늘 해 볼 놀이가 나와요."));
      host.appendChild(hint);
      return;
    }

    var data = null;
    for (var i = 0; i < MONTHS.length; i++) { if (MONTHS[i].m === state.month) { data = MONTHS[i]; break; } }
    if (!data) return;

    var band = bandOf(data.m);
    var list = checks();
    var card = el("div", "card detail");
    card.id = "detailCard";

    var head = el("div", "detail-head");
    head.appendChild(el("span", "pill big", data.m + "개월 " + band.word + " 놀이 <span class=\"spark\" aria-hidden=\"true\">✦</span>"));
    head.appendChild(el("span", "count", "놀이 " + data.plays.length + "가지"));
    card.appendChild(head);

    var nav = el("div", "navmon");
    var prev = el("button", "navbtn", "‹ " + (data.m > 1 ? (data.m - 1) + "개월" : "처음"));
    prev.type = "button";
    prev.disabled = data.m <= 1;
    prev.addEventListener("click", function () { selectMonth(data.m - 1, true); });
    var next = el("button", "navbtn", (data.m < 36 ? (data.m + 1) + "개월" : "끝") + " ›");
    next.type = "button";
    next.disabled = data.m >= 36;
    next.addEventListener("click", function () { selectMonth(data.m + 1, true); });
    nav.appendChild(prev);
    nav.appendChild(el("span", "count", band.icon + " " + band.word));
    nav.appendChild(next);
    card.appendChild(nav);

    card.appendChild(el("p", "dev", "<b>💛 이맘때</b> " + esc(data.dev)));

    var prog = el("div", "progress");
    var bar = el("div", "bar");
    var fill = el("i");
    bar.appendChild(fill);
    var label = el("span", null, "");
    prog.appendChild(label);
    prog.appendChild(bar);
    card.appendChild(prog);

    var ul = el("ul", "plays");
    data.plays.forEach(function (p, idx) {
      var li = el("li", "play");
      if (list.indexOf(idx) >= 0) li.classList.add("checked");

      var top = el("div", "play-top");
      top.appendChild(el("h3", null, (idx + 1) + ". " + esc(p.n)));
      var tags = el("div", "tags");
      (p.t || []).forEach(function (t) {
        tags.appendChild(el("span", "tag " + (TAG_CLASS[t] || ""), esc(t)));
      });
      top.appendChild(tags);
      li.appendChild(top);

      li.appendChild(el("p", "need", "🎒 준비물 · " + esc(p.p)));
      li.appendChild(el("p", "how", esc(p.h)));

      var btn = el("button", "checkbtn", list.indexOf(idx) >= 0 ? "✓ 해봤어요" : "○ 해봤어요");
      btn.type = "button";
      btn.setAttribute("aria-pressed", list.indexOf(idx) >= 0 ? "true" : "false");
      btn.addEventListener("click", function () {
        var now = toggleCheck(data.m, idx);
        var on = now.indexOf(idx) >= 0;
        li.classList.toggle("checked", on);
        btn.textContent = on ? "✓ 해봤어요" : "○ 해봤어요";
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        paintProgress(data, fill, label);
        paintBands();
      });
      li.appendChild(btn);
      ul.appendChild(li);
    });
    card.appendChild(ul);

    paintProgress(data, fill, label);

    var refs = refsFor(data.m);
    if (refs.length) {
      var links = el("div", "alinks");
      links.appendChild(el("h4", null, "공식 놀이 자료 더 보기"));
      refs.forEach(function (r) {
        var a = el("a", null, esc(r.label));
        a.href = r.url;
        a.target = "_blank";
        a.rel = "noopener";
        links.appendChild(a);
      });
      card.appendChild(links);
    }

    host.appendChild(card);
  }

  function paintProgress(data, fill, label) {
    var n = data.plays.filter(function (_, i) { return checks().indexOf(i) >= 0; }).length;
    var total = data.plays.length;
    fill.style.width = (total ? Math.round((n / total) * 100) : 0) + "%";
    label.textContent = "이번 달 " + n + " / " + total;
  }

  function selectMonth(m, scroll) {
    if (m < 1 || m > 36) return;
    state.month = m;
    try { localStorage.setItem("play.month", String(m)); } catch (e) {}
    paintBands();
    renderDetail();
    if (scroll) {
      var card = document.getElementById("detailCard");
      if (card) {
        var top = card.getBoundingClientRect().top + window.pageYOffset - 10;
        window.scrollTo({ top: top, behavior: "smooth" });
      }
    }
  }

  /* ── 우리 동네 ── */
  function kindClass(kind) {
    if (kind.indexOf("장난감") === 0) return "toy";
    if (kind.indexOf("놀이") === 0 || kind.indexOf("무료") === 0) return "play";
    if (kind.indexOf("도서관") === 0) return "lib";
    return "info";
  }

  function renderGroupTabs() {
    var host = document.getElementById("groupTabs");
    host.innerHTML = "";
    PLACES.groups.forEach(function (g, i) {
      var b = el("button", "gtab" + (i === state.group ? " on" : ""), esc(g.name));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === state.group ? "true" : "false");
      b.addEventListener("click", function () {
        state.group = i;
        renderGroupTabs();
        renderPlaces();
      });
      host.appendChild(b);
    });
  }

  function renderPlaces() {
    var host = document.getElementById("placeList");
    host.innerHTML = "";
    var group = PLACES.groups[state.group];
    if (!group) return;

    host.appendChild(el("p", "grouplabel", esc(group.sub || "")));

    group.places.forEach(function (p) {
      var card = el("div", "card place");
      var kc = kindClass(p.kind);
      card.appendChild(el("span", "kind " + kc, esc(p.kind)));
      card.appendChild(el("span", "srcmark", p.src === "official" ? "공식 확인" : "안내자료"));
      card.appendChild(el("h3", null, esc(p.name)));

      var dl = el("dl");
      function row(label, value, isTel) {
        var wrap = el("div");
        wrap.appendChild(el("dt", null, label));
        var dd = el("dd");
        if (isTel) {
          var a = el("a", null, esc(value));
          a.href = telHref(value);
          a.style.color = "inherit";
          dd.appendChild(a);
        } else {
          dd.textContent = value;
        }
        wrap.appendChild(dd);
        dl.appendChild(wrap);
      }
      row("주소", p.addr);
      row("시간", p.hours);
      row("전화", p.tel, true);
      card.appendChild(dl);

      if (p.memo) card.appendChild(el("p", "memo", esc(p.memo)));

      var actions = el("div", "actions");
      var tel = el("a", "linkbtn tel", "📞 전화");
      tel.href = telHref(p.tel);
      actions.appendChild(tel);
      if (p.kind !== "안내") {
        var mp = el("a", "linkbtn", "🗺 지도에서 찾기");
        mp.href = mapHref(p.name);
        mp.target = "_blank";
        mp.rel = "noopener";
        actions.appendChild(mp);
      }
      if (p.link) {
        var home = el("a", "linkbtn", "🔗 홈페이지");
        home.href = p.link;
        home.target = "_blank";
        home.rel = "noopener";
        actions.appendChild(home);
      }
      card.appendChild(actions);
      host.appendChild(card);
    });

    var total = 0;
    PLACES.groups.forEach(function (g) { total += g.places.length; });
    var cnt = document.getElementById("placeCount");
    if (cnt) cnt.textContent = "대구 " + total + "곳";
  }

  function renderRefs() {
    var ul = document.getElementById("placeRefs");
    ul.innerHTML = "";
    (PLACES.refs || []).forEach(function (r) {
      var li = el("li");
      var a = el("a", null, "· " + esc(r.label));
      a.href = r.url;
      a.target = "_blank";
      a.rel = "noopener";
      li.appendChild(a);
      ul.appendChild(li);
    });
    document.getElementById("placeStamp").textContent =
      "조사일 " + (PLACES.updated || "") + " · " + (PLACES.note || "");
  }

  /* ── 탭 ── */
  function switchTab(name) {
    var play = document.getElementById("panel-play");
    var place = document.getElementById("panel-place");
    var isPlay = name === "play";
    play.classList.toggle("hidden", !isPlay);
    place.classList.toggle("hidden", isPlay);
    Array.prototype.forEach.call(document.querySelectorAll(".tabbar button"), function (b) {
      var on = b.getAttribute("data-tab") === name;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ── 시작 ── */
  function init() {
    renderBands();
    renderGroupTabs();
    renderPlaces();
    renderRefs();

    var saved = null;
    try { saved = parseInt(localStorage.getItem("play.month") || "", 10); } catch (e) {}
    if (saved >= 1 && saved <= 36) state.month = saved;
    paintBands();
    renderDetail();

    Array.prototype.forEach.call(document.querySelectorAll(".quickbtn"), function (b) {
      b.addEventListener("click", function () {
        selectMonth(parseInt(b.getAttribute("data-jump"), 10), true);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".tabbar button"), function (b) {
      b.addEventListener("click", function () { switchTab(b.getAttribute("data-tab")); });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
