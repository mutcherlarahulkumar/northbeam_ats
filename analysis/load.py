"""
Shared loaders for data/raw, as pandas DataFrames.
"""
import json, re, zipfile, xml.etree.ElementTree as ET
from pathlib import Path

import pandas as pd

RAW = Path(__file__).resolve().parent.parent / "data" / "raw"


def read_offers():
    """Read the offers.xlsx file and return a DataFrame."""
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(RAW / "offers.xlsx") as z:
        root = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
    rows = [{re.match(r"[A-Z]+", c.get("r")).group(): "".join(c.itertext()) for c in r.iterfind("m:c", ns)}
            for r in root.iterfind(".//m:sheetData/m:row", ns)]
    df = pd.DataFrame(rows[1:]).rename(columns=rows[0])
    return df.astype({"annual_salary": "int64"})


def norm_phone(s):
    """Digits only, then drop a leading 91 (12 digits) or 0 (11 digits)."""
    return s.str.replace(r"\D", "", regex=True).str.replace(r"^(?:91|0)(?=\d{10}$)", "", regex=True)


candidates = pd.read_csv(RAW / "candidates.csv", dtype=str)
applications = pd.read_csv(RAW / "applications.csv", dtype=str, parse_dates=["applied_at"])
stage_events = (pd.read_csv(RAW / "stage_events.csv", dtype=str, keep_default_na=False, parse_dates=["changed_at"])
                .astype({"event_seq": "int64"})
                .sort_values(["application_id", "event_seq"], ignore_index=True))
requisitions = pd.DataFrame(json.loads((RAW / "requisitions.json").read_text(encoding="utf-8")))
interviews = pd.DataFrame(json.loads((RAW / "interviews.json").read_text(encoding="utf-8")))
offers = read_offers()

applications["valid"] = applications.req_id.isin(requisitions.req_id)
valid_ids = applications.loc[applications.valid, "application_id"]


def stage_at(cutoff):
    """Per application: to_stage of its last event before `cutoff`."""
    before = stage_events[stage_events.changed_at < cutoff]
    return before.groupby("application_id").to_stage.last()
