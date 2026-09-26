#!/usr/bin/env python3
"""Manual-run Custom Nation Product Matrix snapshot (company 2 only).

Reads /home/ammosync/.tngo-odoo/api-key (never prints it).
Writes JSON snapshot for Worker/ops consumption — no odoo.com links in the file.
Does not touch TNGo Media (1) or Shot Bonus (3).

Usage (ZA):
  python3 scripts/cn-odoo-matrix-sync.py
  python3 scripts/cn-odoo-matrix-sync.py --out /home/ammosync/.tngo-odoo/catalog/cn-matrix-snapshot.json
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

COMPANY_ID = 2
COMPANY_NAME = "Custom Nation"
ENDPOINT = "https://tngo-tv.odoo.com/json/2"
KEY_PATH = pathlib.Path("/home/ammosync/.tngo-odoo/api-key")
DEFAULT_OUT = pathlib.Path("/home/ammosync/.tngo-odoo/catalog/cn-matrix-snapshot.json")


def call(key: str, model: str, method: str, params: dict, max_bytes: int = 2_000_000):
    body = {
        **params,
        "context": {**(params.get("context") or {}), "allowed_company_ids": [COMPANY_ID]},
    }
    req = urllib.request.Request(
        f"{ENDPOINT}/{model}/{method}",
        data=json.dumps(body).encode(),
        headers={"Authorization": "bearer " + key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            payload = response.read(max_bytes + 1)
            if len(payload) > max_bytes:
                raise RuntimeError("RESPONSE_TOO_LARGE")
            return json.loads(payload)
    except urllib.error.HTTPError as error:
        status = error.code
        error.close()
        raise RuntimeError(f"ODOO_HTTP_{status}") from None


def main() -> int:
    parser = argparse.ArgumentParser(description="CN Odoo matrix sync (company 2)")
    parser.add_argument("--out", type=pathlib.Path, default=DEFAULT_OUT)
    args = parser.parse_args()

    if not KEY_PATH.is_file():
        print("MISSING_API_KEY_FILE", file=sys.stderr)
        return 2
    key = KEY_PATH.read_text().strip()
    if not key:
        print("EMPTY_API_KEY", file=sys.stderr)
        return 2

    companies = call(key, "res.company", "read", {"ids": [COMPANY_ID], "fields": ["id", "name"]})
    if not companies or companies[0].get("id") != COMPANY_ID or companies[0].get("name") != COMPANY_NAME:
        print("COMPANY_MISMATCH", file=sys.stderr)
        return 3

    templates = call(
        key,
        "product.template",
        "search_read",
        {
            "domain": [["company_id", "=", COMPANY_ID]],
            "fields": [
                "id",
                "name",
                "default_code",
                "attribute_line_ids",
                "company_id",
                "has_configurable_attributes",
            ],
            "limit": 200,
            "order": "name asc",
        },
    )
    safe_templates = []
    for row in templates or []:
        company = row.get("company_id")
        if not (isinstance(company, list) and company and company[0] == COMPANY_ID):
            continue
        safe_templates.append(
            {
                "id": row["id"],
                "name": row.get("name") or "",
                "defaultCode": row.get("default_code") or "",
                "attributeLineIds": row.get("attribute_line_ids") or [],
                "hasConfigurableAttributes": bool(row.get("has_configurable_attributes")),
                "companyId": COMPANY_ID,
            }
        )

    attribute_ids = sorted(
        {aid for row in safe_templates for aid in (row.get("attributeLineIds") or [])}
    )
    lines = []
    if attribute_ids:
        lines = call(
            key,
            "product.template.attribute.line",
            "search_read",
            {
                "domain": [["id", "in", attribute_ids], ["product_tmpl_id.company_id", "=", COMPANY_ID]],
                "fields": ["id", "attribute_id", "value_ids", "product_tmpl_id"],
                "limit": 500,
            },
        )

    snapshot = {
        "schemaVersion": 1,
        "companyId": COMPANY_ID,
        "companyName": COMPANY_NAME,
        "source": "odoo_json2_private",
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "templateCount": len(safe_templates),
        "templates": safe_templates,
        "attributeLines": [
            {
                "id": line["id"],
                "attributeId": line["attribute_id"][0]
                if isinstance(line.get("attribute_id"), list)
                else line.get("attribute_id"),
                "valueIds": line.get("value_ids") or [],
                "templateId": line["product_tmpl_id"][0]
                if isinstance(line.get("product_tmpl_id"), list)
                else line.get("product_tmpl_id"),
            }
            for line in (lines or [])
        ],
        "drivesPublicPath": "/brands/$slug",
        "publicOrigin": "https://customnation.co.za",
    }
    # Fail closed if any odoo/workers host slipped into the snapshot text.
    blob = json.dumps(snapshot)
    if "odoo.com" in blob.lower() or "workers.dev" in blob.lower() or "-odoo-" in blob.lower():
        print("SNAPSHOT_CONTAINS_BLOCKED_HOST", file=sys.stderr)
        return 4

    args.out.parent.mkdir(parents=True, exist_ok=True)
    tmp = args.out.with_suffix(args.out.suffix + ".tmp")
    tmp.write_text(json.dumps(snapshot, indent=2) + "\n")
    tmp.chmod(0o600)
    tmp.replace(args.out)
    print(
        json.dumps(
            {
                "ok": True,
                "companyId": COMPANY_ID,
                "templateCount": len(safe_templates),
                "out": str(args.out),
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
