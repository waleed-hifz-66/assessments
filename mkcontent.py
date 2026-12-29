#!/usr/bin/env python3
"""Regenerate content.json from the PDFs present in the repo folders."""
import json, subprocess, os, datetime, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
CHILDREN = [
    {"id": "prep1", "label": "أولى إعدادي", "grade": "الصف الأول الإعدادي", "subjects": [
        ("arabic", "اللغة العربية"), ("english", "اللغة الإنجليزية"), ("maths", "الرياضيات"),
        ("science", "العلوم"), ("social", "الدراسات الاجتماعية"), ("religion", "التربية الدينية"),
        ("ict", "الكمبيوتر وتكنولوجيا المعلومات")]},
    {"id": "prim3", "label": "ثالثة ابتدائي", "grade": "الصف الثالث الابتدائي", "subjects": [
        ("arabic", "اللغة العربية"), ("maths", "الرياضيات"), ("english", "اللغة الإنجليزية"),
        ("religion", "التربية الدينية")]},
]


def info(rel):
    path = os.path.join(ROOT, rel)
    if not os.path.exists(path):
        return None
    pages = 0
    try:
        out = subprocess.run(["pdfinfo", path], capture_output=True, text=True).stdout
        for line in out.splitlines():
            if line.startswith("Pages:"):
                pages = int(line.split()[1])
    except Exception:
        pass
    return {"file": rel, "pages": pages, "mb": round(os.path.getsize(path) / 1048576, 1)}


def main():
    out = {
        "version": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "term": "الترم الأول ٢٠٢٦/٢٠٢٧",
        "children": [],
    }
    for c in CHILDREN:
        cc = {"id": c["id"], "label": c["label"], "grade": c["grade"], "subjects": []}
        for sid, label in c["subjects"]:
            s = {"id": sid, "label": label}
            q = info(f'{c["id"]}/{sid}-q.pdf')
            a = info(f'{c["id"]}/{sid}-a.pdf')
            b = info(f'{c["id"]}/{sid}-b.pdf')
            if q:
                s["q"] = q
            if a:
                s["a"] = a
            if b:
                s["b"] = b
            if q or a or b:
                cc["subjects"].append(s)
        out["children"].append(cc)
    with open(os.path.join(ROOT, "content.json"), "w", encoding="utf-8") as fh:
        fh.write(json.dumps(out, ensure_ascii=False, indent=1))
    n = sum(1 for c in out["children"] for s in c["subjects"] for k in ("q", "a", "b") if k in s)
    print("content.json written:", n, "files indexed")


if __name__ == "__main__":
    main()
