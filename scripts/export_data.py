"""Turn the research spreadsheet into the JSON the site is built from.

Run with `npm run data`. It stops with an error, instead of guessing, when the
sheet holds something it does not recognise: a new merit formula, a university
missing from the checklist, or a link that is not http(s).
"""
import datetime, json, re, sys
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
BOOK = ROOT / "data-source" / "lahore-islamabad-universities.xlsx"
OUT = ROOT / "src" / "data"

# Formula text -> weights. `inter` may mean first-year marks; `first_year` says so.
# None means the weights are not published clearly enough to calculate with.
NAT = dict(matric=.10, inter=.40, test=.50, testName="NTS NAT")
FORMULAS = {
    "NTS NAT 50%, Inter 40%, Matric 10%": NAT,
    "Inter 50%, NU test 33%, Matric 17%": dict(matric=.17, inter=.50, test=.33, testName="NU test"),
    "NU test 50%, Inter 40%, Matric 10%": dict(matric=.10, inter=.40, test=.50, testName="NU test"),
    "Inter 50%, test 33%, Matric 17%": dict(matric=.17, inter=.50, test=.33, testName="entry test"),
    "First year 50%, ECAT 33%, Matric 17%": dict(matric=.17, inter=.50, test=.33, testName="ECAT", firstYear=True),
    "Matric 10%, Inter 50%, test 40%": dict(matric=.10, inter=.50, test=.40, testName="entry test"),
    "Inter 50%, entry test 40%, Matric 10%": dict(matric=.10, inter=.50, test=.40, testName="entry test"),
    "Inter 50%, CUST test 40%, Matric 10%": dict(matric=.10, inter=.50, test=.40, testName="CUST test"),
    "IIUI test 60%, Inter 25%, Matric 15%": dict(matric=.15, inter=.25, test=.60, testName="IIUI test"),
    "NET 75%, Inter 15%, Matric 10%": dict(matric=.10, inter=.15, test=.75, testName="NET"),
    "ITU test 50%, Inter 35%, Matric 15%": dict(matric=.15, inter=.35, test=.50, testName="ITU test"),
    "Test 50%, Inter 35%, Matric 15%": dict(matric=.15, inter=.35, test=.50, testName="entry test"),
    "UCP test 45%, Inter 45%, Matric 10%": dict(matric=.10, inter=.45, test=.45, testName="UCP test"),
    "MDCAT 50%, FSc 40%, Matric 10%": dict(matric=.10, inter=.40, test=.50, testName="MDCAT"),
    "NUMS MDCAT 50%, FSc 40%, Matric 10%": dict(matric=.10, inter=.40, test=.50, testName="NUMS MDCAT"),
    "Test 50%, Inter first year 40%, Matric 10%": dict(matric=.10, inter=.40, test=.50, testName="entry test", firstYear=True),
    # (Inter + Matric/4) is scaled to 75%. With equal totals that is 60 / 15 / 25.
    "Inter plus a quarter of Matric marks 75%, PU test 25%": dict(matric=.15, inter=.60, test=.25, testName="PU test", approximate=True),
    "FA/FSc first year 70%, Matric 30%": dict(matric=.30, inter=.70, test=0, testName=None, firstYear=True),
    "First year 75%, Matric 25%": dict(matric=.25, inter=.75, test=0, testName=None, firstYear=True),
    "FSc 70%, Matric 30%": dict(matric=.30, inter=.70, test=0, testName=None),
    "Inter 80%, Matric 20%": dict(matric=.20, inter=.80, test=0, testName=None),
    "Inter 60%, Matric 40%": dict(matric=.40, inter=.60, test=0, testName=None),
    "Inter and Matric marks 70%, test 30%": None,
    "ITU test 50%, academic marks 50%": None,
    "ITU test 40% or 50% (the page gives both)": None,
    "PIEAS test 60%, academic marks 40%": None,
    "Academic marks 60%, test and interview 40%": None,
    "Interview 50%, FSc 40%, Matric 10%": None,
    "No formula published. Marks, test, application and interview are judged together.": None,
    "Not confirmed. See the Admission Regulations Book.": None,
    "Not confirmed": None, "Weights not published": None, "Weightage not published": None,
    "Check the prospectus": None, "Not found": None,
}

# Career -> programme-title pattern. Same patterns as the survey's scoring sheet.
sys_careers = json.loads((ROOT / "src/data/career-patterns.json").read_text())

