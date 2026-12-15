#!/usr/bin/env python3
"""PromptMask CLI — Zero-dependency local reversible prompt anonymizer for AI agents.

Masks client names, Tax IDs (NIT/RFC/RUT/EIN/SSN/NIF/CIF), emails, cards/IBANs,
phones, IPv4s, API keys/JWTs, DB URIs, and .env secrets before sending text to LLMs,
then restores the exact original values locally from a mapping file.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

DETECTORS: list[tuple[str, str, list[re.Pattern[str]]]] = [
    (
        "secrets",
        "SECRET",
        [
            re.compile(r"\bsk-(?:proj-|live-|test-|ant-)?[A-Za-z0-9_-]{20,}\b"),
            re.compile(r"\bAIza[0-9A-Za-z_-]{30,}\b"),
            re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b"),
            re.compile(r"\bgithub_pat_[A-Za-z0-9_]{20,}\b"),
            re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
            re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{16,}\b"),
            re.compile(r"\bwhsec_[A-Za-z0-9]{16,}\b"),
            re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"),
        ],
    ),
    ("emails", "EMAIL", [re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")]),
    (
        "tax_ids",
        "TAX_ID",
        [
            re.compile(r"\b(?:NIT|RUT|RFC|EIN|SSN|NIF|CIF|C\.?C\.?)\s*[:#-]?\s*[A-Z0-9.-]{6,20}\b", re.I),
            re.compile(r"\b\d{3}-\d{2}-\d{4}\b"),
            re.compile(r"\b[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}\b"),
            re.compile(r"\b\d{1,2}\.\d{3}\.\d{3}-[\dK]\b", re.I),
        ],
    ),
    (
        "cards",
        "CARD",
        [
            re.compile(r"\b(?:\d{4}[-\s]?){3}\d{4}\b"),
            re.compile(r"\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b"),
        ],
    ),
    ("phones", "PHONE", [re.compile(r"(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\b\d{3}[\s.-])\d{3}[\s.-]?\d{4}\b")]),
    ("ips", "IP", [re.compile(r"\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b")]),
]

DB_URL_RE = re.compile(r"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp)://[^\s'\"`]+", re.I)
ENV_SECRET_RE = re.compile(
    r"^(\s*[A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|TOKEN|PRIVATE_KEY|API_KEY|AUTH_KEY|CLIENT_SECRET)[A-Z0-9_]*\s*=\s*)([\"']?)([^\"'\r\n#]+)(\2)",
    re.I | re.M,
)
TOKEN_RE = re.compile(r"^\[[A-Z_]+_\d+\]$")


def mask_text(raw_text: str, custom_terms: list[str] | None = None) -> dict[str, Any]:
    output = str(raw_text or "")
    value_to_token: dict[str, str] = {}
    counters: dict[str, int] = {}
    entries: list[dict[str, str]] = []

    def register(tag: str, original: str) -> str:
        if not original:
            return original
        if original in value_to_token:
            return value_to_token[original]
        counters[tag] = counters.get(tag, 0) + 1
        token = f"[{tag}_{counters[tag]}]"
        value_to_token[original] = token
        entries.append({"token": token, "original": original, "category": tag})
        return token

    terms = sorted(
        {t.strip() for t in (custom_terms or []) if len(t.strip()) >= 2},
        key=len,
        reverse=True,
    )
    for term in terms:
        output = re.sub(re.escape(term), lambda m: register("ENTITY", m.group(0)), output, flags=re.I)

    output = DB_URL_RE.sub(lambda m: register("DB_URL", m.group(0)), output)

    def _replace_env(m: re.Match[str]) -> str:
        prefix, quote, val, end_quote = m.group(1), m.group(2), m.group(3), m.group(4)
        trimmed = val.strip()
        if not trimmed or TOKEN_RE.match(trimmed):
            return m.group(0)
        return f"{prefix}{quote}{register('ENV_SECRET', trimmed)}{end_quote}"

    output = ENV_SECRET_RE.sub(_replace_env, output)

    for _key, tag, patterns in DETECTORS:
        for pat in patterns:
            output = pat.sub(
                lambda m, _tag=tag: m.group(0) if TOKEN_RE.match(m.group(0)) else register(_tag, m.group(0)),
                output,
            )

    return {"masked_text": output, "entries": entries, "token_count": len(entries)}


def restore_text(ai_reply: str, entries: list[dict[str, str]]) -> dict[str, Any]:
    restored = str(ai_reply or "")
    replacements = 0
    for item in entries:
        tok = item.get("token")
        orig = item.get("original", "")
        if not tok:
            continue
        count = restored.count(tok)
        if count > 0:
            replacements += count
            restored = restored.replace(tok, orig)
    return {"restored_text": restored, "replacements": replacements}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Local reversible prompt anonymizer (mask & restore).")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_mask = sub.add_parser("mask", help="Mask PII, Tax IDs, .env secrets, and API keys locally")
    p_mask.add_argument("--in", dest="in_path", help="Input text file (defaults to stdin)")
    p_mask.add_argument("--out", dest="out_path", help="Output masked file (defaults to stdout)")
    p_mask.add_argument("--map", dest="map_path", required=True, help="Local JSON file to store reversible token map")
    p_mask.add_argument("--terms", default="", help="Comma-separated custom client/company names to mask")

    p_res = sub.add_parser("restore", help="Restore real values into an LLM reply using a local map JSON")
    p_res.add_argument("--in", dest="in_path", help="Input AI reply file (defaults to stdin)")
    p_res.add_argument("--out", dest="out_path", help="Output restored file (defaults to stdout)")
    p_res.add_argument("--map", dest="map_path", required=True, help="Local JSON map created by the mask command")

    args = parser.parse_args(argv)
    raw = Path(args.in_path).read_text(encoding="utf-8") if args.in_path else sys.stdin.read()

    if args.cmd == "mask":
        custom = [t.strip() for t in args.terms.split(",") if t.strip()]
        res = mask_text(raw, custom_terms=custom)
        Path(args.map_path).write_text(json.dumps(res["entries"], indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        out_text = res["masked_text"]
    else:
        entries = json.loads(Path(args.map_path).read_text(encoding="utf-8"))
        res = restore_text(raw, entries)
        out_text = res["restored_text"]

    if args.out_path:
        Path(args.out_path).write_text(out_text, encoding="utf-8")
    else:
        sys.stdout.write(out_text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
