# yearbook-2026
Nova yearbook stranica

Frontend-only static site — no backend needed. All photos and member data live as
static files under `client/public/static/` and are served directly by Vite (dev)
or any static host (production).

## Development
```
cd client
npm install
npm run dev
```

## Production build
```
cd client
npm install
npm run build
```
Outputs a static site in `client/dist/` that can be deployed to any static host
(Netlify, Vercel, GitHub Pages, S3, etc.). A `_redirects` (Netlify) and
`vercel.json` are included so client-side routes like `/2022/bike` don't 404 on
refresh; other hosts need an equivalent "fallback to index.html" rule.

## Adding new years/sections
Add photos under `client/public/static/photos/<year>/<section>/` and the
matching data under `client/public/static/json/<year>/<section>.json`, then
regenerate the manifest (also runs automatically before `dev`/`build`):
```
cd client
npm run generate-manifest
```

### 2025 (flip cards)
2025 cards have a photo on the front and a PDF on the back. The raw files
(`<Sekcija>_<Ime>_<Prezime>.jpg`, `..._druga_strana.pdf`, `<Sekcija>_Sekcijska.jpg`)
go in `client/raw/2025/`, and the Jirbuk spreadsheet in `client/raw/yearbook-2025.xlsx`
(both gitignored, not served; the sheet holds people's emails). The "FINALNO" sheet
sets the order (column A marks each section), the name shown (column G) and the
quote under the photo (column H). To regenerate the site data
(Windows, needs Python with Pillow):
```
cd client
powershell -File scripts/2025/render-pdfs.ps1 -InDir raw/2025 -OutDir raw/2025-backs
python scripts/2025/import_2025.py raw/2025 raw/2025-backs raw/yearbook-2025.xlsx
npm run generate-manifest
```

## Legacy backend
The `server/` (Express) and `StariApp/` (Flask) folders are the old backends
and are no longer required — the site works entirely from `client/`.
