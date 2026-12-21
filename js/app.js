/* ==========================================================================
   Mayurbhanj DST Project website — main script
   - Reads site.json (title, tabs) and builds the header + tab bar.
   - Each tab is a Markdown file in content/; it is fetched and rendered.
   - URLs look like  #/introduction  or  #/introduction/objectives
   You normally do NOT need to edit this file to change content.
   ========================================================================== */

(function () {
  "use strict";

  const state = { site: null, current: null, mdCache: {}, spy: null };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function slugify(text) {
    return text.toLowerCase().trim()
      .replace(/[’'"]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section";
  }

  async function fetchText(url) {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Could not load ${url} (HTTP ${res.status})`);
    return res.text();
  }

  // ---------- Header, tabs, footer ----------
  function buildChrome(site) {
    $("#site-title").textContent = site.title;
    $("#site-subtitle").textContent = site.subtitle || "";
    $("#site-funder").textContent = site.funder ? `Funded by ${site.funder}` : "";
    $("#site-institute").textContent = site.institute || "";
    $("#footer-ack").textContent =
      `This project is funded by the ${site.funder}. Implemented by ${site.institute}.`;
    $("#footer-team").textContent = site.team || "";
    $("#footer-updated").textContent = site.lastUpdated ? `Last updated: ${site.lastUpdated}` : "";

    $("#tabs").innerHTML = site.tabs.map((t, i) =>
      `<li><a href="#/${t.id}" data-tab="${t.id}"><span class="num">${i + 1}</span>${t.label}</a></li>`
    ).join("");
  }

  function setActiveTab(id) {
    $$("#tabs a").forEach(a => {
      const on = a.dataset.tab === id;
      if (on) {
        a.setAttribute("aria-current", "page");
        a.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  // ---------- Routing ----------
  function parseHash() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    return { tab: parts[0], section: parts[1] };
  }

  async function route() {
    const { tab, section } = parseHash();
    const site = state.site;
    const t = site.tabs.find(x => x.id === tab) || site.tabs[0];

    const fresh = state.current !== t.id;
    if (fresh) {
      await renderTab(t);
      if (!section) window.scrollTo({ top: 0 });
    }
    if (section) {
      const el = document.getElementById(section);
      // Jump instantly after loading a new tab; scroll smoothly within the same tab
      if (el) el.scrollIntoView({ behavior: fresh ? "instant" : "smooth", block: "start" });
    }
  }

  // ---------- Rendering ----------
  async function renderTab(tab) {
    const article = $("#article");
    state.current = tab.id;
    setActiveTab(tab.id);
    document.title = `${tab.label} · ${state.site.title}`;
    article.innerHTML = `<p class="loading">Loading…</p>`;

    let md;
    try {
      md = state.mdCache[tab.file] ?? (state.mdCache[tab.file] = await fetchText(tab.file));
    } catch (err) {
      article.innerHTML = errorHtml(err);
      return;
    }
    if (state.current !== tab.id) return; // user moved on while loading

    article.innerHTML = marked.parse(md, { gfm: true });
    enhance(article, tab);
    buildToc(article, tab);
    buildPager(tab);
    await window.Components.mountAll(article);
  }

  function enhance(article, tab) {
    // Heading ids (for the "On this page" menu and shareable links)
    const used = new Set();
    $$("h2, h3", article).forEach(h => {
      let id = slugify(h.textContent);
      while (used.has(id)) id += "-2";
      used.add(id);
      h.id = id;
    });

    // Callouts:  > [!TODO] …   > [!NOTE] …   > [!KEY] …
    $$("blockquote", article).forEach(bq => {
      const first = bq.querySelector("p");
      if (!first) return;
      const m = first.innerHTML.match(/^\s*\[!(TODO|NOTE|KEY)\]\s*(<br>)?/i);
      if (!m) return;
      const kind = m[1].toUpperCase();
      first.innerHTML = first.innerHTML.slice(m[0].length);
      const labels = { TODO: "To be updated", NOTE: "Note", KEY: "Key finding" };
      bq.classList.add("callout", kind.toLowerCase());
      bq.insertAdjacentHTML("afterbegin", `<span class="callout-label">${labels[kind]}</span>`);
    });

    // Tables: scroll wrapper + right-align numeric cells
    $$("table", article).forEach(tbl => {
      if (tbl.closest(".gantt")) return;
      const wrap = document.createElement("div");
      wrap.className = "table-wrap";
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
      // Right-align a column only if every filled cell in it is a number
      const isNum = t => /^[\s\d.,%+−-]+$/.test(t) && /\d/.test(t);
      const rows = $$("tbody tr", tbl);
      const ncols = rows[0] ? rows[0].children.length : 0;
      for (let c = 0; c < ncols; c++) {
        const cells = rows.map(r => r.children[c]).filter(Boolean);
        const filled = cells.filter(td => td.textContent.trim());
        if (filled.length && filled.every(td => isNum(td.textContent))) {
          cells.forEach(td => td.classList.add("num"));
          const th = tbl.querySelectorAll("thead th")[c];
          if (th) th.classList.add("num");
        }
      }
    });

    // Lone Markdown images become figures with captions (from the alt text)
    $$("p > img:only-child", article).forEach(img => {
      const p = img.parentElement;
      const fig = document.createElement("figure");
      fig.appendChild(img);
      if (img.alt) fig.insertAdjacentHTML("beforeend", `<figcaption>${img.alt}</figcaption>`);
      p.replaceWith(fig);
    });

    // Click-to-zoom for figures
    const figImgs = $$("figure img", article).filter(i => !i.closest(".gallery"));
    figImgs.forEach((img, i) => {
      img.loading = "lazy";
      img.addEventListener("click", () =>
        window.Lightbox.open(figImgs.map(x => ({
          src: x.src, caption: x.closest("figure").querySelector("figcaption")?.textContent || x.alt
        })), i));
    });

    // Links: internal section links (#objectives) -> #/tab/objectives ; external open in new tab
    $$("a[href]", article).forEach(a => {
      const href = a.getAttribute("href");
      if (/^#[^/]/.test(href)) a.setAttribute("href", `#/${tab.id}/${href.slice(1)}`);
      else if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    });
  }

  function buildToc(article, tab) {
    const heads = $$("h2", article);
    const items = heads.map(h => `<li><a href="#/${tab.id}/${h.id}" data-id="${h.id}">${h.textContent}</a></li>`).join("");
    $("#toc").innerHTML = items;
    $("#toc-mobile ul").innerHTML = items;
    $("#toc-mobile").hidden = heads.length < 2;
    $("#toc-mobile").open = false;

    if (state.spy) state.spy.disconnect();
    if (!("IntersectionObserver" in window) || !heads.length) return;
    state.spy = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        $$("#toc a").forEach(a => a.classList.toggle("active", a.dataset.id === e.target.id));
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    heads.forEach(h => state.spy.observe(h));
  }

  function buildPager(tab) {
    const tabs = state.site.tabs;
    const i = tabs.findIndex(t => t.id === tab.id);
    const prev = tabs[i - 1], next = tabs[i + 1];
    $("#pager").innerHTML =
      (prev ? `<a class="prev" href="#/${prev.id}"><small>← Previous</small>${prev.label}</a>` : "") +
      (next ? `<a class="next" href="#/${next.id}"><small>Next →</small>${next.label}</a>` : "");
  }

  function errorHtml(err) {
    const fileHint = location.protocol === "file:"
      ? `<p>You opened <code>index.html</code> directly from the folder. Browsers block loading the content files that way.
         Double-click <b>start.bat</b> (Windows) or run <code>python -m http.server 8000</code> in this folder,
         then open <a href="http://localhost:8000">http://localhost:8000</a>.</p>`
      : "";
    return `<div class="error-box"><p><b>Could not load this page.</b> ${err.message}</p>${fileHint}</div>`;
  }

  // ---------- Lightbox (shared with gallery component) ----------
  window.Lightbox = (function () {
    const box = $("#lightbox");
    const img = $("img", box), cap = $("figcaption", box);
    let list = [], idx = 0;
    function show() {
      const item = list[idx];
      img.src = item.src; img.alt = item.caption || "";
      cap.textContent = item.caption || "";
      $(".lightbox-prev", box).hidden = $(".lightbox-next", box).hidden = list.length < 2;
    }
    function open(items, i) { list = items; idx = i; show(); box.hidden = false; $(".lightbox-close", box).focus(); }
    function close() { box.hidden = true; img.src = ""; }
    function step(d) { idx = (idx + d + list.length) % list.length; show(); }
    $(".lightbox-close", box).addEventListener("click", close);
    $(".lightbox-prev", box).addEventListener("click", () => step(-1));
    $(".lightbox-next", box).addEventListener("click", () => step(1));
    box.addEventListener("click", e => { if (e.target === box) close(); });
    document.addEventListener("keydown", e => {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
    return { open };
  })();

  // ---------- Start ----------
  async function init() {
    try {
      state.site = JSON.parse(await fetchText("site.json"));
    } catch (err) {
      $("#article").innerHTML = errorHtml(err);
      return;
    }
    buildChrome(state.site);
    window.addEventListener("hashchange", route);
    $("#toc-mobile").addEventListener("click", e => { if (e.target.closest("a")) $("#toc-mobile").open = false; });
    route();
  }

  init();
})();
