/* ==========================================================================
   Reusable components that read JSON files from data/.
   Use them inside any Markdown page by writing an HTML placeholder:

     <div data-component="timeline"></div>              milestones (data/timeline.json)
     <div data-component="gantt"></div>                 activity chart (data/timeline.json)
     <div data-component="gallery" data-album="entry-meetings"></div>
     <div data-component="gallery" data-album="all"></div>   every album
     <div data-component="villages"></div>              study villages (data/study-area.json)
     <div data-component="questionnaire"></div>         survey questions (data/questionnaire.json)
   ========================================================================== */

(function () {
  "use strict";

  const jsonCache = {};
  async function getJSON(url) {
    if (!jsonCache[url]) {
      jsonCache[url] = fetch(url, { cache: "no-cache" }).then(r => {
        if (!r.ok) throw new Error(`Could not load ${url}`);
        return r.json();
      });
    }
    return jsonCache[url];
  }

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const STATUS_LABEL = { "completed": "Completed", "in-progress": "In progress", "planned": "Planned" };
  const badge = s => s ? `<span class="badge ${esc(s)}">${STATUS_LABEL[s] || esc(s)}</span>` : "";

  // ---------------- Milestone timeline ----------------
  async function timeline(el) {
    const data = await getJSON("data/timeline.json");
    el.outerHTML = `<ol class="timeline">${data.milestones.map(m => `
      <li class="${esc(m.status)}">
        <div class="tl-head">
          <span class="tl-title">${esc(m.title)}</span>${badge(m.status)}
          <span class="tl-date">${esc(m.date || "Date to be added")}</span>
        </div>
        ${m.description ? `<p class="tl-desc">${esc(m.description)}</p>` : ""}
      </li>`).join("")}</ol>`;
  }

  // ---------------- Gantt chart ----------------
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const toIndex = ym => { const [y, m] = ym.split("-").map(Number); return y * 12 + (m - 1); };

  async function gantt(el) {
    const data = await getJSON("data/timeline.json");
    const acts = data.activities || [];
    const dated = acts.filter(a => a.start && a.end);

    if (!dated.length) {
      el.outerHTML = `<div class="table-wrap"><table>
        <thead><tr><th>Activity</th><th>Period</th><th>Status</th></tr></thead>
        <tbody>${acts.map(a => `<tr><td>${esc(a.name)}</td><td class="muted">Dates to be added</td><td>${badge(a.status)}</td></tr>`).join("")}</tbody>
      </table></div>`;
      return;
    }

    const min = Math.min(...dated.map(a => toIndex(a.start)));
    const max = Math.max(...dated.map(a => toIndex(a.end)));
    const cols = [];
    for (let i = min; i <= max; i++) cols.push(i);

    const head = cols.map(i => `<th>${MONTHS[i % 12]}<br>${String(Math.floor(i / 12)).slice(2)}</th>`).join("");
    const rows = acts.map(a => {
      const s = a.start ? toIndex(a.start) : null, e = a.end ? toIndex(a.end) : null;
      const cells = cols.map(i => {
        const on = s !== null && i >= s && i <= e;
        return `<td class="cell${on ? " on " + esc(a.status || "") : ""}"></td>`;
      }).join("");
      return `<tr><td class="act">${esc(a.name)}</td>${cells}</tr>`;
    }).join("");

    el.outerHTML = `<div class="gantt"><table><thead><tr><th class="act">Activity</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <div class="gantt-legend">
        <span><i style="background:var(--ok)"></i>Completed</span>
        <span><i style="background:var(--accent)"></i>In progress</span>
        <span><i style="background:var(--plan);opacity:.75"></i>Planned</span>
      </div>`;
  }

  // ---------------- Photo gallery ----------------
  function galleryHtml(album, id) {
    const photos = album.photos || [];
    if (!photos.length) {
      // Editing hint is shown only when viewing the site on your own computer
      const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === "file:";
      const hint = local
        ? `Add photos to <code>assets/photos/${esc(id)}/</code> and list them under "${esc(id)}" in <code>data/gallery.json</code>.`
        : "";
      return `<div class="gallery-empty"><b>Photos coming soon</b>${hint}</div>`;
    }
    return `<div class="gallery" data-gallery="${esc(id)}">${photos.map((p, i) => {
      const cap = [p.caption, p.village, p.date].filter(Boolean).join(" · ");
      return `<figure><img src="${esc(p.src)}" alt="${esc(p.caption || "")}" loading="lazy" data-i="${i}">
        ${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
    }).join("")}</div>`;
  }

  async function gallery(el) {
    const data = await getJSON("data/gallery.json");
    const want = el.dataset.album;
    let html;
    if (want === "all") {
      html = Object.entries(data.albums).map(([id, a]) =>
        `<h3 class="gallery-title">${esc(a.title)}</h3>${a.description ? `<p class="muted">${esc(a.description)}</p>` : ""}${galleryHtml(a, id)}`
      ).join("");
    } else {
      const album = data.albums[want];
      html = album ? galleryHtml(album, want)
        : `<div class="gallery-empty">Album "${esc(want)}" is not defined in data/gallery.json.</div>`;
    }
    const wrapper = document.createElement("div");
    wrapper.innerHTML = html;
    wrapper.querySelectorAll(".gallery").forEach(g => {
      const album = data.albums[g.dataset.gallery];
      const items = album.photos.map(p => ({
        src: p.src, caption: [p.caption, p.village, p.date].filter(Boolean).join(" · ")
      }));
      g.addEventListener("click", e => {
        const img = e.target.closest("img");
        if (img) window.Lightbox.open(items, Number(img.dataset.i));
      });
    });
    el.replaceWith(...wrapper.childNodes);
  }

  // ---------------- Study villages ----------------
  async function villages(el) {
    const data = await getJSON("data/study-area.json");
    const rows = [];
    data.blocks.forEach(b => b.gramPanchayats.forEach((gp, i) => {
      rows.push(`<tr>
        <td>${i === 0 ? `<b>${esc(b.name)}</b>` : ""}</td>
        <td>${esc(gp.name)}</td>
        <td>${gp.villages.map(esc).join(", ")}</td>
        <td class="num">${gp.villages.length}</td>
      </tr>`);
    }));
    const total = data.blocks.reduce((n, b) => n + b.gramPanchayats.reduce((m, g) => m + g.villages.length, 0), 0);
    el.outerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Block</th><th>Gram Panchayat</th><th>Villages</th><th class="num">No.</th></tr></thead>
      <tbody>${rows.join("")}<tr><td colspan="3"><b>Total</b></td><td class="num"><b>${total}</b></td></tr></tbody>
    </table></div>`;
  }

  // ---------------- Questionnaire ----------------
  async function questionnaire(el) {
    const data = await getJSON("data/questionnaire.json");
    el.outerHTML = data.sections.map((s, i) => `
      <details class="q-section"${i === 0 ? " open" : ""}>
        <summary>${esc(s.title)}</summary>
        <div>
          ${s.description ? `<p class="muted">${esc(s.description)}</p>` : ""}
          ${s.parts.map(p => `
            <div class="q-part">
              <h5>${esc(p.title)}</h5>
              ${p.asked ? `<p class="q-cols">${esc(p.asked)}</p>` : ""}
              <ul>${p.items.map(it => `<li>${esc(it)}</li>`).join("")}</ul>
            </div>`).join("")}
        </div>
      </details>`).join("");
  }

  const registry = { timeline, gantt, gallery, villages, questionnaire };

  async function mountAll(root) {
    const els = Array.from(root.querySelectorAll("[data-component]"));
    await Promise.all(els.map(async el => {
      const fn = registry[el.dataset.component];
      if (!fn) return;
      try { await fn(el); }
      catch (err) { el.outerHTML = `<div class="error-box">${esc(err.message)}</div>`; }
    }));
  }

  window.Components = { mountAll };
})();
