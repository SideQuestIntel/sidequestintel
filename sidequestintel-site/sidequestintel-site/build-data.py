#!/usr/bin/env python3
"""Regenerate the SideQuest Intel site data from the Switch 2 workbook.

Source (never modified by this script):
    ~/workspace/your_files/Switch_1_to_Switch_2_Upgrade_Path_CORRECTED.xlsx

Outputs (in data/ next to this script):
    data/gameshare.json      (96 games)
    data/upgrade-path.json   (274 games)
    data/physical.json       (208 games)
    data/amazon-links.json   (verified official Amazon links, by game title)

Amazon links: physical.json carries an "amazon_url" field per game.
That field is NOT generated from the workbook — it is merged in from
data/amazon-links.json (created by hand-verified Amazon research,
tag sidequestinte-20, only official Amazon.com / publisher-sold
listings for the exact Switch 2 physical edition). Re-running this
script preserves those links: if amazon-links.json exists it is
loaded and merged by exact game title; games with no entry get
amazon_url = None. Do NOT delete amazon-links.json, or the links
will be lost on the next regeneration.

Usage:
    python3 build-data.py

Notes:
- The workbook is loaded with rich_text=True so the Improvements column
  (which uses openpyxl rich text with italic labels) is read correctly.
  Rich text is flattened to plain text; the label wording and line breaks
  are preserved exactly, but italic formatting does not survive into JSON.
- Dates are exported as ISO (for sorting) plus a display string
  like "June 5, 2025".
- Hyperlinks are preserved where the workbook has them (Upgrade Path:
  Title/Developer/Publisher -> Wikipedia/official site, version columns
  -> Nintendo US store; Physical Releases: Source -> verification page).
  Cells without a hyperlink get an empty URL string; no URLs are invented.
"""

import json
import os
from datetime import datetime

import openpyxl
from openpyxl.cell.rich_text import CellRichText

HERE = os.path.dirname(os.path.abspath(__file__))
WORKBOOK = os.path.expanduser(
    "~/workspace/your_files/Switch_1_to_Switch_2_Upgrade_Path_CORRECTED.xlsx"
)


def plain(value):
    """Flatten a cell value to plain text (handles rich text)."""
    if value is None:
        return ""
    if isinstance(value, CellRichText):
        return "".join(str(block) for block in value)
    return str(value)


def text(value):
    return plain(value).strip()


def link(cell):
    if cell.hyperlink and cell.hyperlink.target:
        return cell.hyperlink.target
    return ""


def date_parts(value):
    """Return (iso, display) for a date cell."""
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d"), value.strftime("%B %-d, %Y")
    s = text(value)
    return s, s


def cost_display(value):
    if value is None or value == "":
        return ""
    if isinstance(value, (int, float)):
        return f"${value:.2f}"
    return text(value)


def main():
    wb = openpyxl.load_workbook(WORKBOOK, rich_text=True, data_only=True)

    # --- GameShare (96) -------------------------------------------------
    ws = wb["GameShare"]
    gameshare = []
    for row in ws.iter_rows(min_row=2, max_row=ws.max_row):
        game = text(row[0].value)
        if not game:
            continue
        gameshare.append(
            {
                "game": game,
                "publisher_type": text(row[1].value),
                "local": text(row[2].value),
                "online": text(row[3].value),
                "share": text(row[4].value),
                "notes": text(row[5].value),
            }
        )

    # --- Upgrade Path (274) ---------------------------------------------
    ws = wb["Upgrade Path"]
    upgrade = []
    for row in ws.iter_rows(min_row=2, max_row=ws.max_row):
        title = text(row[0].value)
        if not title:
            continue
        iso, display = date_parts(row[3].value)
        raw_cost = row[5].value
        cost_value = raw_cost if isinstance(raw_cost, (int, float)) else None
        improvements = plain(row[7].value).strip()
        upgrade.append(
            {
                "title": title,
                "title_url": link(row[0]),
                "developer": text(row[1].value),
                "developer_url": link(row[1]),
                "publisher": text(row[2].value),
                "publisher_url": link(row[2]),
                "release_date": display,
                "release_iso": iso,
                "upgradeable": text(row[4].value),
                "cost": cost_display(raw_cost),
                "cost_value": cost_value,
                "notes": text(row[6].value),  # column G
                "improvements": improvements,
                "improvements_list": [s for s in improvements.split("\n") if s.strip()],
                "switch1_version": text(row[8].value),
                "switch1_url": link(row[8]),
                "switch2_version": text(row[9].value),
                "switch2_url": link(row[9]),
            }
        )

    # --- Physical Releases (208) ----------------------------------------
    ws = wb["Physical Releases"]
    physical = []
    for row in ws.iter_rows(min_row=2, max_row=ws.max_row):
        game = text(row[0].value)
        if not game:
            continue
        iso, display = date_parts(row[2].value)
        physical.append(
            {
                "game": game,
                "publisher": text(row[1].value),
                "release_date": display,
                "release_iso": iso,
                "format": text(row[3].value),
                "notes": text(row[4].value),
                "source": text(row[5].value),
                "source_url": link(row[5]),
            }
        )

    # --- Amazon links (merge, do not wipe) --------------------------------
    # amazon-links.json is the durable source of truth for amazon_url.
    # It is keyed by exact game title; merge it into the physical rows
    # so a regeneration never silently deletes the verified links.
    amazon_path = os.path.join(HERE, "data", "amazon-links.json")
    amazon_links = {}
    if os.path.exists(amazon_path):
        with open(amazon_path, encoding="utf-8") as f:
            amazon_links = json.load(f)
        print(f"amazon-links.json: {len(amazon_links)} verified links to merge")
    for row in physical:
        entry = amazon_links.get(row["game"])
        row["amazon_url"] = entry["amazon_url"] if entry else None

    out = os.path.join(HERE, "data")
    os.makedirs(out, exist_ok=True)
    for name, rows in [
        ("gameshare.json", gameshare),
        ("upgrade-path.json", upgrade),
        ("physical.json", physical),
    ]:
        path = os.path.join(out, name)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(rows, f, ensure_ascii=False, indent=1)
        print(f"{name}: {len(rows)} rows -> {path}")

    assert len(gameshare) == 96, f"GameShare count {len(gameshare)} != 96"
    assert len(upgrade) == 274, f"Upgrade Path count {len(upgrade)} != 274"
    assert len(physical) == 208, f"Physical count {len(physical)} != 208"
    print("All counts verified: 96 / 274 / 208")


if __name__ == "__main__":
    main()
