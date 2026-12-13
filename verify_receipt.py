#!/usr/bin/env python3
"""Verify a Mandate receipt without Node, without network, without us.

This is a second implementation of the same published rules, written from the
method note rather than ported from the JavaScript engine. It shares no code
with `src/engine/receipt.js`: if the two disagree on any receipt, one of them is
wrong, and that is the point — a receipt you can only check with the vendor's
own binary is a claim, not evidence.

What it proves: the file's numbers follow from the file's own items under the
published ruler, and no byte of the body was edited after the id was computed.

What it does not prove: that the records exist in Jira. That needs the tenant.

Usage:
    python verify_receipt.py receipts/mobl-2026-11-28.json
    python verify_receipt.py receipts/*.json --json

Exit code 0 = every file verifies, 1 = at least one problem, 2 = usage error.
"""

import hashlib
import json
import sys

SCHEMA = "mandate.receipt/1"
BANDS = {"healthy": 15, "watch": 35, "at_risk": 60}
ORDER = {"healthy": 0, "watch": 1, "at_risk": 2, "critical": 3}
GRADES = ("healthy", "watch", "at_risk", "critical", "unknown", "partial")


# --- number formatting ------------------------------------------------------
# The id is a hash of the serialised body, so this file has to print numbers and
# strings exactly the way JavaScript's JSON.stringify does. Python and JS agree
# on the shortest round-trip form for almost every double; the differences are
# negative zero and the exponent's leading zero, both handled here.
def js_number(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    if value == 0:
        return "0"
    if float(value).is_integer() and abs(value) < 1e21:
        return str(int(value))
    text = repr(float(value))
    if "e" in text:
        mantissa, exponent = text.split("e")
        sign = "-" if exponent.startswith("-") else "+"
        digits = exponent.lstrip("+-").lstrip("0") or "0"
        text = f"{mantissa}e{sign}{digits}"
    return text


def js_string(value):
    return json.dumps(value, ensure_ascii=False)


def stable_stringify(value):
    """Sorted keys, array order kept, no whitespace — the same canonical form."""
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return js_number(value)
    if isinstance(value, str):
        return js_string(value)
    if isinstance(value, list):
        return "[" + ",".join(stable_stringify(item) for item in value) + "]"
    if isinstance(value, dict):
        keys = sorted(value.keys())
        return "{" + ",".join(f"{js_string(k)}:{stable_stringify(value[k])}" for k in keys) + "}"
    raise TypeError(f"cannot canonicalise {type(value).__name__}")


def sha256_hex(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


# --- rules ------------------------------------------------------------------
def js_round(number):
    """JS Math.round: halves go up, not to even (Python's round() differs)."""
    import math

    return math.floor(number + 0.5)


def band(debt):
    if debt <= BANDS["healthy"]:
        return "healthy"
    if debt <= BANDS["watch"]:
        return "watch"
    if debt <= BANDS["at_risk"]:
        return "at_risk"
    return "critical"


def max_grade(first, second):
    return first if ORDER.get(first, -1) >= ORDER.get(second, -1) else second


def round2(number):
    return js_round(number * 100) / 100


def check_item(item, problems):
    key = item.get("key") or "(no key)"
    flags = item.get("flags") or []
    criteria = item.get("criteria") or []

    weights = sum(float(flag.get("w") or 0) for flag in flags)
    debt = max(0, min(100, js_round(weights)))
    if debt != item.get("debt"):
        problems.append(f"{key}: debt={item.get('debt')} but the listed criteria sum to {debt}")

    applicable = sum(float(c.get("w") or 0) for c in criteria)
    unknown_w = sum(float(c.get("w") or 0) for c in criteria if c.get("state") == "unknown")
    certainty = round2((applicable - unknown_w) / applicable) if applicable else 0
    if abs(float(item.get("certainty") or 0) - certainty) > 0.011:
        problems.append(f"{key}: certainty={item.get('certainty')} but the six criteria re-derive {certainty}")

    coverage = item.get("coverage") or {}
    unknowable = (coverage.get("known") or 0) == 0
    edges = item.get("edges") or {}
    authority = item.get("authority") or {}
    legacy = edges.get("decisions") is None
    p2_unknown = any(c.get("p") == "P2" and c.get("state") == "unknown" for c in criteria)
    if legacy:
        hero_unknown = authority.get("state") == "present" and p2_unknown
    else:
        hero_unknown = edges.get("decisions") == "present" and p2_unknown

    severe = any(f.get("s") and f.get("s") != "low" for f in flags)
    expected = "unknown" if (unknowable or hero_unknown) else band(debt)
    if not (unknowable or hero_unknown) and severe:
        expected = max_grade(expected, "watch")
    verdict = authority.get("verdict")
    if expected != "unknown" and verdict in ("missing", "stale"):
        expected = max_grade(expected, "watch")
    if expected != item.get("grade"):
        problems.append(f"{key}: grade={item.get('grade')} but the score and the floors give {expected}")


def verify(receipt):
    problems = []
    warnings = []
    if not isinstance(receipt, dict):
        return {"ok": False, "problems": ["not a receipt object"], "warnings": warnings, "id": None}
    if receipt.get("schema") != SCHEMA:
        problems.append(f"schema={receipt.get('schema')}, expected {SCHEMA}")

    body = {k: v for k, v in receipt.items() if k != "receiptId"}
    expected_id = "r-" + sha256_hex(stable_stringify(body))[:16]
    if receipt.get("receiptId") != expected_id:
        problems.append(
            f"content hash does not match: the file says {receipt.get('receiptId')}, "
            f"re-derived {expected_id} (the file was edited)"
        )

    items = receipt.get("items") if isinstance(receipt.get("items"), list) else []
    if not items:
        problems.append("no items — a receipt with no items cannot hold")

    legacy_count = sum(1 for it in items if (it.get("edges") or {}).get("decisions") is None)
    for item in items:
        check_item(item, problems)
    if legacy_count:
        warnings.append(
            f"{legacy_count}/{len(items)} items do not record edge visibility; scoreability is "
            "re-derived from the P2 criterion plus the authority state (early receipts)"
        )

    counted = [it for it in items if it.get("grade") != "unknown"]
    unknown = len(items) - len(counted)
    if items and not counted:
        warnings.append(
            "zero items scored: this receipt proves only that nothing could be read, so it "
            "supports no conclusion about the project"
        )
    enough = bool(items) and len(counted) / len(items) >= 0.5
    avg = js_round(sum(float(it.get("debt") or 0) for it in counted) / len(counted)) if counted else 0

    severe_count = sum(1 for it in counted if any(f.get("s") and f.get("s") != "low" for f in (it.get("flags") or [])))
    flagged = [it for it in counted if it.get("flags")]
    flagged_share = len(flagged) / len(counted) if counted else 0
    partial_count = sum(1 for it in counted if it.get("partial"))

    grade = band(avg) if enough else "unknown"
    if enough and severe_count > 0:
        grade = max_grade(grade, "watch")
    if enough and flagged_share >= 0.6 and avg >= 25:
        grade = max_grade(grade, "at_risk")
    if enough and grade == "healthy" and (unknown > 0 or partial_count > 0):
        grade = "partial"

    result = receipt.get("result") or {}
    expect_debt = avg if enough else None
    if result.get("debt") != expect_debt:
        problems.append(f"project debt={result.get('debt')}, re-derived from the items {expect_debt}")
    if result.get("grade") != grade:
        problems.append(f"project grade={result.get('grade')}, re-derived from the items {grade}")
    if result.get("itemCount") != len(items):
        problems.append(f"itemCount={result.get('itemCount')}, the file holds {len(items)}")
    if result.get("countedCount") != len(counted):
        problems.append(f"countedCount={result.get('countedCount')}, re-derived {len(counted)}")
    if result.get("unknownCount") != unknown:
        problems.append(f"unknownCount={result.get('unknownCount')}, re-derived {unknown}")
    if (result.get("partialCount") or 0) != partial_count:
        problems.append(f"partialCount={result.get('partialCount')}, re-derived {partial_count}")

    expect_certainty = round2(sum(float(it.get("certainty") or 0) for it in counted) / len(counted)) if counted else 0
    if result.get("certainty") != expect_certainty:
        problems.append(f"certainty={result.get('certainty')}, re-derived from the items {expect_certainty}")

    if result.get("grade") not in GRADES:
        warnings.append(f"grade={result.get('grade')} is not one of the six published values")

    return {
        "ok": not problems,
        "problems": problems,
        "warnings": warnings,
        "id": receipt.get("receiptId"),
        "summary": {
            "projectKey": receipt.get("projectKey"),
            "debt": result.get("debt"),
            "grade": result.get("grade"),
            "counted": len(counted),
            "unknown": unknown,
            "items": len(items),
        },
    }


def release_call(result):
    """发布判决：收据的纯函数。规则与 src/engine/receipt.js releaseCall 一一对应。

    判决不写进收据、不进哈希——它只是对一份已验过的收据的解读，
    所以旧收据不必重写也能被重新判一次。
    """
    total = result.get("itemCount") or 0
    scored = result.get("countedCount") or 0
    debt = result.get("debt")
    grade = result.get("grade") or "unknown"
    base = {"debt": debt, "grade": grade, "scored": scored, "total": total}

    if debt is None or scored == 0:
        return dict(base, call="NO CALL", reason="nothing was scored")
    if total > 0 and scored / total < 0.5:
        return dict(base, call="NO CALL", reason=f"only {scored} of {total} items could be scored")
    if grade == "partial":
        return dict(base, call="NO CALL", reason="the grade is a lower bound — not every criterion could be judged")
    if grade in ("at_risk", "critical"):
        return dict(base, call="BLOCK", reason=f"grade {grade} is above the watch band")
    reason = f"debt {debt} is inside the {grade} band" if debt > 0 else "no debt recorded"
    return dict(base, call="SHIP", reason=reason)


def release_line(call):
    if call["call"] == "NO CALL":
        return f"NO CALL  {call['scored']}/{call['total']} scored — {call['reason']}"
    return f"{call['call']}  debt {call['debt']} · {call['grade']} · {call['scored']}/{call['total']} scored"


def main(argv):
    wanted = [arg for arg in argv if not arg.startswith("-")]
    as_json = "--json" in argv
    if not wanted:
        print(__doc__.strip().splitlines()[0])
        print("usage: python verify_receipt.py <receipt.json> [more.json] [--json]")
        return 2

    reports = []
    failed = 0
    for path in wanted:
        try:
            with open(path, "r", encoding="utf-8") as handle:
                receipt = json.load(handle)
        except (OSError, ValueError) as error:
            reports.append({"file": path, "ok": False, "problems": [f"cannot read: {error}"], "warnings": []})
            failed += 1
            continue
        report = verify(receipt)
        report["file"] = path
        # 判决挂在报告里：JSON 与人类输出共用同一份计算。
        if report.get("ok"):
            result = receipt.get("result") or {}
            report["call"] = release_call(result)
        reports.append(report)
        if not report["ok"]:
            failed += 1

    if as_json:
        print(json.dumps(reports, ensure_ascii=False, indent=2))
        return 1 if failed else 0

    for report in reports:
        summary = report.get("summary") or {}
        debt = summary.get("debt")
        debt = "null" if debt is None else debt
        head = f"{report['file']}  {summary.get('projectKey')} · {debt} · {summary.get('grade')}"
        print(("VERIFIED  " if report["ok"] else "FAILED    ") + head)
        print(f"          id {report.get('id')}  · {summary.get('counted')} of {summary.get('items')} scored")
        if report.get("call"):
            print("          call  " + release_line(report["call"]))
        for problem in report["problems"]:
            print("    ! " + problem)
        for warning in report["warnings"]:
            print("    ~ " + warning)
    print(f"{len(reports) - failed}/{len(reports)} receipts verify with no third-party code")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))