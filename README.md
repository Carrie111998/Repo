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

## How to use

1. **Base44 token** (Base44 only): in your workspace go to **Settings → Secrets → Personal access tokens → Create access token**. **Read-only** is enough.
2. **GitHub token:** create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with **Contents: Read and write**. Add **Administration: Read and write** if CodeLift should create new repos for you.
3. Open the app and pick your builder. For Base44, click **Load my apps** and pick an app; for the others, follow the steps shown and upload your ZIP. Enter a repo name, then click **Push to GitHub**.

By default the repo is made to match the export exactly, so files that aren't in the export are removed in the new commit. Tick **Keep files already in the repo…** to keep them instead.

Only source code is exported. Your app's data, secrets and users stay with the builder.

## Run locally

Any static file server works:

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
| `index.html` | The page |
| `style.css` | Styles, including light and dark themes |
| `app.js` | Base44 export, ZIP reading (JSZip) and the GitHub commit pipeline |
