/* Adding and editing from the website itself.
   Changes are saved as commits to the GitHub repository, using a key that stays in this browser. */
(function () {
  "use strict";
  var B, esc, KEY = "date-scrapbook-key", ME = "date-scrapbook-me", memory = {};
  var API = "https://api.github.com/", BRANCH = "main";
  function keep(k, v) { try { if (v === undefined) return localStorage.getItem(k) || memory[k] || ""; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} if (v === undefined) return memory[k] || ""; memory[k] = v; return v; }
  function repo() { return B.data().repo; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function newId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function safeLink(t) { var m = /https?:\/\/[^\s<>"']+/i.exec(t || ""); return m ? m[0] : ""; }

  /* ================= GitHub ================= */
  function Trouble(kind, say) { this.kind = kind; this.message = say; }
  async function call(path, opts, key) {
    opts = opts || {}; key = key || keep(KEY);
    var h = { Accept: opts.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json" }, res;
    if (key) h.Authorization = "Bearer " + key;
    if (opts.body) h["Content-Type"] = "application/json";
    try { res = await fetch(API + "repos/" + repo() + "/" + path, { method: opts.method || "GET", headers: h, body: opts.body && JSON.stringify(opts.body), cache: "no-store" }); }
    catch (e) { throw new Trouble("offline", "Can't reach GitHub. Check your internet connection, then save again. Nothing you typed is lost."); }
    if (res.ok) return opts.raw ? res.text() : res.json();
    if (res.status === 401) throw new Trouble("key", "GitHub didn't accept the key. It may have expired or been deleted.");
    if (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") throw new Trouble("busy", "GitHub is asking for a break. Try again in a few minutes.");
    if (res.status === 403 || res.status === 404) throw new Trouble("key", "This key can't change the scrapbook. Check it covers the " + repo().split("/")[1] + " repository with Contents set to Read and write.");
    if (res.status === 409 || res.status === 422) throw new Trouble("clash", "Someone else saved at the same moment. Save again.");
    throw new Trouble("other", "GitHub had a problem (" + res.status + "). Try again in a minute.");
  }
  function parse(text) {
    var a = text.indexOf("{", text.indexOf("window.SCRAPBOOK")), b = text.lastIndexOf("}");
    try { return B.tidy(JSON.parse(text.slice(a, b + 1))); } catch (e) {}
    try { var w = {}; new Function("window", text)(w); return B.tidy(w.SCRAPBOOK); }  /* edited by hand, so not strict JSON */
    catch (e) { throw new Trouble("file", "entries.js on GitHub has a typing mistake, so saving is paused to protect it. Fix that file first."); }
  }
  function write(d) {
    return "/* Everything in the scrapbook. The website writes this file when you save.\n   You can also edit it by hand: run git pull first, and see README.md. */\nwindow.SCRAPBOOK = " + JSON.stringify(d, null, 2) + ";\n";
  }
  function pictures(d) { var o = {}; d.entries.forEach(function (e) { (e.photos || []).forEach(function (p) { o[p.src] = 1; }); }); return o; }

  /* Fetch the newest version, make one change to it, save it as one commit.
     If the other person saved in between, start again from their version. */
  async function commit(message, change, files) {
    var blobs = {}, tries, f;
    for (f of files || []) blobs[f.path] = (await call("git/blobs", { method: "POST", body: { content: f.base64, encoding: "base64" } })).sha;
    for (tries = 0; ; tries++) {
      try {
        var head = (await call("git/ref/heads/" + BRANCH)).object.sha, base = (await call("git/commits/" + head)).tree.sha;
        var d = parse(await call("contents/entries.js?ref=" + head, { raw: true })), before = pictures(d);
        change(d); d.saved = new Date().toISOString();
        var after = pictures(d), tree = [{ path: "entries.js", mode: "100644", type: "blob", content: write(d) }];
        (files || []).forEach(function (f) { if (after[f.path]) tree.push({ path: f.path, mode: "100644", type: "blob", sha: blobs[f.path] }); });
        var gone = Object.keys(before).filter(function (p) { return !after[p] && /^images\/[^/]+$/.test(p) && !/^images\/sticker-/.test(p); });
        if (gone.length) {
          var there = {}; (await call("git/trees/" + base + "?recursive=1")).tree.forEach(function (t) { there[t.path] = 1; });
          gone.forEach(function (p) { if (there[p]) tree.push({ path: p, mode: "100644", type: "blob", sha: null }); });
        }
        var t = await call("git/trees", { method: "POST", body: { base_tree: base, tree: tree } });
        var c = await call("git/commits", { method: "POST", body: { message: message, tree: t.sha, parents: [head] } });
        await call("git/refs/heads/" + BRANCH, { method: "PATCH", body: { sha: c.sha, force: false } });
        return d;
      } catch (e) { if (e.kind !== "clash" || tries >= 3) throw e; await new Promise(function (r) { setTimeout(r, 400 * (tries + 1)); }); }
    }
  }

  /* The published copy can be a few minutes behind, so look for a newer one quietly */
  var saving = false;
  async function refresh() {
    if (!repo() || !/^https/.test(location.protocol) || saving || document.querySelector("dialog[open]")) return;
    try {
      var text = keep(KEY) ? await call("contents/entries.js?ref=" + BRANCH, { raw: true }) : await fetch("https://raw.githubusercontent.com/" + repo() + "/" + BRANCH + "/entries.js", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.text(); });
      var d = parse(text);
      if (!saving && !document.querySelector("dialog[open]") && (d.saved || "") > (B.data().saved || "")) B.update(d);
    } catch (e) {}
  }

  /* ================= photos ================= */
  async function shrink(file) {
    var u = URL.createObjectURL(file), i = new Image();
    try { i.src = u; await i.decode(); } catch (e) { URL.revokeObjectURL(u); throw new Trouble("photo", "Couldn't open " + file.name + ". If it's an iPhone HEIC photo, try from the iPhone or in Safari."); }
    var k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    var url = c.toDataURL("image/jpeg", .8);   /* redrawing leaves location and camera details behind */
    return { path: "images/" + today() + "-" + Math.random().toString(36).slice(2, 9) + ".jpg", base64: url.split(",")[1], url: url };
  }

  /* ================= dialogs ================= */
  var box, toast, dirty = false, after = null;
  function open(title, html, cls) {
    dirty = false;
    box.className = "sheet " + (cls || "");
    box.innerHTML = '<form novalidate><header><h2 id="sheet-title">' + esc(title) + '</h2><button type="button" class="x" data-close aria-label="Close">Close</button></header><div class="fields">' + html + '</div></form>';
    if (!box.open) box.showModal();
    box.scrollTop = 0;
  }
  function close(force) {
    if (!force && dirty && !confirm("Close without saving?")) return;
    dirty = false; box.close();
  }
  function say(msg, bad) { toast.textContent = msg; toast.className = "show" + (bad ? " bad" : ""); clearTimeout(say.t); if (!bad) say.t = setTimeout(function () { toast.className = ""; }, 4200); }
  function field(label, name, value, more) { more = more || {};
    return '<label class="f ' + (more.cls || "") + '"><span>' + label + (more.opt ? " <small>optional</small>" : "") + "</span>" + (more.area ? '<textarea name="' + name + '" rows="' + more.area + '" ' : '<input name="' + name + '" type="' + (more.type || "text") + '" value="' + esc(value) + '" ') + 'autocomplete="off" ' + (more.attr || "") + (more.area ? ">" + esc(value) + "</textarea>" : ">") + "</label>"; }
  function picks(legend, name, options, value) {
    return '<fieldset class="f picks"><legend>' + legend + "</legend>" + options.map(function (o) { return '<label style="--tone:' + (o.color || "#171445") + '"><input type="radio" name="' + name + '" value="' + esc(o.id) + '"' + (o.id === value ? " checked" : "") + "><span>" + o.label + "</span></label>"; }).join("") + "</fieldset>";
  }
  function sectionPicks(v) { return picks("Section", "section", B.data().sections.map(function (s) { return { id: s.id, label: esc(s.tab), color: s.color }; }), v); }
  function bottom(label, extra) { return '<p class="err" role="alert"></p><div class="row">' + (extra || "") + '<button class="go" type="submit">' + label + "</button></div>"; }
  function err(t) { var e = box.querySelector(".err"); if (e) { e.textContent = t; if (t) e.scrollIntoView({ block: "nearest" }); } }
  function val(n) { var e = box.querySelector("form").elements[n]; return e ? String(e.value || "").trim() : ""; }
  function form(fn) { box.querySelector("form").onsubmit = function (ev) { ev.preventDefault(); err(""); if (!saving) fn(); }; }

  /* Save, with the form kept open and filled in if anything goes wrong */
  async function save(message, change, files, done) {
    if (!keep(KEY)) { stash(function () { save(message, change, files, done); }); return; }
    var btn = box.querySelector(".go"), label = btn && btn.textContent;
    saving = true; box.classList.add("busy"); if (btn) btn.textContent = "Saving";
    try {
      var d = await commit(message, change, files);
      (files || []).forEach(function (f) { B.fresh[f.path] = f.url; });
      saving = false; box.classList.remove("busy"); close(true); done(d);
    } catch (e) {
      saving = false; box.classList.remove("busy"); if (btn) btn.textContent = label;
      if (e.kind === "key") stash(function () { save(message, change, files, done); }, e.message);
      else if (e.message && box.open) err(e.message); else { if (!e.kind) console.error(e); say(e.message || "That didn't save. Try again.", true); }
    }
  }

  /* Ask for the key without losing the form underneath */
  function stash(next, why) {
    var form = box.querySelector("form"), cls = box.className, wasDirty = dirty;
    askKey(function () { if (form) { box.className = cls; box.replaceChildren(form); dirty = wasDirty; if (!box.open) box.showModal(); } next(); }, why, form && function () { box.className = cls; box.replaceChildren(form); dirty = wasDirty; });
  }
  function askKey(next, why, back) {
    var r = repo().split("/"), make = "https://github.com/settings/personal-access-tokens/new?name=" + encodeURIComponent(r[1] + " website") + "&description=" + encodeURIComponent("Lets the scrapbook website save changes") + "&target_name=" + r[0] + "&expires_in=365&contents=write";
    open("Unlock editing", (why ? '<p class="warn">' + esc(why) + "</p>" : "") +
      "<p>Anyone can read the scrapbook. Changing it takes a key from GitHub, once per phone or computer.</p>" +
      '<ol class="steps"><li><a href="' + make + '" target="_blank" rel="noopener">Make a key on GitHub</a>, signed in as <b>' + esc(r[0]) + "</b>.</li><li><b>Important:</b> under <b>Repository access</b>, change <b>All repositories</b> to <b>Only select repositories</b>, then pick <b>" + esc(r[1]) + "</b>. Otherwise the key can change everything you have on GitHub.</li><li>Check <b>Contents</b> says <b>Read and write</b>, then press <b>Generate token</b>.</li><li>Copy it and paste it here.</li></ol>" +
      '<input class="vh" name="username" autocomplete="username" value="' + esc(r[1]) + '" tabindex="-1" aria-hidden="true">' +
      '<label class="f"><span>Key</span><input name="key" type="password" autocomplete="current-password" spellcheck="false"></label>' +
      '<p class="small">It is kept in this browser and sent only to GitHub. Treat it like a password: don\'t put it in a chat or a shared note.</p>' + bottom("Unlock", back ? '<button type="button" class="plain" data-back>Go back</button>' : ""), "key");
    var b = box.querySelector("[data-back]"); if (b) b.onclick = back;
    box.querySelector("[name=key]").focus();
    form(async function () {
      var k = val("key"), btn = box.querySelector(".go");
      if (!k) return err("Paste the key first.");
      btn.textContent = "Checking"; box.classList.add("busy");
      try { await call("git/blobs", { method: "POST", body: { content: "key check", encoding: "utf-8" } }, k); keep(KEY, k); box.classList.remove("busy"); document.documentElement.classList.add("unlocked"); say("Editing is unlocked on this device."); if (next) next(); else close(true); }
      catch (e) { box.classList.remove("busy"); btn.textContent = "Unlock"; err(e.message || "That didn't work. Try again."); }
    });
  }

  /* ================= ideas ================= */
  function findForm(w, shared) {
    var isNew = !w.id, me = keep(ME), D = B.data(), fields =
      field("Link", "link", w.link || "", { opt: 1, type: "url", attr: 'inputmode="url" placeholder="Paste from TikTok, Instagram or anywhere"' }) +
      field("What is it?", "place", w.place || "", { attr: 'maxlength="80" placeholder="Name of the place or thing to do"' }) + sectionPicks(w.section || "") +
      '<div class="two">' + field("Where", "where", w.where || "", { opt: 1, attr: 'maxlength="60"' }) + field("Why it looked good", "note", w.note || "", { opt: 1, attr: 'maxlength="160"' }) + "</div>" +
      picks("Found by", "by", D.people.map(function (p) { return { id: p, label: esc(p) }; }), isNew ? me : w.by) +
      (isNew ? "" : '<label class="tick"><input type="checkbox" name="done"' + (w.done ? " checked" : "") + "> We've done this one</label>");
    open(isNew ? "Save an idea" : "Edit idea", fields + bottom("Save", isNew ? "" : '<button type="button" class="plain danger" data-del>Delete</button>'), "find");
    var link = box.querySelector("[name=link]"), note = box.querySelector("[name=note]"), last = "";
    async function look() {
      var u = safeLink(link.value); if (!u || u === last) return; last = u;
      if (!/tiktok\.com/i.test(u) || note.value) return;
      try { var j = await fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(u)).then(function (r) { if (!r.ok) throw 0; return r.json(); });
        if (j.title && !note.value && safeLink(link.value) === u) { var t = j.title.replace(/#\S+/g, "").replace(/\s+/g, " ").trim(); note.value = t.length > 90 ? t.slice(0, 88).replace(/\s\S*$/, "") + "…" : t; } } catch (e) {}
    }
    link.addEventListener("change", look); link.addEventListener("paste", function () { setTimeout(look, 0); });
    if (w.link) look();
    (w.link && !w.place ? box.querySelector("[name=place]") : isNew ? link : box.querySelector("[name=place]")).focus();
    if (shared) dirty = true;
    form(function () {
      var raw = val("link"), n = { section: val("section"), place: val("place"), where: val("where"), link: safeLink(raw), note: val("note"), by: val("by") };
      if (!n.place) { box.querySelector("[name=place]").focus(); return err("Give it a name, so you know what it is later."); }
      if (!n.section) return err("Pick a section.");
      if (raw && !n.link) return err("That link doesn't look right. It should start with https://");
      if (n.by) keep(ME, n.by);
      var id = w.id || newId("f"), done = !isNew && box.querySelector("[name=done]").checked;
      save((isNew ? "Save idea: " : "Edit idea: ") + n.place, function (d) {
        var o = d.wishlist.filter(function (x) { return x.id === id; })[0];
        if (!o) d.wishlist.push(o = { id: id, added: w.added || today() });
        Object.assign(o, n); delete o.sample; if (done) o.done = true; else delete o.done;
      }, null, function (d) { B.update(d, isNew ? "to-try" : null); say(isNew ? "Saved to your ideas." : "Idea updated."); });
    });
    var del = box.querySelector("[data-del]");
    if (del) del.onclick = function () { if (confirm("Delete " + w.place + " from your ideas?")) save("Delete idea: " + w.place, function (d) { d.wishlist = d.wishlist.filter(function (x) { return x.id !== w.id; }); }, null, function (d) { B.update(d); say("Idea deleted."); }); };
  }
  function findCard(w, drawn) {
    var s = B.section(w.section), from = B.site(w.link), link = /^https?:\/\//i.test(w.link || "") ? w.link : "";
    var meta = [w.where, w.added && "saved " + B.ago(w.added), w.by && "by " + w.by].filter(Boolean).join(", ");
    open(drawn ? "Tonight's answer" : "Your idea", '<div class="slipcard" style="--tone:' + s.color + '"><p class="kindof">' + esc(s.tab) + '</p><p class="what">' + esc(w.place) + "</p>" + (meta ? "<p>" + esc(meta) + "</p>" : "") + (w.note ? '<p class="why">' + esc(w.note) + "</p>" : "") + "</div>" +
      '<div class="stack">' + (link ? '<a class="go" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + (from ? "Open on " + esc(from) : "Open the link") + "</a>" : "") +
      (w.done ? "" : '<button type="button" class="go second" data-went>We went! Make a page</button>') + '<div class="row">' + (drawn ? '<button type="button" class="plain" data-redraw>Draw again</button>' : "") + '<button type="button" class="plain" data-editfind>Edit</button></div></div>', "card");
    var q = function (x) { return box.querySelector(x); };
    if (q("[data-went]")) q("[data-went]").onclick = function () { pageForm({ section: w.section, title: w.place, where: w.where, date: today() }, w); };
    q("[data-editfind]").onclick = function () { findForm(w); };
    if (q("[data-redraw]")) q("[data-redraw]").onclick = function () { close(true); drawOne(w.id); };
  }

  /* Shake the fortune box */
  var shaking = false;
  function drawOne(not) {
    var pool = B.waiting().filter(function (w) { return !B.only() || B.section(w.section).id === B.only(); }), el = document.querySelector("#pages .omikuji .box");
    if (pool.length > 1) pool = pool.filter(function (w) { return w.id !== not; });
    if (!pool.length) return say("Nothing waiting under " + B.section(B.only()).tab + ". Choose All, or save an idea first.");
    var w = pool[Math.floor(Math.random() * pool.length)];
    if (!el || !el.animate || B.calm.matches) return findCard(w, true);
    if (shaking) return; shaking = true;
    var stick = el.querySelector(".stickout");
    el.animate([0, 1, 2, 3, 4, 5, 6].map(function (k) { return { transform: k === 0 || k === 6 ? "none" : "translateY(" + (k % 2 ? -16 : 6) + "px) rotateZ(" + (k % 2 ? -9 : 9) + "deg) rotateY(" + (k % 2 ? 24 : -24) + "deg)" }; }), { duration: 900, easing: "cubic-bezier(.4,0,.3,1)" });
    stick.animate([{ transform: "translateY(96px)" }, { transform: "translateY(-14px)", offset: .75 }, { transform: "none" }], { duration: 520, delay: 820, easing: "cubic-bezier(.2,.9,.3,1)", fill: "both" });
    setTimeout(function () { shaking = false; if (!box.open) findCard(w, true); stick.getAnimations().forEach(function (a) { a.cancel(); }); }, 1560);
  }

  /* ================= pages ================= */
  var LOOKS = [["table", "Big torn photo", '<rect x="3" y="5" width="25" height="16" transform="rotate(-3 15 13)"/><circle cx="22" cy="28" r="8"/><rect x="4" y="27" width="11" height="10"/>'], ["feast", "Wide photo on top", '<rect x="0" y="0" width="32" height="20"/><path d="M4 28h20M4 33h14"/>'], ["night", "Dark page", '<rect x="0" y="0" width="32" height="42" class="dk"/><rect x="4" y="6" width="17" height="14" class="lt"/><rect x="13" y="23" width="15" height="13" class="lt"/>'], ["route", "Trail", '<path d="M3 22c8-6 9 8 17 3s6-9 10-8" stroke-dasharray="1 3"/><rect x="4" y="26" width="15" height="11"/><path d="M4 7h16M4 12h11"/>']];
  var USUAL = { cafes: "table", restaurants: "feast", bars: "night", activities: "route" };
  var STICKERS = [["", "None"], ["croissant", "Croissant"], ["noodles", "Noodles"], ["smile", "Coffee"], ["drink", "Drink"], ["book", "Book"], ["roll", "Cinnamon roll"], ["eggs", "Eggs"]];

  function pageForm(e, idea) {
    var D = B.data(), isNew = !e.id, photos = (e.photos || []).map(function (p) { return Object.assign({}, p); }), files = {}, looked = !!e.layout;
    var layout = e.layout || USUAL[e.section] || "table", items = (e.items || []).slice(0); if (!items.length) items = [{ item: "", note: "" }];
    open(isNew ? "Add a page" : "Edit page", sectionPicks(e.section || "") +
      '<div class="two">' + field("Name", "title", e.title || "", { attr: 'maxlength="60" placeholder="Where you went"' }) + field("Suburb or area", "where", e.where || "", { opt: 1, attr: 'maxlength="60"' }) + "</div>" +
      '<div class="two">' + field("Date", "date", /^\d{4}-\d\d-\d\d$/.test(e.date) ? e.date : isNew ? today() : "", { type: "date" }) + field("One line to remember", "caption", e.caption || "", { opt: 1, attr: 'maxlength="70"' }) + "</div>" +
      '<fieldset class="f"><legend>Photos <small>up to 3</small></legend><div class="photos"></div><label class="addphoto"><input type="file" accept="image/*" multiple><span>Add photos</span></label><p class="small">Shrunk and stripped of location before they\'re saved.</p></fieldset>' +
      field("The story", "story", e.story || "", { area: 5, opt: 1 }) +
      '<fieldset class="f"><legend class="listname"></legend><div class="items"></div><button type="button" class="plain" data-additem>Add another</button></fieldset>' +
      '<fieldset class="f"><legend>Our rating</legend>' + D.people.map(function (p, i) { var v = (e.ratings || [])[i]; return '<label class="rate p' + i % 2 + '"><span>' + esc(p) + ' <output></output></span><i aria-hidden="true"></i><input type="range" name="rate' + i + '" min="0" max="5" step="0.5" value="' + (v == null ? 0 : v) + '"></label>'; }).join("") + '<p class="small">Slide to 0 to leave a rating off.</p></fieldset>' +
      picks("Page style", "layout", LOOKS.map(function (l) { return { id: l[0], label: '<svg viewBox="0 0 32 42" aria-hidden="true">' + l[2] + "</svg>" + l[1] }; }), layout) +
      '<label class="f"><span>Sticker</span><select name="sticker">' + STICKERS.map(function (s) { var v = s[0] && "images/sticker-" + s[0] + ".webp"; return '<option value="' + v + '"' + (v === (e.sticker || "") ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select></label>" +
      bottom(isNew ? "Add to the book" : "Save page", isNew ? "" : '<button type="button" class="plain danger" data-del>Delete page</button>'), "wide looks");
    var pbox = box.querySelector(".photos"), ibox = box.querySelector(".items");
    function read() {
      pbox.querySelectorAll(".ph").forEach(function (r, i) { photos[i].caption = r.querySelector("[data-cap]").value.trim(); photos[i].alt = r.querySelector("[data-alt]").value.trim(); });
      items = [].map.call(ibox.querySelectorAll(".it"), function (r) { return { item: r.children[0].value.trim(), note: r.children[1].value.trim() }; });
    }
    function showPhotos() {
      pbox.innerHTML = photos.map(function (p, i) { return '<div class="ph"><img src="' + esc(p.url || B.fresh[p.src] || p.src) + '" alt=""><div><input data-cap aria-label="Caption for photo ' + (i + 1) + '" placeholder="Caption" maxlength="40" value="' + esc(p.caption || "") + '"><input data-alt aria-label="What photo ' + (i + 1) + ' shows" placeholder="What it shows, in a few words" maxlength="140" value="' + esc(p.alt || "") + '"><p>' +
        (i ? '<button type="button" class="plain" data-up="' + i + '">Move up</button>' : '<span class="small">Main photo</span>') + '<button type="button" class="plain danger" data-rm="' + i + '">Remove</button></p></div></div>'; }).join("");
      box.querySelector(".addphoto").hidden = photos.length >= 3;
    }
    function showItems() { ibox.innerHTML = items.map(function (t, i) { return '<div class="it"><input aria-label="Item ' + (i + 1) + '" placeholder="What it was" maxlength="60" value="' + esc(t.item) + '"><input aria-label="Note on item ' + (i + 1) + '" placeholder="How it was" maxlength="60" value="' + esc(t.note) + '"></div>'; }).join(""); box.querySelector("[data-additem]").hidden = items.length >= 4; }
    function name() { var s = val("section"); box.querySelector(".listname").textContent = s ? B.section(s).list : "What we had"; }
    function rates() { box.querySelectorAll(".rate").forEach(function (r) { var v = +r.querySelector("input").value, h = "", k; for (k = 0; k < 5; k++) h += B.onigiri(v - k); r.querySelector("i").innerHTML = h; r.querySelector("output").textContent = v ? B.half(v) + " out of 5" : "not rated"; }); }
    showPhotos(); showItems(); name(); rates();
    box.querySelector(".fields").onclick = function (ev) {
      var u = ev.target.dataset.up, x = ev.target.dataset.rm; if (u == null && x == null && ev.target.dataset.additem == null) return;
      read(); dirty = true;
      if (u != null) { photos.splice(u - 1, 0, photos.splice(+u, 1)[0]); showPhotos(); }
      if (x != null) { photos.splice(+x, 1); showPhotos(); }
      if (ev.target.dataset.additem != null) { items.push({ item: "", note: "" }); showItems(); ibox.lastChild.firstChild.focus(); }
    };
    box.querySelector("form").oninput = function (ev) {
      dirty = true;
      if (ev.target.type === "range") rates();
      if (ev.target.name === "layout") looked = true;
      if (ev.target.name === "section") { name(); if (!looked && USUAL[ev.target.value]) box.querySelector('[name=layout][value="' + USUAL[ev.target.value] + '"]').checked = true; }
    };
    box.querySelector("[type=file]").onchange = async function (ev) {
      var list = [].slice.call(ev.target.files, 0, 3 - photos.length); err(""); read();
      for (var f of list) try { var p = await shrink(f); files[p.path] = p; photos.push({ src: p.path, url: p.url, caption: "", alt: "" }); } catch (x) { err(x.message); }
      ev.target.value = ""; dirty = true; showPhotos();
    };
    form(function () {
      read();
      var n = { section: val("section"), layout: val("layout"), date: val("date"), title: val("title"), where: val("where"), caption: val("caption"), story: val("story") };
      if (!n.section) { box.querySelector("[name=section]").focus(); return err("Pick a section."); }
      if (!n.title) { box.querySelector("[name=title]").focus(); return err("Give the page a name."); }
      n.items = items.filter(function (t) { return t.item; });
      n.ratings = D.people.map(function (p, i) { return +val("rate" + i); }); if (!n.ratings.some(Boolean)) n.ratings = [];
      n.photos = photos.map(function (p) { return { src: p.src, alt: p.alt || p.caption || "Photo from " + n.title, caption: p.caption || "" }; });
      n.sticker = val("sticker");
      var id = e.id || newId("p"), send = photos.filter(function (p) { return files[p.src]; }).map(function (p) { return files[p.src]; });
      save((isNew ? "Add page: " : "Edit page: ") + n.title, function (d) {
        var o = d.entries.filter(function (x) { return x.id === id; })[0];
        if (!o) d.entries.push(o = { id: id });
        Object.assign(o, n); delete o.sample;
        if (idea) d.wishlist.forEach(function (w) { if (w.id === idea.id) w.done = true; });
      }, send, function (d) { B.update(d, id); say(isNew ? "Added to the book." : "Page saved."); });
    });
    var del = box.querySelector("[data-del]");
    if (del) del.onclick = function () { if (confirm("Delete the page for " + e.title + "? Its photos are removed from the site too.")) save("Delete page: " + e.title, function (d) { d.entries = d.entries.filter(function (x) { return x.id !== e.id; }); }, null, function (d) { B.update(d, B.section(e.section).id); say("Page deleted."); }); };
    if (!isNew || idea) box.querySelector("h2").setAttribute("tabindex", "-1"), box.querySelector("h2").focus();
  }

  function coverForm() {
    var D = B.data(), samples = D.entries.concat(D.wishlist).filter(function (x) { return x.sample; }).length;
    open("Names and title", field("Title", "title", D.title, { attr: 'maxlength="40"' }) + '<div class="two">' + D.people.map(function (p, i) { return field(i ? "And" : "Names", "person" + i, p, { attr: 'maxlength="24"' }); }).join("") + "</div>" +
      (samples ? '<label class="tick"><input type="checkbox" name="clear"> Remove the ' + samples + " sample pages and ideas</label>" : "") + bottom("Save", keep(KEY) ? '<button type="button" class="plain" data-lock>Lock this device</button>' : ""), "find");
    form(function () {
      var t = val("title"), names = D.people.map(function (p, i) { return val("person" + i) || p; }), clear = box.querySelector("[name=clear]"), wipe = clear && clear.checked;
      if (!t) return err("The book needs a title.");
      save(wipe ? "Remove the sample pages" : "Edit names and title", function (d) {
        var was = d.people; d.title = t; d.people = names;
        d.wishlist.forEach(function (w) { var i = was.indexOf(w.by); if (i >= 0) w.by = names[i]; });
        if (wipe) { d.entries = d.entries.filter(function (x) { return !x.sample; }); d.wishlist = d.wishlist.filter(function (x) { return !x.sample; }); }
      }, null, function (d) { B.update(d); say("Saved."); });
    });
    var l = box.querySelector("[data-lock]"); if (l) l.onclick = function () { keep(KEY, ""); document.documentElement.classList.remove("unlocked"); close(true); say("This device can read the book but not change it."); };
  }

  /* ================= wiring ================= */
  function act(a, el) {
    var D = B.data(), s = B.spread();
    if (a === "find") findForm({ section: el.dataset.section || (B.only && s.slug === "to-try" ? B.only() : D.sections.some(function (x) { return x.id === s.tab; }) ? s.tab : "") });
    if (a === "page") pageForm({ section: D.sections.some(function (x) { return x.id === s.tab; }) ? s.tab : "" });
    if (a === "edit") pageForm(D.entries.filter(function (e) { return e.id === el.dataset.id; })[0]);
    if (a === "cover") coverForm();
    if (a === "draw") drawOne();
  }
  function shared() {
    var text = "", m = /[#&]save=([^&]*)/.exec(location.hash), q = new URLSearchParams(location.search);
    if (m) { try { text = decodeURIComponent(m[1]); } catch (e) { text = m[1]; } }
    else if (q.get("url") || q.get("text") || q.get("title")) text = [q.get("url"), q.get("text"), q.get("title")].filter(Boolean).join(" ");
    if (!text) return;
    history.replaceState(null, "", location.pathname + "#to-try");
    B.update(B.data(), "to-try");
    var link = safeLink(text), rest = text.replace(link, "").trim();
    findForm({ link: link, note: link ? rest.slice(0, 120) : "", place: link ? "" : rest.slice(0, 80) }, true);
  }
  function start() {
    B = window.BOOK; esc = B.esc;
    box = document.getElementById("sheet"); toast = document.getElementById("toast");
    if (keep(KEY)) document.documentElement.classList.add("unlocked");
    document.addEventListener("click", function (ev) {
      var a = ev.target.closest("[data-act]"), f = ev.target.closest("[data-find]");
      if (a) act(a.dataset.act, a);
      else if (f) { var w = B.data().wishlist.filter(function (x) { return x.id === f.dataset.find; })[0]; if (w) findCard(w); }
      if (ev.target.closest("[data-close]") || ev.target === box && !dirty && !saving) close();
      if (ev.target === toast) toast.className = "";
    });
    box.addEventListener("input", function () { dirty = true; });
    box.addEventListener("cancel", function (ev) { ev.preventDefault(); if (!saving) close(); });
    addEventListener("beforeunload", function (ev) { if (dirty || saving) ev.preventDefault(); });
    addEventListener("hashchange", shared);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    shared(); refresh();
  }
  if (window.BOOK && document.documentElement.classList.contains("ready")) start(); else document.addEventListener("bookready", start, { once: true });
})();
