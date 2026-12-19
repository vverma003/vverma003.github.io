# vverma.github.io

Static personal portfolio hosted on GitHub Pages. This project uses plain HTML,
CSS, JavaScript modules, and JSON; it does not use a framework or build system.

## Architecture

The browser loads `index.html`, which provides the shared page shell (sidebar,
top navigation, modals, footer, and content area). `js/main.js` is the JavaScript
entry point. It initializes shared UI behavior and loads the selected tab.

Tabs are HTML fragments stored in `tabs/` and fetched by `js/router.js`, then
inserted into `#content-area`. Hash URLs such as `#projects` provide tab routing
and browser history support. Feature modules under `js/modules/` handle filtering,
project/publication loading, metrics, research themes, blog/news interactions,
and shared UI behavior.

```text
index.html
  |-- css/style.css
  `-- js/main.js
        |-- js/router.js
        |     `-- fetch tabs/<tab>.html
        `-- js/modules/*
              |-- tabs/projects/*.html
              |-- tabs/publications/*.html
              |-- assets/projects/*/index.json
              `-- metrics.json

GitHub Actions: .github/workflows/scholar.yml
  -> update_metrics.py
  -> metrics.json
  -> commit updated metrics
```

There is no application server or database. External services used directly in
the site include Google Fonts, Font Awesome, GoatCounter, and Formspree.

## Where to modify what

| Need | Location |
| --- | --- |
| Page shell, sidebar, profile, navigation, modals | `index.html` |
| Tab routing and hash navigation | `js/router.js` |
| JavaScript startup and global function wiring | `js/main.js` |
| Shared mobile menu/modal behavior | `js/modules/ui.js` |
| Publication/project filtering and galleries | `js/modules/publications.js` |
| Research theme behavior | `js/modules/research.js` |
| Google Scholar metrics display | `js/modules/metrics.js` |
| Blog/news behavior | `js/modules/blog.js` |
| Global stylesheet imports | `css/style.css` |
| Variables, colors, layout, components, responsive CSS | `css/modules/` |
| About, Research, Projects, Publications, Talks, News, Blog content | `tabs/*.html` |
| Publication entries grouped by type | `tabs/publications/*.html` |
| Project entries grouped by category | `tabs/projects/*.html` |
| Project images and captions | `assets/projects/<project-folder>/index.json` |
| Images, PDFs, favicon, and profile assets | `assets/` |
| Cached/generated Scholar metrics | `metrics.json` |
| Scholar metrics fetch script | `update_metrics.py` |
| Weekly metrics automation | `.github/workflows/scholar.yml` |

## Project structure

```text
.
├── index.html                 # Shared page shell and navigation
├── README.md
├── CNAME                      # Custom domain for GitHub Pages
├── metrics.json               # Cached Google Scholar metrics
├── update_metrics.py          # Generates metrics.json
├── css/
│   ├── style.css              # Imports modular stylesheets
│   └── modules/               # Variables and feature/layout styles
├── js/
│   ├── main.js                # JavaScript entry point
│   ├── router.js              # Fetches and displays tab fragments
│   └── modules/               # Feature modules
├── tabs/
│   ├── *.html                 # Top-level tab fragments
│   ├── projects/*.html        # Project modules
│   └── publications/*.html    # Publication modules
├── assets/
│   ├── CV_V.Verma.pdf
│   ├── profile.JPG
│   └── projects/*/
│       ├── index.json         # Gallery manifest
│       └── image files
└── .github/workflows/
    └── scholar.yml            # Scheduled metrics update
```

## Common modifications

### Change profile or navigation shell

Edit `index.html`. Update the profile/sidebar content, social links, or
`<ul class="nav-tabs">` for the main navigation.

### Add or edit a top-level tab

1. Create or update `tabs/<tab-name>.html`.
2. Add a navigation button in `index.html` that calls
   `loadTab('<tab-name>', event)`.
3. Add `<tab-name>` to the valid tabs list in `js/router.js`.

### Add or edit a project

Projects are maintained in `tabs/projects/academic.html` or
`tabs/projects/industry.html`. Project cards are filtered/sorted by JavaScript
and should remain compatible with the existing card structure and `data-*`
attributes used by `js/modules/publications.js`.

For project visuals:

1. Create `assets/projects/<project-folder>/`.
2. Add image files.
3. Create `assets/projects/<project-folder>/index.json` listing them.

Example:

```json
[
  {
    "src": "chart.png",
    "alt": "Chart description",
    "caption": "Chart caption"
  }
]
```

Then reference the folder from the project card using the convention expected
by `js/modules/publications.js`.

### Add or edit publications

Update the appropriate file in `tabs/publications/`, then verify the publication
filter/count behavior through `js/modules/publications.js`.

- SCI/SCIE/ESCI journals: `journals-sci.html`
- Scopus journals: `journals-scopus.html`
- Working papers: `journals-working.html`
- International conferences: `conferences-international.html`
- National conferences: `conference-national.html`
- Codes: `codes.html`
- Dissertation: `dissertation.html`

### Change styles

Edit the relevant stylesheet in `css/modules/`. Shared values and theme settings
normally belong in `css/modules/variables.css`. `css/style.css` controls which
modules are loaded.

### Update Google Scholar metrics

`update_metrics.py` fetches configured metrics and writes `metrics.json`.
`.github/workflows/scholar.yml` runs this periodically and commits changes.
For a manual run, configure/install the Python dependencies used by the workflow
and execute `python update_metrics.py` from the repository root.

Google Scholar may block automated requests or return a CAPTCHA. For a more
reliable scheduled update, create a SerpAPI account, add `SCHOLAR_SERPAPI_KEY`
as a repository Actions secret, and run the workflow again. The updater uses
SerpAPI automatically when that secret is present and otherwise uses `scholarly`.
An update is only written after the citations, h-index, and i10-index values
have all been read successfully.

## Local development

The site should be served through HTTP rather than opened as a local file,
because JavaScript modules and `fetch()` requests are used.

```powershell
cd C:\Users\VERMAVK\Desktop\vverma003.github.io
python -m http.server 8000
```

Then open `http://localhost:8000`.

When changing a tab or module, check:

- Browser console and network requests for failed `fetch()` calls.
- Hash navigation and browser Back/Forward behavior.
- Project/publication filters and counts.
- Mobile navigation and modal behavior.
- Project gallery manifests and relative image paths.

## Deployment

The repository is intended for GitHub Pages. Push changes to the configured
Pages branch. `CNAME` contains the custom-domain configuration, if applicable.
GitHub Pages serves the repository directly; no npm install or compilation step
is required.
