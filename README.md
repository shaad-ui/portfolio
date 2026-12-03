# MD Shaad Saifi · Portfolio

**[Open the live portfolio](https://shaad-saifi-portfolio.vercel.app/)**

My portfolio covers AI engineering, workflow automation, and analytics. It’s a static site built with HTML, CSS, and JavaScript, with interactive WebGL particles. The site source, assets, and résumé are in `dist/`.

## Run locally

From the repository root, serve the site with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000).

Run the production checks with Node.js.

```sh
node scripts/check-production.cjs
```

## Deployment

Vercel serves `dist/` and deploys pushes to `main` to the live URL above.