# Programme-sheet name -> name in the HEC checklist (city decides between campuses).
ALIAS = {
    ("Punjab University", "Lahore"): "University of the Punjab",
    ("Punjab University (FCIT)", "Lahore"): "University of the Punjab",
    ("Punjab University (IBA)", "Lahore"): "University of the Punjab",
    ("Punjab University (Art and Design)", "Lahore"): "University of the Punjab",
    ("King Edward Medical University", "Lahore"): "King Edward Medical University",
    ("UET Lahore", "Lahore"): "University of Engineering and Technology (UET)",
    ("Forman Christian College (FCCU)", "Lahore"): "Forman Christian College University",
    ("NCA", "Lahore"): "National College of Arts",
    ("UVAS", "Lahore"): "University of Veterinary and Animal Sciences",
    ("Kinnaird College (women)", "Lahore"): "Kinnaird College for Women University",
    ("GCU Lahore", "Lahore"): "Government College University (GCU)",
    ("Fatima Jinnah Medical University (women)", "Lahore"): "Fatima Jinnah Medical University",
    ("LUMS", "Lahore"): "Lahore University of Management Sciences (LUMS)",
    ("Institute of Management Sciences (Pak-AIMS)", "Lahore"): "Institute of Management Sciences (Pak-AIMS)",
    ("UMT", "Lahore"): "University of Management and Technology (UMT)",
    ("NCBA&E", "Lahore"): "National College of Business Administration and Economics",
    ("UCP", "Lahore"): "University of Central Punjab (UCP)",
    ("University of Lahore", "Lahore"): "University of Lahore (UOL)",
    ("Beaconhouse National University (BNU)", "Lahore"): "Beaconhouse National University",
    ("ITU", "Lahore"): "Information Technology University (ITU)",
    ("University of Home Economics (women)", "Lahore"): "University of Home Economics",
    ("COMSATS", "Lahore"): "COMSATS, Lahore campus",
    ("NUML", "Lahore"): "NUML, Lahore campus",
    ("Bahria University", "Lahore"): "Bahria University, Lahore campus",
    ("FAST", "Lahore"): "FAST, Lahore campus",
    ("Riphah International University", "Lahore"): "Riphah International University, Lahore campus",
    ("CUST", "Islamabad"): "Capital University of Science and Technology (CUST)",
    ("IIUI", "Islamabad"): "International Islamic University (IIUI)",
    ("Virtual University (online)", "Islamabad"): "Virtual University",
    ("Federal Medical College (SZABMU)", "Islamabad"): "Shaheed Zulfiqar Ali Bhutto Medical University",
    ("NUTECH", "Islamabad"): "National University of Technology (NUTECH)",
    ("SZABIST", "Islamabad"): "SZABIST, Islamabad campus",
    ("Sarhad University", "Islamabad"): "Sarhad University, Rawat campus",
    ("Isra University", "Islamabad"): "Isra University, Islamabad campus",
    ("Iqra University", "Islamabad"): "Iqra University, Islamabad campuses",
    ("Abasyn University", "Islamabad"): "Abasyn University, Islamabad campus",
    ("Hamdard University", "Islamabad"): "Hamdard University, Islamabad campus",
    ("Preston University", "Islamabad"): "Preston University, Islamabad campus",
    ("Al-Hamd Islamic University", "Islamabad"): "Al-Hamd Islamic University, Islamabad campus",
}
# Teaching hospitals that admit through UHS. They are not separate HEC entries.
AFFILIATES = {"Allama Iqbal Medical College", "Services Institute of Medical Sciences"}
WOMEN = {"Kinnaird College for Women University", "Lahore College for Women University",
         "Fatima Jinnah Medical University", "University of Home Economics"}
DATES = {  # Universities tab -> checklist names it speaks for
    "LUMS": ["Lahore University of Management Sciences (LUMS)"],
    "UET Lahore": ["University of Engineering and Technology (UET)"],
    "Punjab University": ["University of the Punjab"],
    "FAST": ["FAST", "FAST, Lahore campus"],
    "King Edward and other government MBBS": ["King Edward Medical University", "Fatima Jinnah Medical University", *AFFILIATES],
    "NCA": ["National College of Arts"], "ITU": ["Information Technology University (ITU)"],
    "IIUI": ["International Islamic University (IIUI)"], "University of Lahore": ["University of Lahore (UOL)"],
    "NUTECH": ["National University of Technology (NUTECH)"], "Sir Syed CASE": ["Sir Syed CASE Institute of Technology"],
    "Abasyn University": ["Abasyn University, Islamabad campus"],
}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def url(v):
    if v in (None, ""):
        return None
    if not re.match(r"^https?://[^\s\"'<>]+$", v):
        sys.exit(f"Refusing link that is not plain http(s): {v!r}")
    return v


def text(v):
    """Notes were written by the researcher; make them read as the site's."""
    if v is None:
        return None
    v = str(v).replace(" would not open for me", " would not open").replace("pages I checked", "pages checked")
    v = v.replace("but I could not read that section", "but that section was not readable")
    return re.sub(r"\s+", " ", v).strip() or None


