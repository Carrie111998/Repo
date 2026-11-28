# CodeLift

Copy an AI-built app's source code into your own GitHub repository, straight from the browser.

- **No server.** It's a static page. Your tokens go only to `app.base44.com` and `api.github.com`, and uploaded ZIPs are read in your browser.
- **Official routes only.** It never asks for builder passwords or login cookies.

| Builder | How CodeLift gets the code |
| --- | --- |
| Base44 | Base44's [export app source code](https://docs.base44.com/api-reference/export-app-source-code) API with a read-only personal access token |
| Lovable | Upload the ZIP from **Code editor → Download codebase** (paid plans) |
| bolt.new | Upload the ZIP from **project title → Export → Download** (computer only) |
| Rocket.new | Upload the ZIP from **Code view → Download** (Pro plan or above) |
| Floot | Upload the ZIP from Floot's code export (web browser) |
| Framer | Upload the ZIP from the Framer-approved **Framer to Code** plugin (static HTML/CSS/JS of the published site) |
| Zite | Not supported: Zite's export is a JSON file, not runnable code. CodeLift shows how to use Zite's own **Source control** GitHub sync instead. |

Uploaded ZIPs have `node_modules` and build caches left out, and files over 50 MB are skipped.

- **One clean commit.** Every export lands as a single commit (blobs → tree → commit → ref through GitHub's Git Data API). If the code hasn't changed, nothing is committed.
- **ZIP backup.** Or just download the source as a ZIP.
- **Web app and CLI.** Same engine in the browser and in the terminal (`bun run cli`).

## The web app

Open it, and use the bottom bar (or top bar on a computer):

- **Dashboard**: your connections, stats and recent exports.
- **Export**: pick a builder, choose the app or upload its ZIP, pick a repo, push.
- **Repos**: your GitHub repositories (CodeLift ones are tagged) and your push history.
- **Guides**: step-by-step guides for each builder, tokens, security and the CLI.
- **Settings**: *General & theme* (theme, default branch, commit message, private repos, remember tokens, forget everything) and *GitHub & builders* (connect GitHub and Base44 with tokens; how the other builders work).

1. **GitHub token:** create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with **Contents: Read and write**. Add **Administration: Read and write** if CodeLift should create new repos for you.
2. **Base44 token** (Base44 only): in your workspace go to **Settings → Secrets → Personal access tokens → Create access token**. **Read-only** is enough.
3. Paste them in **Settings → GitHub & builders**, then go to **Export**.

By default the repo is made to match the export exactly, so files that aren't in the export are removed in the new commit. Tick **Keep files already in the repo…** to keep them instead.

Only source code is exported. Your app's data, secrets and users stay with the builder. Tokens are forgotten when you close the tab unless you turn on **Remember my tokens on this device**.

## Command line (`bun run cli`)

The CLI uses the same engine as the web app (`js/core.js`).

```sh
bun install
export GITHUB_TOKEN=github_pat_...
export BASE44_TOKEN=...            # Base44 only

bun run cli apps                                       # list your Base44 apps
bun run cli export --app <id> --out my-app.zip         # save a Base44 app as a ZIP
bun run cli push --app <id> --repo my-app              # export from Base44 and push
bun run cli push --zip project.zip --builder lovable --repo my-app
bun run cli builders                                   # how each builder exports
bun run cli help
```

Push options: `--repo <name|owner/name>`, `--branch <name>` (default `main`), `--public` (default private), `--keep`, `--message "<text>"`.

Node 18+ works too: `npm install`, then `node cli/codelift.js <command>`.

## Run the web app locally

Any static file server works (it uses ES modules, so opening the file directly won't):

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

- **GitHub Pages:** in the repo's **Settings → Pages**, set **Source** to **GitHub Actions**. Every push to `main` then deploys through `.github/workflows/pages.yml`.
- **Vercel:** import the repo with framework preset **Other** and no build command.

## Files

| File | What it does |
| --- | --- |
| `index.html` | App shell: top bar, bottom navigation |
| `css/style.css` | Styles, light and dark themes |
| `js/core.js` | Shared engine: Base44 export, ZIP reading, GitHub commit pipeline, builder info |
| `js/app.js` | Web app views: dashboard, export, repos, guides, settings |
| `js/guides.js` | Guide articles |
| `cli/codelift.js` | Command-line tool |
