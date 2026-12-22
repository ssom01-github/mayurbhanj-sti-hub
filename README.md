# Mayurbhanj STI Hub website

Project website for the DST-funded study in Mayurbhanj district, Odisha (IIT Kharagpur).
It has nine tabs: Introduction, Secondary Data, Field Observation, Workshops,
Follow-up Visits, Challenges & Opportunities, Tribal Knowledge System, Conclusion & Future Work, and Appendix.

The site is plain HTML, CSS and JavaScript, with **no build step and nothing to install**.
All the text is in Markdown files, so team members can update content without touching code.

---

## 1. View the site on your computer

Browsers block a page from loading its content files when you double-click `index.html`,
so the site has to be served by a small local web server.

- **Windows:** double-click `start.bat`. It opens http://localhost:8000 in your browser.
- **Any system with Python:** open a terminal in this folder and run
  `python -m http.server 8000`, then open http://localhost:8000

Keep the window open while you browse. After editing a file, refresh the browser page.

---

## Publish on GitHub Pages

The site is static, so GitHub Pages can host it for free with no build step.

1. Create a new repository on GitHub (for example `mayurbhanj-sti-hub`).
2. Upload the **contents** of this folder to the repository root, so that `index.html` sits
   at the top level. Either drag the files into "Add file → Upload files" on GitHub, or run:
   ```
   git init
   git add .
   git commit -m "Mayurbhanj STI Hub website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/mayurbhanj-sti-hub.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages**. Under "Build and deployment" choose
   **Deploy from a branch**, branch **main**, folder **/ (root)**, and click Save.
4. After a minute or two the site is live at
   `https://<your-username>.github.io/mayurbhanj-sti-hub/`.

To update the live site, edit the files and push again (or upload the changed files).
The empty `.nojekyll` file must stay in the repository; it tells GitHub to serve the files as they are.
File names are case-sensitive on GitHub, so keep image paths exactly as they are spelled in the content files.

---

## 2. Folder structure

```
mayurbhanj-sti-hub-website/
├── index.html            Page layout (header, tabs, footer). Rarely needs editing.
├── site.json             Title, funder, institute, team, last-updated date, list of tabs
├── content/              ONE MARKDOWN FILE PER TAB  ← most edits happen here
│   ├── 01-introduction.md
│   ├── 02-secondary-data.md
│   ├── 03-field-observation.md
│   ├── 04-workshops.md
│   ├── 06-follow-up-visits.md
│   ├── 07-challenges-opportunities.md
│   ├── 08-conclusion.md
│   └── 09-appendix.md
├── data/                 Structured data used by the components
│   ├── timeline.json     Milestones and Gantt chart activities
│   ├── gallery.json      Photo albums (field visits, workshops …)
│   ├── study-area.json   Blocks, Gram Panchayats and villages
│   └── questionnaire.json  Survey questionnaire (Appendix)
├── assets/
│   ├── charts/           Charts from the secondary data dashboards
│   ├── photos/<album>/   Field and workshop photos, one folder per album
│   ├── images/           Maps, logos, other images
│   └── docs/             Reports and PDFs offered for download
├── css/style.css         All styling (colours are variables at the top)
├── js/app.js             Tabs, page loading, menus, lightbox
├── js/components.js      Timeline, Gantt, gallery, villages and questionnaire components
└── js/vendor/marked.min.js  Markdown library (v12.0.2, MIT licence)
```

---

## 3. Common tasks

### Edit text on a tab
Open the tab's file in `content/` and edit it. It is Markdown:

```markdown
## Section heading        ← appears in the "On this page" menu
### Sub-heading
Normal paragraph with **bold** and a [link](https://example.org).
- bullet point
1. numbered point

| Column 1 | Column 2 |
|---|---|
| value | value |

![Caption shown under the image](assets/images/my-map.png)
```

Link to another tab with `[text](#/workshops)`, or to a section in a tab with
`[text](#/introduction/study-area)`. The part after the tab name is the heading
in lowercase with spaces replaced by hyphens.