def number(v):
    return None if v is None else (int(v) if float(v).is_integer() else float(v))


def day(v):
    return v.date().isoformat() if isinstance(v, datetime.datetime) else None


def rows(book, name):
    it = book[name].iter_rows(values_only=True)
    head = next(it)
    return [dict(zip(head, r)) for r in it if r[0]]


def main():
    book = load_workbook(BOOK, data_only=True)
    unis = {}
    for r in rows(book, "HEC checklist"):
        name = r["University"]
        st = r["Status"]
        unis[name] = dict(slug=slug(name), name=name, city=r["City"], kind=r["Main or campus"].lower(),
                          women=name in WOMEN,
                          status="closed" if st == "Admissions stopped" else
                                 "none" if st in ("No data found yet", "No degree after 12th found") else "listed",
                          statusNote=st if not st.startswith("In the sheet") else None, dates=None)
    for a in AFFILIATES:
        unis[a] = dict(slug=slug(a), name=a, city="Lahore", kind="college", women=False, status="listed", statusNote=None, dates=None)

    for r in rows(book, "Universities"):
        for name in DATES.get(r["University"], [r["University"]]):
            if name not in unis:
                sys.exit(f"Dates for unknown university {name!r}")
            unis[name]["dates"] = dict(deadline=day(r["Next deadline"]), text=text(r["Dates"]), status=r["Dates status"],
                                       applyFee=text(r["Fees to apply (PKR)"]), aid=text(r["Scholarships and aid"]),
                                       source=url(r["Dates source"]), checked=day(r["Last checked"]))
    progs, ids = [], set()
    for r in rows(book, "Programmes"):
        key = (r["University"], r["City"])
        uni = ALIAS.get(key, r["University"])
        if uni not in unis:
            sys.exit(f"{key} is not in the HEC checklist")
        if unis[uni]["city"] != r["City"]:
            sys.exit(f"City mismatch for {key} -> {uni}")
        formula = r["Merit formula"]
        if formula is not None and formula not in FORMULAS:
            sys.exit(f"Unknown merit formula: {formula!r}")
        weights = FORMULAS.get(formula)
        if weights and abs(weights["matric"] + weights["inter"] + weights["test"] - 1) > 1e-9:
            sys.exit(f"Weights do not add to 100%: {formula}")
        name = r["Programme"]
        pid = slug(f'{r["University"]} {r["City"]} {name}')
        if pid in ids:
            sys.exit(f"Duplicate programme {pid}")
        ids.add(pid)
        progs.append(dict(
            id=pid, uni=unis[uni]["slug"], name=name, unit=r["University"], field=r["Field"], city=r["City"],
            careers=[c for c, p in sys_careers.items() if p and re.search(p, name)],
            fee=dict(first=number(r["First semester (PKR)"]), second=number(r["Second semester (PKR)"]),
                     year=number(r["First year total (PKR)"]), status=r["Fee status"], source=url(r["Fee source"])),
            merit=dict(closing=number(r["Last closing merit (%)"]), detail=text(r["Closing merit detail"]),
                       status=r["Merit status"], source=url(r["Merit source"]),
                       formula=None if formula in (None, "Not found") else formula, weights=weights),
            minimum=None if r["Minimum marks"] in (None, "Not found") else text(r["Minimum marks"]),
            test=None if r["Entry test"] in (None, "Not found") else text(r["Entry test"]),
            notes=text(r["Notes"]), eligibility=url(r["Eligibility source"]), checked=day(r["Last checked"])))
    OUT.mkdir(exist_ok=True)
    (OUT / "programmes.json").write_text(json.dumps(progs, ensure_ascii=False, indent=1) + "\n")
    (OUT / "universities.json").write_text(json.dumps(sorted(unis.values(), key=lambda u: u["name"]), ensure_ascii=False, indent=1) + "\n")
    # What the browser needs. Notes and eligibility links stay on the static pages.
    slim = [{**{k: p[k] for k in ("id", "uni", "name", "city", "careers", "minimum", "test")},
             "fee": {k: p["fee"][k] for k in ("first", "second", "year", "status")},
             "merit": {k: p["merit"][k] for k in ("closing", "detail", "status", "weights")}} for p in progs]
    (OUT / "programmes.client.json").write_text(json.dumps(slim, ensure_ascii=False, separators=(",", ":")) + "\n")
    slim_unis = [{**{k: u[k] for k in ("slug", "name", "city", "women", "status")},
                  "dates": u["dates"] and {k: u["dates"][k] for k in ("deadline", "text", "aid", "applyFee")}} for u in unis.values()]
    (OUT / "universities.client.json").write_text(json.dumps(slim_unis, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(len(progs), "programmes,", len(unis), "institutions,", sum(p["merit"]["closing"] is not None for p in progs), "closing merits")


main()
