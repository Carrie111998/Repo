# CodeLift

Copy a Base44 app's source code into your own GitHub repository, straight from the browser.

- **No server.** It's a static page. Your tokens go only to `app.base44.com` and `api.github.com`.
- **Official API.** It uses Base44's [export app source code](https://docs.base44.com/api-reference/export-app-source-code) endpoint with a personal access token.
- **One clean commit.** Every export lands as a single commit (blobs → tree → commit → ref through GitHub's Git Data API). If the code hasn't changed, nothing is committed.
- **ZIP backup.** Or just download the source as a ZIP.

## How to use

1. **Base44 token:** in your workspace go to **Settings → Secrets → Personal access tokens → Create access token**. **Read-only** is enough.
2. **GitHub token:** create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with **Contents: Read and write**. Add **Administration: Read and write** if CodeLift should create new repos for you.
3. Open the app, click **Load my apps**, pick an app, enter a repo name, then click **Push to GitHub**.

By default the repo is made to match the export exactly, so files that aren't in the export are removed in the new commit. Tick **Keep files already in the repo…** to keep them instead.

Only source code is exported. Your app's data, secrets and users stay in Base44.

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
