#!/usr/bin/env python3
"""
AgentYield Live Distribution & Marketplace Registration Engine
--------------------------------------------------------------
1. Verifies live x402 v2 `payment-required` headers on Production.
2. Pushes all 13 Programmatic SEO & Studio URLs to IndexNow (`api.indexnow.org`)
   for instant Bing, ChatGPT Search, Copilot, DuckDuckGo & Yandex indexing.
3. Registers both paid x402 v2 endpoints (`/api/v1/brand-intel` in underserved
   `data/brand` category and `/api/v1/pro-pack` in `tools/developer`) on
   `402index.io` (`POST /api/v1/register`).
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from pathlib import Path

PROD_HOST = "agentyield-nine.vercel.app"
PROD_ORIGIN = f"https://{PROD_HOST}"
INDEXNOW_KEY = "agentyield2026indexnow99"
CONTACT_EMAIL = "toilatruonga02@gmail.com"

SEO_SLUGS = [
    "llms-txt-generator-nextjs",
    "x402-payment-required-api-monetization",
    "a2a-well-known-agent-json-validator",
    "ai-crawler-robots-txt-gptbot-claudebot",
    "bnb-chain-usdt-x402-agent-paywall",
    "base-usdc-micropayments-for-mcp-servers",
    "shopify-agentic-commerce-readiness-audit",
    "saas-ai-search-visibility-perplexity-chatgpt",
    "fastapi-python-x402-pay-per-request-api",
    "cloudflare-workers-agent-json-llms-txt",
    "open-source-github-bounty-radar-usd",
    "autonomous-agent-api-storefront-blueprint",
]


def http_json(url: str, payload: dict | None = None, method: str = "GET") -> tuple[int, dict | str, dict]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"User-Agent": "AgentYield-Distributor/1.1"}
    if data is not None:
        headers["Content-Type"] = "application/json; charset=utf-8"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            raw = r.read().decode("utf-8", "replace")
            try:
                parsed = json.loads(raw)
            except Exception:
                parsed = raw
            return r.status, parsed, dict(r.headers.items())
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        try:
            parsed = json.loads(raw)
        except Exception:
            parsed = raw
        return e.code, parsed, dict(e.headers.items())


def main() -> None:
    receipts: dict = {"origin": PROD_ORIGIN, "checks": {}, "indexNow": {}, "directory402Index": []}

    # 1. Verify IndexNow key & x402 v2 headers live on Production
    st_key, body_key, _ = http_json(f"{PROD_ORIGIN}/{INDEXNOW_KEY}.txt")
    st_brand, _, hdr_brand = http_json(f"{PROD_ORIGIN}/api/v1/brand-intel?domain=stripe.com")
    st_pro, _, hdr_pro = http_json(f"{PROD_ORIGIN}/api/v1/pro-pack?url=https://stripe.com")

    receipts["checks"] = {
        "indexNowKeyHttpStatus": st_key,
        "indexNowKeyMatched": str(body_key).strip() == INDEXNOW_KEY,
        "brandIntelHttpStatus": st_brand,
        "brandIntelHasX402V2Header": any(k.lower() == "payment-required" for k in hdr_brand),
        "proPackHttpStatus": st_pro,
        "proPackHasX402V2Header": any(k.lower() == "payment-required" for k in hdr_pro),
    }
    print("LIVE CHECKS:", json.dumps(receipts["checks"]))

    # 2. Submit all 13 URLs to IndexNow (Bing, ChatGPT Search, Copilot, DuckDuckGo, Yandex)
    url_list = [f"{PROD_ORIGIN}/"] + [f"{PROD_ORIGIN}/tools/{s}" for s in SEO_SLUGS]
    indexnow_payload = {
        "host": PROD_HOST,
        "key": INDEXNOW_KEY,
        "keyLocation": f"{PROD_ORIGIN}/{INDEXNOW_KEY}.txt",
        "urlList": url_list,
    }
    in_status, in_resp, _ = http_json("https://api.indexnow.org/indexnow", indexnow_payload, method="POST")
    receipts["indexNow"] = {
        "status": in_status,
        "submittedUrlsCount": len(url_list),
        "response": in_resp,
    }
    print(f"INDEXNOW SUBMISSION: HTTP {in_status} ({len(url_list)} URLs)")

    # 3. Register both paid x402 v2 endpoints on 402index.io
    services_to_register = [
        {
            "url": f"{PROD_ORIGIN}/api/v1/brand-intel",
            "name": "AgentYield Real-Time Brand, Socials, JSON-LD & Agent Readiness API",
            "protocol": "x402",
            "description": (
                "Extract structured brand metadata, OpenGraph logo, favicon, theme color, "
                "official social links (X, GitHub, LinkedIn, Discord), Schema.org JSON-LD entities, "
                "and 6-signal Agentic Web Readiness score for any domain. Settled via x402 USDC on Base ($0.05) or USDT on BSC."
            ),
            "category": "data/brand",
            "contact_email": CONTACT_EMAIL,
            "http_method": "GET",
            "price_usd": 0.05,
            "payment_asset": "USD Coin",
            "payment_network": "Base",
            "provider": "AgentYield",
        },
        {
            "url": f"{PROD_ORIGIN}/api/v1/pro-pack",
            "name": "AgentYield 6-File Agentic Web & x402 Bundle Generator",
            "protocol": "x402",
            "description": (
                "Inspect any website across 6 Agentic Web signals (/llms.txt, /.well-known/agent.json, "
                "AI crawler robots.txt, JSON-LD, edge TTFB, x402 headers) and generate a 6-file production "
                "deployment bundle. Settled via x402 USDC on Base ($0.25) or USDT on BNB Smart Chain."
            ),
            "category": "tools/developer",
            "contact_email": CONTACT_EMAIL,
            "http_method": "GET",
            "price_usd": 0.25,
            "payment_asset": "USD Coin",
            "payment_network": "Base",
            "provider": "AgentYield",
        },
    ]

    for svc in services_to_register:
        reg_status, reg_body, _ = http_json("https://402index.io/api/v1/register", svc, method="POST")
        entry = {"url": svc["url"], "category": svc["category"], "status": reg_status, "response": reg_body}
        receipts["directory402Index"].append(entry)
        print(f"402INDEX REGISTER [{svc['category']}]: HTTP {reg_status} -> {reg_body}")

    out_path = Path(__file__).resolve().parent / "output" / "distribution_receipts.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(receipts, indent=2, ensure_ascii=False), encoding="utf-8")
    print("Saved distribution receipts to:", out_path)


if __name__ == "__main__":
    main()
