# SideQuest Intel — sidequestintel.com

Static website for **SideQuest Intel**: NYC gaming and nerd events
(SideQuestsInNYC) plus Switch 2 guides.

## What's on the site

- `/` — Homepage, with the next upcoming NYC events.
- `/events/` — NYC-area gaming/nerd events calendar and list, with
  borough/category/free/spotlight filters and search. Prices, hours and
  ticket links are shown only where the organizer confirmed them.
- `/covers/` — Printable covers for first-party Nintendo games with a USA
  physical release (28 covers), each with a US Retail Box version and a
  remade Modified Switch 2 Box version.
- `/switch-2/upgrade-path/` — Switch 1 to Switch 2 upgrade paths:
  **321 games**, searchable and sortable, filterable by upgrade type and
  cost, with Nintendo US store links where available.
- `/switch-2/physical-releases/` — Switch 2 physical releases (USA):
  **246 games** (full cartridge / Game-Key Card / code in a box),
  searchable, sortable and filterable by format.
- `/switch-2/gameshare/` — GameShare support: **96 games**, with local and
  online support and what you can share for every game.
- `/switch-2/game-key-cards/` — Game-Key Card explainer and FAQ.
- `/switch-2/new-releases/` — Site Updates — recent Switch 2 releases and guide changes.
- `/about/`, `/privacy/`, `/contact/`

## How it works

Static only — no build step, no npm, no server code. Guide and events
pages load their data from JSON files in `data/` and render in the
browser with client-side search/filter/sort (`app.js`). Shared styling
is in `styles.css`.

The three guide tables are also prerendered into the HTML so crawlers
and no-JS visitors see the full lists. After any `data/*.json` change,
run `python3 build-prerender.py` to refresh the prerendered rows and
sync every current count (totals, category/format splits) in the HTML
and this README from the JSON. Dated changelog counts are left alone.

## Uploading to GitHub

The repo is **SideQuestIntel/sidequestintel** (public). The site lives in
the repo's single `sidequestintel-site` folder; `wrangler.toml` at the
repo root points Cloudflare at `./sidequestintel-site`.

To update: open the repo's `sidequestintel-site` folder, choose
**Add file → Upload files**, drag in the **contents** of this folder
(not the folder itself), and commit. Cloudflare redeploys automatically.

## Notes

- Affiliate disclosure: “As an Amazon Associate I earn from qualifying
  purchases.” Amazon links appear only where the game is sold by Amazon
  or the publisher.
- Modified cover art is labeled as remade art on the Covers page.