### Yellow "To be updated" boxes
Places where information is still needed are marked like this:

```markdown
> [!TODO]
> What needs to be added.
```

When you have filled in the information, delete the box. Two other box styles exist:
`> [!NOTE]` (green, general note) and `> [!KEY]` (orange, key finding).
To find what is still pending, search the `content/` folder for `[!TODO]`.

### Add field or workshop photos
1. Resize photos to about 1600 px wide (under 500 KB each). Phone photos are often 4–8 MB
   and will make the site slow.
2. Copy them into the right album folder, e.g. `assets/photos/entry-meetings/`.
   Use simple file names without spaces: `neuti-meeting-01.jpg`.
3. Open `data/gallery.json` and add one entry per photo to that album's `photos` list:

```json
"entry-meetings": {
  "title": "Entry meetings",
  "description": "…",
  "photos": [
    { "src": "assets/photos/entry-meetings/neuti-meeting-01.jpg",
      "caption": "Entry meeting with villagers", "village": "Neuti, Bhalubasa GP", "date": "12 Dec 2026" },
    { "src": "assets/photos/entry-meetings/neuti-meeting-02.jpg",
      "caption": "Discussion with SHG members", "village": "Neuti", "date": "12 Dec 2026" }
  ]
}
```

Mind the commas: every entry except the last in a list ends with a comma. If a page shows
an error after editing a JSON file, a missing or extra comma is the usual cause. Paste the
file into https://jsonlint.com to find it.

Photos appear on the matching tab and in the Appendix gallery. Clicking a photo opens it
full-screen; use the arrow keys to move between photos.

**New album:** add a new entry in `gallery.json` (e.g. `"village-meetings-phase2"`), create
the folder `assets/photos/village-meetings-phase2/`, and place this line where it should appear:
`<div data-component="gallery" data-album="village-meetings-phase2"></div>`

### Update milestones and the timeline (Gantt chart)
Edit `data/timeline.json`:
- `milestones`: `title`, `date` (any text, e.g. "March 2026"), `status`, `description`.
- `activities`: `name`, `start` and `end` as `"YYYY-MM"` (e.g. `"2026-04"`), `status`.

`status` must be `completed`, `in-progress` or `planned`. The Gantt chart appears
automatically once activities have start and end months.

### Change the title, team names or last-updated date
Edit `site.json`.

### Add, rename, reorder or remove a tab
1. Create the Markdown file in `content/`.
2. Add a line to the `tabs` list in `site.json`:
   `{ "id": "publications", "label": "Publications", "file": "content/10-publications.md" }`
   The `id` becomes the web address (`#/publications`): use lowercase and hyphens only.

The order of the list is the order of the tabs.

### Add or change study villages
Edit `data/study-area.json`. The village tables on the Introduction and Appendix tabs update automatically.

### Change colours or fonts
All colours are variables at the top of `css/style.css` (`--brand` is the main green,
`--accent` the ochre). Dark-mode colours are defined just below them.

### Print or save a tab as PDF
Open the tab and press Ctrl+P. Navigation is hidden automatically in print.

---

## 4. Put the site online (free)

The site is static, so any static host works. Two easy options:

**GitHub Pages**
1. Create a GitHub repository and upload this folder's contents (or push with git).
2. Repository → Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`.
3. The site appears at `https://<username>.github.io/<repository>/` within a minute or two.
   Every later push updates it.

**Netlify Drop**
Go to https://app.netlify.com/drop and drag this whole folder onto the page.
To update, drag the folder again (or connect the GitHub repository for automatic updates).

Before publishing, make sure photos of people are used with their consent, and that no
personal data (names with phone numbers, Aadhaar numbers, household-level survey answers)
appears on the site.

---

## 5. Using git to track changes (recommended)

```bash
git init
git add .
git commit -m "Initial project website"
```

After each round of edits: `git add .` then `git commit -m "Add entry meeting photos"`.
This keeps a history so any change can be undone.
