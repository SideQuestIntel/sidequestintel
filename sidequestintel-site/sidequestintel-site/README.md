# SideQuest Intel — sidequestintel.com

Starter static website for **SideQuest Intel**: the home base for SideQuestsInNYC
(NYC gaming and nerd events) and the Switch 2 guides.

## What's on the site

- `/` — Homepage. NYC Gaming Events is a placeholder for now (event listings
  coming soon, linking to @sidequestsinnyc on Instagram and Threads).
  Switch 2 Guides cards link to the three guides below.
- `/switch-2/gameshare/` — GameShare guide: **96 games**, searchable by name,
  publisher type (Nintendo / 3rd-party / Indie), Local Yes/No, Online via
  GameChat Yes/No. “What You Can Share” limits are shown for every game.
- `/switch-2/upgrade-path/` — Switch 1 to Switch 2 upgrade path: **274 games**,
  searchable by title/developer/publisher, filterable by Upgradeable?
  (Upgrade Pack / Discount / No Upgrade Path / Free Game) and by Cost.
  Shows Improvements and Notes, with links to Wikipedia and the Nintendo
  US store where the workbook has them.
- `/switch-2/physical-releases/` — Switch 2 physical releases (USA):
  **208 games**, searchable by game/publisher, filterable by Format
  (Full cartridge / Game-Key Card / Code in a box / To verify).
  Dates are USA physical release dates; Source links to the verification page.

## How it works

Static only — no build step, no npm, no server code. Each guide page loads
its data from a JSON file and renders the table in the browser with
client-side search/filter (`app.js`). Shared styling in `styles.css`.

- `data/gameshare.json` (96 rows)
- `data/upgrade-path.json` (274 rows)
- `data/physical.json` (208 rows)

## Regenerating the data

The JSON is generated from the workbook
`Switch_1_to_Switch_2_Upgrade_Path_CORRECTED.xlsx` (not included in this repo):

```sh
python3 build-data.py
```

That script checks the row counts (96 / 274 / 208) and fails loudly if they
don't match, so rows can't be silently dropped. Re-run it whenever the
workbook changes, then commit the updated `data/*.json` files.

## Uploading to GitHub

The repo is **SideQuestIntel/sidequestintel** (already created, Public).

1. On GitHub, open the repo and click **uploading an existing file**.
2. Drag in everything in this folder (`index.html`, `styles.css`, `app.js`,
   `sitemap.xml`, `README.md`, the `data/` folder, and the `switch-2/`
   folders) — keep the folder structure as-is.
3. Click **Commit changes**.

To update later: upload the changed files the same way (or edit them
directly on GitHub). Cloudflare Pages redeploys automatically on every push.

## Connecting Cloudflare Pages

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Connect to Git**.
2. Pick GitHub, authorize if asked, and pick the `sidequestintel` repo.
3. Build settings:
   - **Framework preset:** None
   - **Build command:** (leave blank)
   - **Build output directory:** `/`
   - **Root directory:** `/`
4. **Save and Deploy.** You get a free `*.pages.dev` URL.
5. In that Pages project → **Custom domains** → **Set up a custom domain** →
   type `sidequestintel.com` → Activate. SSL and DNS are handled by
   Cloudflare automatically.

## Notes

- Affiliate disclosure is on the homepage footer and every guide page:
  “As an Amazon Associate I earn from qualifying purchases.” Affiliate links
  themselves are not yet added.
- NYC Events is a placeholder until event listings are added — nothing is
  invented. No AI-generated images are used anywhere on the site.
