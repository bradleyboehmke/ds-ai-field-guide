"""Build data/ames_sales_export.csv, a deliberately messy export of the Ames data.

Usage (from the repo root):
    python3 scripts/build_messy_export.py

The Reading and Writing Messier Files lesson reads this file. It holds the same
2,930 sales as data/ames_raw.csv, so every number can be checked against it, but
written the way a business system often exports a table:

- two title lines above the header row;
- semicolons, not commas, between values;
- missing values written as text: N/A for Lot Frontage, - for Garage Yr Blt and
  Mas Vnr Area (pandas reads N/A as missing by default, but not -);
- a sale month as text (2010-05), built from Yr Sold and Mo Sold;
- a column name with a non-ASCII character, Living Area (ft²), saved as UTF-8;
- columns a reader won't need (Order, MS SubClass, Overall Qual).

PID keeps its leading zero, as it does in ames_raw.csv. Standard library only,
so the output is the same on every run.
"""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "ames_raw.csv"
TARGET = ROOT / "data" / "ames_sales_export.csv"

TITLE_LINES = [
    "Ames Housing sales report",
    "Source: ames_raw.csv (Ames Housing data). Missing values are shown as - or N/A.",
]

# (name in the export, how to get the value from a row of ames_raw.csv)
COLUMNS = [
    ("Order", lambda r: r["Order"]),
    ("PID", lambda r: r["PID"]),
    ("Sale Month", lambda r: f'{r["Yr Sold"]}-{int(r["Mo Sold"]):02d}'),
    ("Neighborhood", lambda r: r["Neighborhood"]),
    ("MS SubClass", lambda r: r["MS SubClass"]),
    ("Sale Condition", lambda r: r["Sale Condition"]),
    ("SalePrice", lambda r: r["SalePrice"]),
    ("Living Area (ft²)", lambda r: r["Gr Liv Area"]),
    ("Year Built", lambda r: r["Year Built"]),
    ("Lot Frontage", lambda r: whole(r["Lot Frontage"], "N/A")),
    ("Garage Yr Blt", lambda r: whole(r["Garage Yr Blt"], "-")),
    ("Mas Vnr Area", lambda r: whole(r["Mas Vnr Area"], "-")),
    ("Overall Qual", lambda r: r["Overall Qual"]),
]


def whole(value, missing):
    """Write a number without a trailing .0, or the missing-value code if it's blank."""
    if value in ("", "NA"):
        return missing
    return str(int(float(value)))


def main():
    with SOURCE.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    with TARGET.open("w", newline="", encoding="utf-8") as f:
        for line in TITLE_LINES:
            f.write(line + "\n")
        writer = csv.writer(f, delimiter=";", lineterminator="\n")
        writer.writerow([name for name, _ in COLUMNS])
        for row in rows:
            writer.writerow([get(row) for _, get in COLUMNS])
    print(f"Wrote {len(rows)} rows to {TARGET.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
