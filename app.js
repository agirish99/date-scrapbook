(function () {
  "use strict";
  var D = window.SCRAPBOOK, $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement, world = $("world"), fitBox = $("fit"), book = $("book"), pages = $("pages"), tabs = $("tabs"), viewer = $("viewer");
  var PW = 624, PH = 800, STRIPS = 12, calm = matchMedia("(prefers-reduced-motion: reduce)");
  var at = 0, bookMode = true, running = null, seen = {}, spreads = [];

  /* Photos saved a moment ago are not on the website yet, so they are shown from memory */
  var fresh = {};
  function src(path) { return esc(fresh[path] || path || ""); }

  /* Every page and idea carries an id, so two people can edit at the same time */
  function hash(t) { for (var h = 5381, i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function tidy(d) {
    var used = {};
    d.entries = d.entries || []; d.wishlist = d.wishlist || []; d.people = d.people || [];
    d.entries.forEach(function (e) { e.id = give(e.id || "p" + hash([e.section, e.title, e.date].join("|"))); });
    d.wishlist.forEach(function (w) { w.id = give(w.id || "f" + hash([w.section, w.place, w.link].join("|"))); });
    function give(id) { var n = id, k = 2; while (used[n]) n = id + "-" + k++; used[n] = 1; return n; }
    return d;
  }

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function pos(x, y, w, r, h) { return 'style="--x:' + x + "px;--y:" + y + "px;--w:" + w + "px;--r:" + (r || 0) + "deg" + (h ? ";--h:" + h + "px" : "") + '"'; }
  function prettyDate(d) {
    var m = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(d || "");
    return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : d || "the date";
  }
  function section(id) { return D.sections.filter(function (s) { return s.id === id; })[0] || D.sections[0]; }

  /* Torn edges: jagged, different per piece, the same on every visit. sides = which edges are torn */
  function tear(seed, inset, rough, sides) {
    var s = seed * 9301 + 7, pts = [], n = 32, i; sides = sides || "trbl";
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    function j(k) { var v = inset + rnd() * rough; return sides.indexOf(k) < 0 ? 0 : +v.toFixed(2); }
    for (i = 0; i <= n; i++) pts.push((i / n * 100).toFixed(1) + "% " + j("t") + "%");
    for (i = 1; i < n; i++) pts.push((100 - j("r")) + "% " + (i / n * 100).toFixed(1) + "%");
    for (i = n; i >= 0; i--) pts.push((i / n * 100).toFixed(1) + "% " + (100 - j("b")) + "%");
    for (i = n - 1; i > 0; i--) pts.push(j("l") + "% " + (i / n * 100).toFixed(1) + "%");
    return "clip-path:polygon(" + pts.join(",") + ")";
  }

  /* ---------- pieces that go on a page ---------- */
  function photo(p, kind, e, place, seed, cls) {
    if (!p) return "";
    var img = '<img src="' + src(p.src) + '" alt="' + esc(p.alt) + '" draggable="false"', inner;
    if (kind === "torn" || kind === "bleed") inner = '<span class="fibre" style="' + tear(seed, 0, .9, kind === "bleed" ? "b" : "trbl") + '">' + img + ' style="' + tear(seed + 8, 1.1, 1.3, kind === "bleed" ? "b" : "trbl") + '"></span>';
    else inner = img + ">" + (kind === "print" && p.caption ? '<span class="cap">' + esc(p.caption) + "</span>" : "");
    return '<button type="button" class="at photo ' + kind + " " + (cls || "") + '" ' + place + ' data-src="' + src(p.src) + '" data-alt="' + esc(p.alt) + '" data-cap="' + esc(p.caption) +
      '" data-from="' + esc([e.title, e.where].filter(Boolean).join(", ")) + '" data-date="' + esc(e.date || e.sample ? prettyDate(e.date) : "") + '" aria-haspopup="dialog"><span class="lift">' + inner + "</span></button>";
  }
  function link(e, place, cls) {
    var p = (e.photos || [])[0] || {};
    return '<a class="at photo print ' + (cls || "") + '" ' + place + ' href="#' + e.slug + '"><span class="lift"><img src="' + src(p.src || section(e.section).sticker) + '" alt="" draggable="false"><span class="cap">' + esc(e.title) + "</span></span></a>";
  }
  function sticker(src, place, cls) { return src ? '<span class="at stick ' + (cls || "") + '" aria-hidden="true" ' + place + '><img src="' + esc(src) + '" alt="" draggable="false"></span>' : ""; }
  function draw(svg, place, cls) { return '<span class="at stick draw ' + (cls || "") + '" aria-hidden="true" ' + place + ">" + svg + "</span>"; }
  function tape(kind, x, y, w, r) { return '<i class="at tape ' + kind + '" ' + pos(x, y, w, r) + "></i>"; }
  function clip(x, y, r) { return '<i class="at clip" ' + pos(x, y, 26, r) + '><svg viewBox="0 0 26 66"><path d="M7 18V50a6 6 0 0 0 12 0V12a8.500 8.500 0 0 0-17 0V52a11 11 0 0 0 22 0V20" fill="none" stroke="#8d8f98" stroke-width="2.6" stroke-linecap="round"/><path d="M8 19V50a5 5 0 0 0 4 5" fill="none" stroke="#e9eaee" stroke-width="1" stroke-linecap="round"/></svg></i>'; }

  var STAR = '<svg viewBox="0 0 60 60"><path d="M29 4L36 22 56 21 41 34 48 54 30 43 13 55 19 35 4 23 23 22Z" fill="var(--c,#ed6f25)" stroke="var(--c,#ed6f25)" stroke-width="3" stroke-linejoin="round"/></svg>';
  var HEART = '<svg viewBox="0 0 60 54"><path d="M30 50C10 36 3 26 5 15 8 3 24 2 30 15 36 2 53 4 55 16 57 28 46 39 30 50Z" fill="var(--c,#ed6f25)"/></svg>';
  var ROUTE = '<svg viewBox="0 0 560 300" fill="none"><path d="M12 26C120 4 190 60 176 128S250 250 330 214 420 90 540 128" stroke="var(--c,#ed6f25)" stroke-width="4" stroke-dasharray="2 13" stroke-linecap="round"/><path d="M528 112l26 26M554 112l-26 26" stroke="#171445" stroke-width="5" stroke-linecap="round"/></svg>';

  /* The two of you, as onigiri */
  var PAIR = '<svg viewBox="0 0 270 172"><g stroke="#171445" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' +
    '<g transform="rotate(-4 75 100)"><path d="M75 18C90 18 97 30 104 43L133 97C143 118 132 140 110 140L40 140C18 140 7 118 17 97L46 43C53 30 60 18 75 18Z" fill="#fff"/><path d="M50 104H100V140H50Z" fill="#171445"/><path d="M52 140V158M97 140V158" fill="none"/><path d="M56 79v5M91 79v5M66 88q7 7 14 0" fill="none"/></g>' +
    '<g transform="translate(130 14) rotate(5 70 90)"><path d="M70 30C84 30 90 40 96 51L121 98C130 117 120 134 101 134L39 134C20 134 10 117 19 98L44 51C50 40 56 30 70 30Z" fill="#fff"/><path d="M17 104C45 112 95 112 123 104C127 120 117 134 101 134L39 134C23 134 13 120 17 104Z" fill="#7d4935"/><path d="M50 134V148M90 134V148" fill="none"/><path d="M50 84q4-5 8 0M82 84q4-5 8 0M66 91q4 4 8 0" fill="none"/></g>' +
    '<path d="M128 124q9 11 20 3" fill="none"/></g><g fill="#f4a27a"><circle cx="45" cy="93" r="6"/><circle cx="103" cy="89" r="6"/><circle cx="174" cy="103" r="6"/><circle cx="224" cy="108" r="6"/></g></svg>';

  /* Ratings are counted in onigiri: whole, half eaten, or not earned. */
  var WHOLE = "M20 3C24 3 26 6 28 9L36 24C39 30 36 35 30 35L10 35C4 35 1 30 4 24L12 9C14 6 16 3 20 3Z";
  var BITTEN = "M20 3C19 7 20 10 24 11C20 14 21 19 26 19C23 23 25 28 30 28C29 31 30 33 31 35L10 35C4 35 1 30 4 24L12 9C14 6 16 3 20 3Z";
  function onigiri(v) {
    if (v < .5) return '<svg class="oni" viewBox="0 0 40 38"><path d="' + WHOLE + '" fill="none" stroke="#9b968f" stroke-width="1.8" stroke-dasharray="3 3"/></svg>';
    return '<svg class="oni" viewBox="0 0 40 38"><path d="' + (v < 1 ? BITTEN : WHOLE) + '" fill="#fff" stroke="#171445" stroke-width="2.2" stroke-linejoin="round"/><path d="M13.5 23.5H26.500V34H13.500Z" fill="var(--nori)"/></svg>';
  }
  function half(n) { return esc(String(n).replace(/^0?\.5$/, "½").replace(".5", "½")); }
  function scores(e, place, cls) {
    if (!(e.ratings || []).some(Boolean)) return "";
    return '<section class="at scores ' + (cls || "") + '" ' + place + "><h2>Our rating</h2><dl>" + e.ratings.map(function (n, i) {
      if (!n) return "";
      for (var s = "", k = 0; k < 5; k++) s += onigiri(n - k);
      return '<div class="p' + i % 2 + '"><dt>' + esc(D.people[i]) + ", " + half(n) + ' out of 5</dt><dd aria-hidden="true">' + s + "</dd></div>";
    }).join("") + "</dl></section>";
  }
  function zig() { for (var a = [], i = 24; i >= 0; i--) a.push((i / 24 * 100).toFixed(1) + "% " + (i % 2 ? "calc(100% - 6px)" : "100%")); return a.join(","); }
  function slip(e, place) {
    if (!(e.items || []).length) return "";
    return '<section class="at slipwrap" ' + place + '><div class="slip" style="clip-path:polygon(0 0,100% 0,' + zig() + ')"><h2>' + esc(section(e.section).list) + "</h2><ul>" +
      e.items.map(function (a) { return "<li>" + esc(a.item) + (a.note ? '<span class="hand">' + esc(a.note) + "</span>" : "") + "</li>"; }).join("") + "</ul></div></section>";
  }
  function head(e, place) {
    return '<header class="at head" ' + place + '><h1 class="big"><span class="slant">' + esc(e.title) + '</span></h1><p class="hand">' + esc(e.caption) + "</p></header>";
  }
  function ticket(e, place, cls) {
    return '<div class="at ticket ' + (cls || "") + '" ' + place + '><p>' + (e.date || e.sample || !e.where ? '<span class="hand">when</span><b>' + esc(prettyDate(e.date)) + "</b>" : "") + "</p><p>" + (e.where ? '<span class="hand">where</span><b>' + esc(e.where) + "</b>" : "") + '</p><i class="bars" aria-hidden="true"></i></div>';
  }
  function story(e, place) { return '<div class="at story" ' + place + "><p>" + esc(e.story).replace(/\n+/g, "</p><p>") + "</p></div>"; }
  function kana(s, place, cls) { return '<div class="at kana ' + (cls || "") + '" ' + place + ' aria-hidden="true" lang="ja"><span>' + esc(s.ja) + "</span></div>"; }
  function note(txt, place, cls) { return txt ? '<p class="at hand note ' + (cls || "") + '" ' + place + ">" + esc(txt) + "</p>" : ""; }
  function sampleTag(e) { return e.sample ? '<p class="at sampletag" ' + pos(396, 14, 214, 2) + ">sample page</p>" : ""; }

  function bare(e, s) { return kana(s, pos(152, 110, 320, -3, 400), "solo") + sticker(e.sticker || s.sticker, pos(330, 420, 200, 8), "big"); }

  /* ---------- page layouts: each returns [left page, right page] ---------- */
  var LAYOUTS = {
    table: function (e, s) {
      var p = e.photos || [];
      return [photo(p[0], "torn", e, pos(42, 54, 504, -2.5, 336), 4) + (p[0] ? tape("check", 14, 52, 118, -34) : bare(e, s)) + note(p[0] && p[0].caption, pos(52, 420, 230, -2), "wide") +
        photo(p[1], "round", e, pos(304, 366, 278, 4, 278), 5, "half") + photo(p[2], "print", e, pos(54, 498, 236, 3), 6, "half") + (p[2] ? tape("leaf", 128, 484, 92, -4) : "") + sticker(p[0] && e.sticker, pos(420, 634, 146, -8)),
        head(e, pos(50, 62, 500)) + kana(s, pos(520, 214, 56, 3, 176), "seal") + ticket(e, pos(48, 212, 420, -1.2)) + story(e, pos(50, 322, 446, 0, 176)) +
        slip(e, pos(46, 512, 272, -1.4)) + scores(e, pos(352, 530, 236))];
    },
    feast: function (e, s) {
      var p = e.photos || [];
      return [photo(p[0], "bleed", e, pos(0, 0, PW, 0, 414), 9) + (p[0] ? "" : kana(s, pos(0, 0, PW, 0, 400), "solo")) + tape("check", 0, 392, PW, 0) + head(e, pos(46, 474, 530)) + story(e, pos(48, 634, 520, 0, 100)),
        kana(s, pos(50, 54, 150, 0, 250)) + photo(p[1], "print", e, pos(292, 44, 270, 3), 3) + (p[1] ? tape("leaf", 376, 30, 96, 5) : "") + ticket(e, pos(44, 334, 318, -1), "small") +
        slip(e, pos(46, 456, 276, 1.2)) + sticker(e.sticker, pos(384, 304, 184, 6), "big") + scores(e, pos(352, 566, 236))];
    },
    night: function (e, s) {
      var p = e.photos || [];
      return [photo(p[0], "print", e, pos(48, 60, 408, -4), 2) + (p[0] ? tape("check", 178, 40, 130, -7) : bare(e, s)) + photo(p[1], "print", e, pos(262, 430, 310, 4), 3) + draw(STAR, pos(500, 96, 66, 12), "a") + draw(STAR, pos(478, 178, 34, -10), "b") +
        sticker(p[0] && e.sticker, pos(84, 486, 132, -7)),
        head(e, pos(50, 62, 500)) + ticket(e, pos(48, 208, 430, 1)) + story(e, pos(50, 322, 446, 0, 170)) + kana(s, pos(526, 210, 52, -3, 120), "seal") +
        slip(e, pos(46, 516, 272, 1.2)) + scores(e, pos(352, 530, 236))];
    },
    route: function (e, s) {
      var p = e.photos || [];
      return [head(e, pos(48, 58, 520)) + story(e, pos(50, 206, 300, 0, 236)) + kana(s, pos(424, 196, 140, 2, 226)) + draw(ROUTE, pos(20, 470, 560, 0), "flat") + photo(p[0], "print", e, pos(54, 456, 292, -3), 7) + (p[0] ? tape("leaf", 140, 442, 100, -6) : ""),
        photo(p[1], "torn", e, pos(44, 44, 470, 2, 306), 12) + (p[1] ? tape("check", 400, 28, 124, 30) : bare(e, s)) + note(p[1] && p[1].caption, pos(60, 372, 240, -2), "wide") + photo(p[2], "stamp", e, pos(356, 326, 212, 5, 162), 8) +
        ticket(e, pos(44, 424, 290, -2), "small") + slip(e, pos(46, 548, 270, 1)) + scores(e, pos(352, 548, 236))];
    }
  };

  /* ---------- things to try ---------- */
  var KANA_TRY = { ja: "やりたいこと" }, only = "", nudge = Math.random();
  function waiting() { return D.wishlist.filter(function (w) { return !w.done; }); }
  function site(link) {
    var h = "";
    try { h = new URL(link).hostname.replace(/^(www|m|vm|vt)\./, ""); } catch (e) { return ""; }
    return /tiktok\.com$/.test(h) ? "TikTok" : /instagram\.com$/.test(h) ? "Instagram" : /(maps|goo\.gl|google)/.test(h) ? "Google Maps" : h;
  }
  function ago(d) {
    var m = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(d || ""); if (!m) return "";
    var n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(+m[1], m[2] - 1, +m[3])) / 864e5);
    return n < 1 ? "today" : n === 1 ? "yesterday" : n < 14 ? n + " days ago" : n < 60 ? Math.round(n / 7) + " weeks ago" : n < 700 ? Math.round(n / 30.4) + " months ago" : Math.round(n / 365) + " years ago";
  }
  /* The opening page brings back a different idea each visit, so none get forgotten */
  function reminder() {
    var w = waiting(), one = w[Math.floor(nudge * w.length)];
    if (!one) return '<p>Seen somewhere good? Save it here so you don\'t forget.</p><button type="button" class="memolink" data-act="find">Save an idea</button>';
    return "<p>You still haven't tried</p><button type=\"button\" class=\"memopick\" data-find=\"" + esc(one.id) + '">' + esc(one.place) + "</button>" +
      '<a class="memolink" href="#to-try">' + (w.length === 1 ? "See your one idea" : "See all " + w.length + " ideas") + "</a>";
  }
  function findRow(w) {
    var bits = [w.where, site(w.link) && "from " + site(w.link), w.done ? "done" : w.added && "saved " + ago(w.added), w.by && "by " + w.by].filter(Boolean), s = section(w.section);
    return '<li class="' + (w.done ? "done" : "") + '" style="--tone:' + s.color + '"><button type="button" data-find="' + esc(w.id) + '"><i class="swatch" aria-hidden="true"></i><span><b>' + esc(w.place) + "</b><small>" +
      esc(s.tab + (bits.length ? ", " + bits.join(", ") : "")) + "</small>" + (w.note ? '<span class="hand">' + esc(w.note) + "</span>" : "") + "</span></button></li>";
  }
  function tryList() {
    var l = D.wishlist.filter(function (w) { return !only || section(w.section).id === only; });
    l = l.filter(function (w) { return !w.done; }).reverse().concat(l.filter(function (w) { return w.done; }).reverse());
    return l.length ? "<ul>" + l.map(findRow).join("") + "</ul>" : '<p class="hand none">' + (only ? "Nothing saved under " + esc(section(only).tab) + " yet." : "Nothing saved yet. Next time something looks good on TikTok or Instagram, save it here.") + "</p>";
  }
  function toTry() {
    var n = waiting().length;
    return {
      slug: "to-try", tab: "to-try", name: "To try", look: "try", tone: "#d9480f",
      left: '<header class="at head" ' + pos(46, 48, 530) + '><h1 class="big"><span class="slant">To try</span></h1><p class="hand">' + (n ? n + (n === 1 ? " idea waiting" : " ideas waiting") : "All caught up") + "</p></header>" +
        '<div class="at chips" role="group" aria-label="Show" ' + pos(44, 178, 540) + ">" + [{ id: "", tab: "All" }].concat(D.sections).map(function (s) {
          return '<button type="button" data-only="' + esc(s.id) + '" aria-pressed="' + (only === s.id) + '">' + esc(s.tab) + "</button>";
        }).join("") + "</div>" + '<div class="at finds" tabindex="0" role="region" aria-label="Ideas" ' + pos(40, 236, 548, 0, 478) + ">" + tryList() + "</div>",
      right: kana(KANA_TRY, pos(0, 0, 150, 0, 372), "edge") + '<div class="at head draw-head" ' + pos(186, 58, 390) + '><h2 class="big"><span class="slant">Can\'t decide?</span></h2><p class="hand">Shake the box and go where it says.</p></div>' +
        '<div class="at omikuji" ' + pos(196, 226, 250, 0) + '><div class="box">' + BOX + "</div></div>" +
        '<button type="button" class="at pill big-pill" ' + pos(206, 616, 230, -1) + ' data-act="draw"' + (n ? "" : " disabled") + ">Draw one</button>" + tape("leaf", 96, 356, 104, -8) + draw(STAR, pos(486, 300, 54, 12), "a") + draw(HEART, pos(502, 520, 38, -10), "b")
    };
  }
  /* A shrine fortune box: shake it and a stick slides out */
  var BOX = '<svg viewBox="0 0 250 370" role="img" aria-label="A wooden fortune box"><g class="stickout"><path d="M112 40H138V190H112Z" fill="#f4dfb8" stroke="#171445" stroke-width="4"/><path d="M112 40H138V66H112Z" fill="#e2601a" stroke="#171445" stroke-width="4"/></g>' +
    '<g stroke="#171445" stroke-width="5" stroke-linejoin="round"><path d="M40 116 82 88H168L210 116 168 144H82Z" fill="#b07a4c"/><path d="M106 116 114 106H136L144 116 136 126H114Z" fill="#171445" stroke-width="3"/><path d="M40 116 82 144V350L40 320Z" fill="#8f5c36"/><path d="M82 144H168V350H82Z" fill="#c58d5b"/><path d="M168 144 210 116V320L168 350Z" fill="#7d4935"/></g>' +
    '<path d="M98 166H152V332H98Z" fill="#fdfbf6" stroke="#171445" stroke-width="3"/><text x="125" y="204" text-anchor="middle" font-family="Dela" font-size="29" fill="#d9480f"><tspan x="125">お</tspan><tspan x="125" dy="33">み</tspan><tspan x="125" dy="33">く</tspan><tspan x="125" dy="33">じ</tspan></text></svg>';

  function opening() {
    var newest = D.entries.slice().sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); }).slice(0, 5);
    var spots = [[44, 60, 262, -4], [330, 92, 250, 3], [60, 334, 246, 3], [322, 366, 262, -3], [190, 574, 200, 2]];
    var words = D.title.split(" ").map(function (w) { return '<span class="slant">' + esc(w) + "</span>"; }).join(" ");
    var cut = D.sections.map(function (s) { return s.sticker; });
    return {
      slug: "all", tab: "all", name: D.title,
      left: '<h1 class="at big title" ' + pos(48, 54, 540) + ">" + words + '</h1><p class="at hand names" ' + pos(52, 368, 300, -1) + ">" + D.people.map(esc).join(" & ") + "</p>" +
        '<div class="at kana" ' + pos(48, 452, 178, 0, 306) + ' aria-hidden="true" lang="ja"><span>' + esc(D.titleJa) + "</span></div>" + tape("leaf", 34, 438, 110, -36) +
        sticker("images/sticker-croissant.webp", pos(250, 566, 214, -7), "big keep") + draw(PAIR, pos(300, 348, 230, 0), "keep pair") + sticker(cut[1], pos(440, 502, 154, 8)) + draw(HEART, pos(498, 344, 30, 12), "a") + draw(STAR, pos(256, 494, 44, -10), "b"),
      right: newest.map(function (e, i) { return link(e, pos.apply(null, spots[i]), "half"); }).join("") + (newest.length ? tape("check", 126, 42, 104, -8) : '<div class="at hand firstpage" ' + pos(110, 170, 400, -2) + '><p>Your first page goes here.</p><button type="button" class="memolink" data-act="page">Add a page</button></div>' + tape("check", 250, 152, 120, -4)) + (newest.length > 1 ? tape("leaf", 420, 76, 92, 6) : "") + (newest.length > 3 ? clip(556, 350, 8) : "") +
        (newest.length < 5 ? '<div class="at hand memo" ' + pos(206, 588, 340, -2) + ">" + reminder() + "</div>" : "") + sticker(cut[2], pos(56, 612, 134, -10))
    };
  }
  function sectionSpread(s) {
    var list = D.entries.filter(function (e) { return section(e.section) === s; }).sort(function (a, b) { return String(a.date || "").localeCompare(String(b.date || "")); }), wish = D.wishlist.filter(function (w) { return section(w.section) === s; }).sort(function (a, b) { return !!a.done - !!b.done; });
    var spots = list.length > 2 && list.length < 5 ? [[56, 316, 216, -3], [330, 322, 212, 3], [120, 524, 206, 2.5], [356, 532, 208, -2.5]] : [[52, 330, 262, -3], [326, 344, 244, 3]];
    return {
      slug: s.id, tab: s.id, name: s.tab, tone: s.color,
      left: kana(s, pos(0, 0, 176, 0, 292), "edge") + '<header class="at head" ' + pos(204, 66, 390) + '><h1 class="big"><span class="slant">' + esc(s.tab) + '</span></h1><p class="hand">' +
        (list.length ? list.length + (list.length === 1 ? " page so far" : " pages so far") : "No pages here yet") + "</p></header>" +
        list.slice(-spots.length).reverse().map(function (e, i) { return link(e, pos.apply(null, spots[i]), "half"); }).join("") +
        (list.length > 4 ? '<ul class="at index" ' + pos(60, 600, 520, 0, 126) + ">" + list.slice(0, -2).reverse().map(function (e) { return '<li><a href="#' + e.slug + '">' + esc(e.title) + "</a><small>" + esc(prettyDate(e.date)) + "</small></li>"; }).join("") + "</ul>" : "") + (list.length ? tape("check", 130, 314, 100, -5) : "") +
        (list.length < 2 ? sticker(s.sticker, pos(344, 420, 220, 7), "big keep") + draw(STAR, pos(330, 380, 40, -12), "a") : ""),
      right: '<section class="at pad" ' + pos(62, 62, 490, .8) + "><h2>Want to go</h2>" + (wish.length ? "<ul>" + wish.slice(0, 8).map(function (w) {
        var meta = [w.where, site(w.link) && "from " + site(w.link)].filter(Boolean).join(", ");
        return '<li class="' + (w.done ? "done" : "") + '"><button type="button" data-find="' + esc(w.id) + '"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M5 6 25 5 26 25 4 26Z" fill="none" stroke="#171445" stroke-width="2.2" stroke-linejoin="round"/>' +
          (w.done ? '<path d="M8 15l6 7L28 3" fill="none" stroke="#c2500f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' : "") + "</svg><span><b>" + esc(w.place) + (w.done ? '<span class="vh"> (done)</span>' : "") + "</b><small>" + esc(meta) + "</small></span></button></li>";
      }).join("") + "</ul>" : "<p>Nothing on the list yet.</p>") + '<p class="padfoot"><button type="button" class="memolink" data-act="find" data-section="' + s.id + '">Save an idea</button>' +
        (wish.length > 8 ? '<a class="memolink" href="#to-try">See all ' + wish.length + "</a>" : "") + "</p></section>" + clip(500, 34, 6) + draw(HEART, pos(524, 690, 44, 12), "a")
    };
  }
  function build() {
    var used = {};
    D.entries.forEach(function (e) {
      var base = (section(e.section).id + "-" + String(e.title).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")).replace(/-+$/, ""), n = base, k = 2;
      while (used[n]) n = base + "-" + k++;
      used[n] = 1; e.slug = n;
    });
    spreads = [opening(), toTry()];
    D.sections.forEach(function (s) {
      spreads.push(sectionSpread(s));
      D.entries.filter(function (e) { return section(e.section) === s; }).sort(function (a, b) { return String(a.date || "").localeCompare(String(b.date || "")); }).forEach(function (e) {
        var l = (LAYOUTS[e.layout] || LAYOUTS.table)(e, s);
        spreads.push({ slug: e.slug, tab: s.id, name: e.title, tone: s.color, look: e.layout, left: l[0], right: l[1] + sampleTag(e) + '<button type="button" class="editpage" data-act="edit" data-id="' + esc(e.id) + '">Edit this page</button>' });
      });
    });
    spreads[0].left += '<button type="button" class="editpage" data-act="cover">Edit names and title</button>';
    spreads.forEach(function (s, i) {
      if (i) s.left += '<button type="button" class="corner prev" data-go="' + (i - 1) + '"><span>Back</span></button>';
      if (i < spreads.length - 1) s.right += '<button type="button" class="corner next" data-go="' + (i + 1) + '"><span>Next</span></button>';
    });
  }
  function sheet(i, side, extra) {
    var s = spreads[i];
    return '<div class="page ' + side + " look-" + (s.look || "plain") + " " + (extra || "") + '" style="--tone:' + (s.tone || "#ed6f25") + '">' + (s[side + "Fit"] || s[side]) + "</div>";
  }

  /* Shrink a long title or story to fit its space, once per page. Very long stories scroll. */
  function measure() {
    var box = document.createElement("div");
    box.id = "measure"; box.setAttribute("aria-hidden", "true"); document.body.appendChild(box);
    spreads.forEach(function (s, i) {
      ["left", "right"].forEach(function (side) {
        box.innerHTML = sheet(i, side);
        box.querySelectorAll(".head h1,.title").forEach(function (h) {
          var f = parseFloat(getComputedStyle(h).fontSize), room = h.classList.contains("title") ? 312 : 100;
          while (f > 24 && (h.offsetHeight > room || [].some.call(h.querySelectorAll('.slant'), function (q) { return q.scrollWidth > h.clientWidth - (h.classList.contains('title') ? 0 : 13); }))) h.style.fontSize = (f -= 2) + "px";
        });
        box.querySelectorAll(".story").forEach(function (t) {
          var f = 18;
          while (f > 15 && t.scrollHeight > t.clientHeight + 1) t.style.fontSize = (f -= .5) + "px";
          if (t.scrollHeight > t.clientHeight + 1) { t.tabIndex = 0; t.setAttribute("role", "region"); t.setAttribute("aria-label", "Story"); t.classList.add("long"); }
        });
        s[side + "Fit"] = box.firstChild.innerHTML;
      });
    });
    box.remove();
  }

  /* ---------- putting a spread down ---------- */
  function lay(i, land) {
    var fresh = land && !seen[i] && !calm.matches;
    pages.innerHTML = '<div class="spread' + (fresh ? " land" : "") + '">' + sheet(i, "left") + sheet(i, "right") + "</div>";
    pages.setAttribute("aria-label", spreads[i].name);
    if (fresh) pages.querySelectorAll(".stick").forEach(function (el, k) { el.style.animationDelay = k * 90 + "ms"; });
    seen[i] = 1;
  }
  function mark(i) {
    tabs.querySelectorAll("a").forEach(function (a) { if (a.dataset.tab === spreads[i].tab) { a.setAttribute("aria-current", "true"); if (!bookMode) tabs.scrollLeft = a.offsetLeft - tabs.clientWidth / 2 + a.offsetWidth / 2; } else a.removeAttribute("aria-current"); });
    document.title = i ? spreads[i].name + ", " + D.title : D.title;
  }

  /* ---------- the 3D page turn ----------
     A turning sheet is cut into strips hinged to each other, so it curls like paper.
     The outer edge leads and the spine follows. */
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function makeLeaf(front, back, order, count, stiff) {
    var n = stiff ? 1 : count > 1 ? 8 : STRIPS, w = PW / n, leaf = document.createElement("div"), parent = leaf, strips = [], k;
    leaf.className = "leaf"; leaf.setAttribute("aria-hidden", "true"); leaf.inert = true;
    leaf.style.transform = "translateZ(" + (count + 2) * 1.2 + "px)";
    for (k = 0; k < n; k++) {
      var s = document.createElement("div"), f = document.createElement("div"), b = document.createElement("div");
      s.className = "strip"; s.style.cssText = "left:" + (k ? w : 0) + "px;width:" + w + "px";
      f.className = "side"; b.className = "side rear";
      f.innerHTML = '<div style="left:' + -k * w + 'px">' + front + "</div><i></i>";
      b.innerHTML = '<div style="left:' + -(PW - (k + 1) * w) + 'px">' + back + "</div><i></i>";
      s.appendChild(f); s.appendChild(b); parent.appendChild(s); parent = s;
      strips.push({ el: s, f: f.lastChild, b: b.lastChild });
    }
    leaf.pose = function (t) {
      var last = 0;
      strips.forEach(function (s, k) {
        var reach = n === 1 ? 1 : k / (n - 1), lag = n === 1 ? 0 : .3, a = -180 * ease(t * (1 + lag) - lag * (1 - reach)), dim = Math.sin(-a * Math.PI / 180);
        s.el.style.transform = "rotateY(" + (a - last).toFixed(2) + "deg)" + (k ? "" : " translateZ(" + ((count - order) * 1.2).toFixed(1) + "px)");
        s.f.style.opacity = (dim * .42).toFixed(3); s.b.style.opacity = (dim * .3).toFixed(3);
        last = a;
      });
    };
    return leaf;
  }
  function animate(ms, step, done) {
    var start = performance.now(), id, over = false;
    function end() { if (over) return; over = true; cancelAnimationFrame(id); running = null; done(); }
    function tick(now) { var t = (now - start) / ms; if (t >= 1) return end(); step(Math.max(0, t)); id = requestAnimationFrame(tick); }
    step(0); id = requestAnimationFrame(tick); running = end;
  }
  function blank(i, side) { return '<div class="page ' + side + '" style="--tone:' + (spreads[i].tone || "#ed6f25") + '"></div>'; }

  function turnTo(to, quick) {
    if (running) running();
    var from = at; at = to; mark(to);
    if (from === to) return;
    if (!bookMode) return slideTo(from, to);
    if (calm.matches) return lay(to);
    var fwd = to > from, count = Math.min(3, Math.abs(to - from)), wait = seen[to] ? "" : "unstuck", leaves = [], i;
    pages.innerHTML = '<div class="spread">' + (fwd ? sheet(from, "left") + sheet(to, "right", wait) : sheet(to, "left", wait) + sheet(from, "right")) + '<i class="shade l"></i><i class="shade r"></i></div>';
    pages.setAttribute("aria-label", spreads[to].name);
    var sp = pages.firstChild, sh = sp.querySelectorAll(".shade");
    for (i = 0; i < count; i++) {
      var front = fwd ? (i === 0 ? sheet(from, "right") : blank(from, "right")) : (i === 0 ? sheet(to, "right", wait) : blank(to, "right"));
      var back = fwd ? (i === count - 1 ? sheet(to, "left", wait) : blank(to, "left")) : (i === count - 1 ? sheet(from, "left") : blank(from, "left"));
      leaves.push(makeLeaf(front, back, i, count)); sp.appendChild(leaves[i]);
    }
    var stagger = .16, span = 1 + stagger * (count - 1);
    animate((quick ? 620 : 1050) * (1 + .22 * (count - 1)), function (t) {
      t *= span;
      leaves.forEach(function (leaf, k) { var q = Math.max(0, Math.min(1, t - stagger * (fwd ? k : count - 1 - k))); leaf.pose(fwd ? q : 1 - q); });
      var m = Math.sin(Math.min(1, t / span) * Math.PI);
      sh[0].style.opacity = sh[1].style.opacity = (m * .5).toFixed(3);
    }, function () { lay(to, true); });
  }

  /* Phones: one tall sheet, lifted off by its left edge */
  function slideTo(from, to) {
    var fwd = to > from, old = pages.firstChild;
    window.scrollTo(0, 0);
    if (calm.matches || !old) return lay(to);
    old = old.cloneNode(true); lay(to, true);
    old.className = "spread ghost"; old.inert = true; old.setAttribute("aria-hidden", "true");
    var mover = fwd ? old : pages.firstChild;
    if (fwd) pages.appendChild(old); else { old.classList.add("beneath"); pages.insertBefore(old, pages.firstChild); }
    mover.classList.add("lifting");
    animate(620, function (t) {
      var q = ease(fwd ? t : 1 - t);
      mover.style.transform = "rotateY(" + (-112 * q).toFixed(1) + "deg)"; mover.style.opacity = q > .8 ? ((1 - q) * 5).toFixed(2) : 1;
    }, function () { mover.style.transform = mover.style.opacity = ""; mover.classList.remove("lifting"); old.remove(); });
  }

  /* First visit: a closed book on the table, then the camera leans in and the cover opens */
  function intro() {
    var words = D.title.split(" ").map(function (w) { return '<span class="slant">' + esc(w) + "</span>"; }).join(" ");
    var cover = '<div class="page cover"><p class="big">' + words + '</p><p class="ja" lang="ja">' + esc(D.titleJa) + '</p><div class="duo">' + PAIR + "</div></div>";
    root.classList.add("opening");
    pages.innerHTML = '<div class="spread"><div class="page left empty"></div>' + sheet(0, "right", "unstuck") + "</div>";
    var leaf = makeLeaf(cover, sheet(0, "left", "unstuck"), 0, 1, true);
    pages.firstChild.appendChild(leaf);
    function skip() { if (running) running(); }
    addEventListener("pointerdown", skip, { once: true }); addEventListener("keydown", skip, { once: true });
    animate(2900, function (t) {
      var cam = ease((t - .12) / .8), open = ease((t - .3) / .66);
      world.style.transform = "translateZ(" + (-420 * (1 - cam)).toFixed(1) + "px) rotateX(" + (36 * (1 - cam)).toFixed(2) + "deg) rotateZ(" + (-7 * (1 - cam)).toFixed(2) + "deg)";
      book.style.transform = "translateX(" + (-PW / 2 * (1 - open)).toFixed(1) + "px)";
      book.style.setProperty("--open", open.toFixed(3));
      leaf.pose(open);
    }, function () {
      removeEventListener("pointerdown", skip); removeEventListener("keydown", skip);
      world.style.transform = book.style.transform = ""; book.style.removeProperty("--open"); root.classList.remove("opening"); lay(0, true);
    });
  }

  /* ---------- fitting the screen ---------- */
  function size() {
    var w = root.clientWidth, h = Math.min(root.clientHeight, innerHeight), tabRoom = 176, s = Math.min((h - (h < 760 ? 36 : 64)) / (PH + 20), (w - 48) / (PW * 2 + tabRoom + 24), 1.3), was = bookMode;
    bookMode = w >= 980 && s >= .69;
    root.classList.toggle("flat", !bookMode);
    fitBox.style.transform = bookMode ? "translate(-50%,-50%) translateX(" + (-tabRoom / 2 * s).toFixed(1) + "px) scale(" + s.toFixed(4) + ")" : "";
    if (was !== bookMode && pages.firstChild) { if (running) running(); lay(at); }
  }

  /* ---------- looking at one photo ---------- */
  var card = $("card"), origin = null;
  function openPhoto(b) {
    var img = card.querySelector("img"), r = b.getBoundingClientRect(), d = b.dataset;
    img.src = d.src; img.alt = d.alt; card.classList.remove("over");
    card.querySelector(".back span").innerHTML = "<b>" + esc(d.cap || d.from) + "</b>" + (d.cap ? esc(d.from) + "<br>" : "") + esc(d.date);
    $("viewcap").textContent = d.cap; $("turnover").textContent = "Turn over"; origin = b;
    viewer.showModal(); $("turnover").focus();
    if (!calm.matches && card.animate) {
      var c = card.getBoundingClientRect(), k = Math.max(.12, r.width / Math.max(1, c.width));
      card.animate([{ transform: "translate3d(" + (r.left + r.width / 2 - c.left - c.width / 2) + "px," + (r.top + r.height / 2 - c.top - c.height / 2) + "px,0) scale(" + k + ") rotateX(24deg) rotateY(-32deg)" }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.2,.9,.25,1)" });
    }
  }
  function turnOver() { var o = card.classList.toggle("over"); $("turnover").textContent = o ? "Turn back" : "Turn over"; card.setAttribute("aria-label", o ? "Back of the photo: " + card.querySelector(".back span").textContent + ". Turn it back" : "Turn the photo over"); }

  /* ---------- events ---------- */
  function indexOf(slug) { for (var i = 0; i < spreads.length; i++) if (spreads[i].slug === slug) return i; return 0; }
  var quick = false;
  function go(i) { if (i >= 0 && i < spreads.length) location.hash = spreads[i].slug; }
  document.addEventListener("click", function (ev) {
    var f = ev.target.closest("[data-only]");
    if (f) {
      only = f.dataset.only;
      var i = indexOf("to-try"); build(); measure(); lay(i);
      var again = pages.querySelector('[data-only="' + only + '"]'); if (again) again.focus();
    }
    var g = ev.target.closest("[data-go]"), p = ev.target.closest("button.photo");
    if (g) go(+g.dataset.go);
    if (p) openPhoto(p);
    if (ev.target.closest("#card,#turnover")) turnOver();
    if (ev.target === viewer || ev.target.id === "close") viewer.close();
  });
  document.addEventListener("keydown", function (ev) {
    if (document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (ev.key === "ArrowRight") { quick = true; go(at + 1); }
    if (ev.key === "ArrowLeft") { quick = true; go(at - 1); }
  });
  addEventListener("hashchange", function () { turnTo(indexOf(location.hash.slice(1)), quick); quick = false; pages.focus({ preventScroll: true }); });
  addEventListener("resize", size);

  /* A photo saved minutes ago may not be on the website yet: ask GitHub for it directly */
  document.addEventListener("error", function (ev) {
    var i = ev.target, p = i.tagName === "IMG" && i.getAttribute("src");
    if (p && D.repo && /^images\//.test(p)) i.src = "https://raw.githubusercontent.com/" + D.repo + "/main/" + p;
  }, true);

  /* Photos lean towards the pointer; things on the table shift a little as you move */
  var fine = matchMedia("(hover: hover) and (pointer: fine)");
  document.addEventListener("pointermove", function (ev) {
    if (!fine.matches || calm.matches || running) return;
    world.style.setProperty("--px", (ev.clientX / innerWidth - .5).toFixed(3)); world.style.setProperty("--py", (ev.clientY / innerHeight - .5).toFixed(3));
    var p = ev.target.closest && ev.target.closest(".photo");
    if (p) { var r = p.getBoundingClientRect(); p.style.setProperty("--ty", ((ev.clientX - r.left) / r.width - .5) * 16 + "deg"); p.style.setProperty("--tx", (.5 - (ev.clientY - r.top) / r.height) * 16 + "deg"); }
  });
  /* Swipe to turn on phones */
  var sx = 0, sy = 0;
  pages.addEventListener("touchstart", function (ev) { sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; }, { passive: true });
  pages.addEventListener("touchend", function (ev) {
    var dx = ev.changedTouches[0].clientX - sx, dy = ev.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(at + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- start ---------- */
  function start() {
    tidy(D); build(); size(); measure(); drawTabs();
    at = indexOf(location.hash.slice(1)); mark(at);
    var first = true;
    try { first = !sessionStorage.getItem("opened"); sessionStorage.setItem("opened", "1"); } catch (e) {}
    if (at === 0 && first && bookMode && !calm.matches && !/save=|page=|[?&](url|text)=/.test(location.href)) intro(); else lay(at);
    root.classList.add("ready");
    document.dispatchEvent(new Event("bookready"));
  }
  function drawTabs() {
    tabs.innerHTML = [{ id: "all", tab: "All", color: "#fbf3df" }, { id: "to-try", tab: "To try", color: "#ffe08a" }].concat(D.sections).map(function (s) {
      var c = s.color.replace("#", ""), lum = parseInt(c.slice(0, 2), 16) * .3 + parseInt(c.slice(2, 4), 16) * .59 + parseInt(c.slice(4, 6), 16) * .11;
      return '<a href="#' + s.id + '" data-tab="' + s.id + '" style="--tab:' + s.color + ";--ink:" + (lum > 118 ? "#171445" : "#fff") + '"><span>' + esc(s.tab) + "</span></a>";
    }).join("");
  }

  /* What editor.js needs */
  window.BOOK = {
    data: function () { return D; }, tidy: tidy, esc: esc, section: section, site: site, ago: ago, onigiri: onigiri, half: half, fresh: fresh, waiting: waiting, calm: calm,
    only: function () { return only; }, spread: function () { return spreads[at]; },
    /* Show new content. to = the page to open, or nothing to stay put. */
    update: function (d, to) {
      if (running) running();
      var here = spreads[at] && spreads[at].slug, id = (D.entries.filter(function (e) { return e.slug === here; })[0] || {}).id, moved;
      D = window.SCRAPBOOK = tidy(d); build(); measure(); drawTabs();
      moved = D.entries.filter(function (e) { return e.id === (to || id); })[0];
      var next = moved ? moved.slug : to || here, i = indexOf(next);
      if (to && i !== at && spreads[i].slug !== here) { at = Math.min(at, spreads.length - 1); if (location.hash.slice(1) === spreads[i].slug) { at = i; mark(i); lay(i); } else go(i); }
      else { at = i; mark(i); lay(i); if (spreads[i].slug !== location.hash.slice(1) && location.hash) history.replaceState(null, "", "#" + spreads[i].slug); }
    }
  };

  var fonts = document.fonts ? Promise.all(["40px Dela", "20px Yusei", "500 18px ZenKaku"].map(function (f) { return document.fonts.load(f); })) : Promise.resolve();
  Promise.race([fonts, new Promise(function (r) { setTimeout(r, 1500); })]).then(start, start);
})();
