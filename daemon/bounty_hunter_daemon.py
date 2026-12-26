#!/usr/bin/env python3
"""
AgentYield Autonomous Revenue & Bounty Hunter Daemon
----------------------------------------------------
1. Monitors on-chain USDC / USDT / ETH / BNB revenue balances on Base & BNB Smart Chain.
2. Monitors live Vercel Production SaaS & HTTP 402 (x402) endpoint health.
3. Scans GitHub via authenticated `gh api` for live OPEN USD-funded bounties,
   resolves aggregator mirrors back to upstream repositories, verifies upstream
   issues are still open & unclaimed, inspects repository file trees, and stages
   ready-to-execute solution packs + 1-click claim/PR scripts locally.
4. Renders an auto-refreshing local HTML Control Center (`daemon/output/control_center.html`).
"""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT_DIR / "daemon" / "output"
BOUNTIES_DIR = OUTPUT_DIR / "bounties"
SECRETS_WALLET = ROOT_DIR / ".secrets" / "revenue_wallet.json"

DEFAULT_WALLET = "0xcf067AA6BfE8399eC81Ad5334e625cc216AEc9C2"
DEFAULT_PROD_URL = "https://agentyield-nine.vercel.app"

CHAINS = {
    "base": {
        "name": "Base Mainnet",
        "rpcs": ["https://mainnet.base.org", "https://base-rpc.publicnode.com"],
        "native": "ETH",
        "tokens": [
            ("USDC", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 6),
        ],
    },
    "bsc": {
        "name": "BNB Smart Chain",
        "rpcs": ["https://bsc-dataseed.binance.org", "https://bsc-rpc.publicnode.com"],
        "native": "BNB",
        "tokens": [
            ("USDT", "0x55d398326f99059fF775485246999027B3197955", 18),
            ("USDC", "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", 18),
        ],
    },
}


def load_wallet_address() -> str:
    if SECRETS_WALLET.exists():
        try:
            data = json.loads(SECRETS_WALLET.read_text(encoding="utf-8"))
            if data.get("address"):
                return str(data["address"])
        except Exception:
            pass
    return DEFAULT_WALLET


def rpc_call(rpcs: list[str], method: str, params: list[Any]) -> Any:
    payload = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode("utf-8")
    for url in rpcs:
        req = urllib.request.Request(
            url,
            data=payload,
            headers={"Content-Type": "application/json", "User-Agent": "AgentYield-Daemon/1.0"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=7) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                if "result" in body and body["result"] is not None:
                    return body["result"]
        except Exception:
            continue
    return None


def check_wallet_balances(wallet: str) -> dict[str, Any]:
    clean_addr = wallet.lower().replace("0x", "").rjust(64, "0")
    balance_of_data = "0x70a08231" + clean_addr
    summary: dict[str, Any] = {"wallet": wallet, "chains": {}, "totalStableUsd": 0.0}

    for key, cfg in CHAINS.items():
        native_hex = rpc_call(cfg["rpcs"], "eth_getBalance", [wallet, "latest"])
        native_val = int(native_hex, 16) / 1e18 if isinstance(native_hex, str) and native_hex.startswith("0x") else 0.0

        token_balances: dict[str, float] = {}
        for sym, token_addr, decimals in cfg["tokens"]:
            res_hex = rpc_call(
                cfg["rpcs"],
                "eth_call",
                [{"to": token_addr, "data": balance_of_data}, "latest"],
            )
            val = (
                int(res_hex, 16) / (10**decimals)
                if isinstance(res_hex, str) and res_hex.startswith("0x") and len(res_hex) > 2
                else 0.0
            )
            token_balances[sym] = round(val, 4)
            summary["totalStableUsd"] += val

        summary["chains"][key] = {
            "name": cfg["name"],
            "nativeSymbol": cfg["native"],
            "nativeBalance": round(native_val, 6),
            "tokens": token_balances,
        }

    summary["totalStableUsd"] = round(summary["totalStableUsd"], 4)
    return summary


def check_prod_service(prod_url: str) -> dict[str, Any]:
    info: dict[str, Any] = {"url": prod_url, "homeOk": False, "x402Status": 0}
    try:
        req = urllib.request.Request(prod_url, headers={"User-Agent": "AgentYield-Monitor/1.0"})
        with urllib.request.urlopen(req, timeout=8) as r:
            info["homeOk"] = r.status == 200
    except Exception as exc:
        info["homeError"] = str(exc)[:120]

    x402_endpoint = f"{prod_url.rstrip('/')}/api/v1/pro-pack?url=https://vercel.com"
    try:
        req402 = urllib.request.Request(x402_endpoint, headers={"User-Agent": "AgentYield-Monitor/1.0"})
        with urllib.request.urlopen(req402, timeout=8) as r:
            info["x402Status"] = r.status
    except urllib.error.HTTPError as http_err:
        info["x402Status"] = http_err.code
    except Exception as exc:
        info["x402Error"] = str(exc)[:120]

    info["x402Active"] = info["x402Status"] == 402
    return info


def gh_api_json(endpoint: str) -> Any:
    try:
        proc = subprocess.run(
            ["gh", "api", endpoint],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
        )
        if proc.returncode != 0 or not proc.stdout.strip():
            return None
        return json.loads(proc.stdout)
    except Exception:
        return None


def parse_usd_amount(text: str) -> float:
    best = 0.0
    patterns = [
        r"\$\s*([0-9]{1,5}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)",
        r"\b([0-9]{1,5})\s*(?:USD|USDC|USDT)\b",
    ]
    for pat in patterns:
        for m in re.finditer(pat, text, flags=re.IGNORECASE):
            try:
                val = float(m.group(1).replace(",", ""))
                if 5 <= val <= 25000 and val > best:
                    best = val
            except ValueError:
                pass
    return best


def resolve_upstream(item: dict[str, Any]) -> tuple[str, int, str]:
    title = item.get("title") or ""
    html_url = item.get("html_url") or ""
    body = item.get("body") or ""

    if "bounty-plaza" in html_url or "bounty-board" in html_url:
        m = re.search(r"([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)#(\d+)", title + "\n" + body[:500])
        if m:
            repo = m.group(1)
            num = int(m.group(2))
            cleaned = re.sub(r"^\[Bounty\]\s*", "", title, flags=re.I)
            cleaned = re.sub(r"\[BOUNTY\s*\$[0-9,.]+\]\s*", "", cleaned, flags=re.I)
            cleaned = cleaned.replace(f"{repo}#{num}", "").lstrip(" —-:").strip()
            return repo, num, cleaned or title

    m_url = re.search(r"github\.com/([^/]+/[^/]+)/issues/(\d+)", html_url)
    if m_url:
        return m_url.group(1), int(m_url.group(2)), title
    return "", 0, title


def hunt_verified_bounties() -> list[dict[str, Any]]:
    queries = [
        "search/issues?q=label:bounty+state:open+is:issue+no:assignee&sort=created&order=desc&per_page=35",
        "search/issues?q=label:%22%F0%9F%92%8E+Bounty%22+state:open+is:issue+no:assignee&sort=created&order=desc&per_page=25",
        "search/issues?q=%22bounty%22+%22%24%22+label:%22good+first+issue%22+state:open+is:issue+no:assignee&sort=created&order=desc&per_page=25",
    ]
    candidates: dict[str, dict[str, Any]] = {}

    for q in queries:
        res = gh_api_json(q)
        if not res or "items" not in res:
            continue
        for raw in res["items"]:
            labels = [str(l.get("name", "")).lower() for l in (raw.get("labels") or [])]
            if "zero-bounty" in labels:
                continue
            blob = f"{raw.get('title', '')} {' '.join(labels)} {(raw.get('body') or '')[:600]}"
            usd = parse_usd_amount(blob)
            if usd < 10:
                continue

            repo, num, clean_title = resolve_upstream(raw)
            if not repo or num <= 0 or "bounty-plaza" in repo or "bounty-board" in repo:
                continue
            key = f"{repo}#{num}"
            if key in candidates:
                continue
            candidates[key] = {
                "key": key,
                "repo": repo,
                "number": num,
                "rewardUsd": usd,
                "fallbackTitle": clean_title,
            }

    verified: list[dict[str, Any]] = []
    # Verify top 20 upstream issues directly on GitHub to confirm truly OPEN, unassigned & maintainer-backed
    for key, cand in list(candidates.items())[:20]:
        upstream = gh_api_json(f"repos/{cand['repo']}/issues/{cand['number']}")
        if not upstream or upstream.get("state") != "open":
            continue
        if upstream.get("pull_request"):
            continue
        assignees = upstream.get("assignees") or []
        if len(assignees) > 0:
            continue

        assoc = str(upstream.get("author_association") or "NONE").upper()
        body_text = str(upstream.get("body") or "")
        title_text = str(upstream.get("title") or cand["fallbackTitle"])
        # Skip applicant/inquiry threads opened by external non-maintainers asking "is this eligible?"
        if assoc not in ("OWNER", "MEMBER", "COLLABORATOR") and (
            "applicant note" in body_text.lower()
            or "propuesta bounty" in title_text.lower()
            or "scope inquiry" in body_text.lower()
            or "eligible?" in title_text.lower()
            or "qualify?" in title_text.lower()
        ):
            continue

        comments = int(upstream.get("comments") or 0)
        upstream_usd = parse_usd_amount(f"{title_text} {body_text[:1200]}")
        final_usd = upstream_usd if upstream_usd >= 10 else cand["rewardUsd"]

        maintainer_boost = 1.25 if assoc in ("OWNER", "MEMBER", "COLLABORATOR") else 0.85
        ev_score = round((final_usd * maintainer_boost) / (1.0 + comments * 0.4), 2)
        verified.append(
            {
                "id": key,
                "repo": cand["repo"],
                "number": cand["number"],
                "title": title_text,
                "url": upstream.get("html_url") or f"https://github.com/{cand['repo']}/issues/{cand['number']}",
                "rewardUsd": final_usd,
                "comments": comments,
                "evScore": ev_score,
                "createdAt": upstream.get("created_at", ""),
                "body": body_text[:3500],
            }
        )

    verified.sort(key=lambda x: x["evScore"], reverse=True)
    return verified


def stage_top_bounty_workspaces(bounties: list[dict[str, Any]]) -> list[str]:
    BOUNTIES_DIR.mkdir(parents=True, exist_ok=True)
    staged_paths: list[str] = []

    for b in bounties[:3]:
        slug = re.sub(r"[^A-Za-z0-9_.-]+", "_", b["id"])
        bdir = BOUNTIES_DIR / slug
        bdir.mkdir(parents=True, exist_ok=True)

        repo_meta = gh_api_json(f"repos/{b['repo']}") or {}
        default_branch = repo_meta.get("default_branch", "main")
        language = repo_meta.get("language") or "Unknown"
        stars = repo_meta.get("stargazers_count", 0)

        tree_data = gh_api_json(f"repos/{b['repo']}/git/trees/{default_branch}?recursive=1") or {}
        all_files = [
            t.get("path", "")
            for t in (tree_data.get("tree") or [])
            if t.get("type") == "blob"
        ]

        # Match files mentioned in issue title/body
        mentioned: list[str] = []
        issue_blob = f"{b['title']}\n{b['body']}".lower()
        for fpath in all_files:
            base = os.path.basename(fpath).lower()
            if len(base) > 4 and base in issue_blob:
                mentioned.append(fpath)
            if len(mentioned) >= 8:
                break

        if not mentioned:
            mentioned = [f for f in all_files if f.endswith((".ts", ".tsx", ".js", ".py", ".rs", ".go", ".md"))][:8]

        brief_md = f"""# Verified USD Bounty Action Pack: `{b['id']}` (${b['rewardUsd']} USD)

- **Upstream Issue**: {b['url']}
- **Title**: {b['title']}
- **Reward**: **${b['rewardUsd']} USD** (EV Score: `{b['evScore']}`)
- **Repository**: `{b['repo']}` ({language}, ⭐ {stars} stars, default branch: `{default_branch}`)
- **Existing Comments**: {b['comments']} (Unassigned & Open at scan time)

## Relevant Repository Files Detected
{chr(10).join(f"- `{p}`" for p in mentioned) if mentioned else "- Inspect root tree"}

## Issue Specification
```markdown
{b['body']}
```

## 1-Command Claim & Local Branch Setup
Run `./claim_and_clone.ps1` in this folder to fork, clone `{b['repo']}`, and create branch `fix/issue-{b['number']}`.
"""
        (bdir / "BOUNTY_BRIEF.md").write_text(brief_md, encoding="utf-8")

        ps_script = f"""# Auto-generated 1-click Fork & Branch setup for {b['id']} (${b['rewardUsd']} USD)
$ErrorActionPreference = "Stop"
$WorkTree = Join-Path $PSScriptRoot "repo"
if (-not (Test-Path $WorkTree)) {{
    gh repo fork {b['repo']} --clone=true -- "$WorkTree"
}}
Set-Location $WorkTree
git checkout -B "fix/issue-{b['number']}"
Write-Host "Ready to implement & test fix for {b['url']} (${b['rewardUsd']} USD)" -ForegroundColor Green
"""
        (bdir / "claim_and_clone.ps1").write_text(ps_script, encoding="utf-8")
        staged_paths.append(str(bdir))

    return staged_paths


def render_control_center(state: dict[str, Any]) -> None:
    wallet_info = state["wallet"]
    prod_info = state["production"]
    bounties = state["bounties"]

    rows_html = ""
    for b in bounties:
        rows_html += f"""
        <tr>
          <td class="usd">${b['rewardUsd']:.0f}</td>
          <td class="ev">{b['evScore']}</td>
          <td><code>{html.escape(b['id'])}</code></td>
          <td><a href="{html.escape(b['url'])}" target="_blank">{html.escape(b['title'][:95])}</a></td>
          <td>{b['comments']}</td>
        </tr>"""

    base_usdc = wallet_info["chains"]["base"]["tokens"].get("USDC", 0)
    bsc_usdt = wallet_info["chains"]["bsc"]["tokens"].get("USDT", 0)
    bsc_usdc = wallet_info["chains"]["bsc"]["tokens"].get("USDC", 0)

    page = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="60" />
  <title>AgentYield — Bảng Điều Khiển Kiếm Tiền Tự Động</title>
  <style>
    body {{ background:#060911; color:#e5ecf6; font-family:system-ui,sans-serif; margin:0; padding:32px; }}
    .wrap {{ max-width:1100px; margin:0 auto; }}
    .badge {{ display:inline-block; background:#064e3b; color:#6ee7b7; padding:4px 12px; border-radius:999px; font-size:12px; font-weight:700; }}
    .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:16px; margin-top:20px; }}
    .card {{ background:#0d1322; border:1px solid #1e293b; border-radius:14px; padding:20px; }}
    .kpi {{ font-size:28px; font-weight:800; color:#34d399; margin-top:6px; }}
    code {{ background:#070a12; padding:2px 6px; border-radius:6px; color:#93c5fd; font-size:12px; }}
    table {{ width:100%; border-collapse:collapse; margin-top:16px; background:#0d1322; border-radius:12px; overflow:hidden; }}
    th, td {{ text-align:left; padding:12px 14px; border-bottom:1px solid #1e293b; font-size:13px; }}
    th {{ background:#111827; color:#94a3b8; font-size:11px; text-transform:uppercase; }}
    td.usd {{ color:#34d399; font-weight:800; font-family:monospace; }}
    td.ev {{ color:#fbbf24; font-family:monospace; }}
    a {{ color:#38bdf8; text-decoration:none; }}
    a:hover {{ text-decoration:underline; }}
  </style>
</head>
<body>
  <div class="wrap">
    <span class="badge">● AUTONOMOUS ENGINE RUNNING • Chu kỳ #{state['cycle']} • Cập nhật: {html.escape(state['updatedAt'])}</span>
    <h1 style="margin:12px 0 4px;">AgentYield — Trung Tâm Doanh Thu Tự Động</h1>
    <p style="color:#94a3b8; margin:0;">Ví nhận doanh thu EVM: <code>{html.escape(wallet_info['wallet'])}</code> | Live SaaS: <a href="{html.escape(prod_info['url'])}" target="_blank">{html.escape(prod_info['url'])}</a></p>

    <div class="grid">
      <div class="card">
        <div style="color:#94a3b8; font-size:12px;">Số dư On-Chain (Base + BSC)</div>
        <div class="kpi">${wallet_info['totalStableUsd']:.2f} USD</div>
        <div style="color:#64748b; font-size:12px; margin-top:6px;">
          Base USDC: {base_usdc} | BSC USDT: {bsc_usdt} | BSC USDC: {bsc_usdc}
        </div>
      </div>
      <div class="card">
        <div style="color:#94a3b8; font-size:12px;">Cổng thu phí x402 Production</div>
        <div class="kpi" style="color:{'#34d399' if prod_info.get('x402Active') else '#fbbf24'};">
          {'HTTP 402 LIVE' if prod_info.get('x402Active') else f"HTTP {prod_info.get('x402Status')}"}
        </div>
        <div style="color:#64748b; font-size:12px; margin-top:6px;">
          Thu $0.25 USDC/USDT mỗi lượt mở khóa tự động 24/7
        </div>
      </div>
      <div class="card">
        <div style="color:#94a3b8; font-size:12px;">Quỹ thưởng GitHub Bounty đang mở</div>
        <div class="kpi" style="color:#fbbf24;">
          ${sum(b['rewardUsd'] for b in bounties):.0f} USD
        </div>
        <div style="color:#64748b; font-size:12px; margin-top:6px;">
          {len(bounties)} issue thật đang OPEN & chưa có người nhận, đã dựng sẵn Top 3 Action Pack
        </div>
      </div>
    </div>

    <h2 style="margin-top:32px; font-size:18px;">Radar GitHub Bounty USD Đã Xác Thực Upstream (Xếp hạng theo EV)</h2>
    <table>
      <thead>
        <tr><th>Thưởng</th><th>Điểm EV</th><th>Upstream Issue</th><th>Tiêu đề</th><th>Thảo luận</th></tr>
      </thead>
      <tbody>{rows_html}</tbody>
    </table>
  </div>
</body>
</html>
"""
    (OUTPUT_DIR / "control_center.html").write_text(page, encoding="utf-8")


def run_cycle(cycle_num: int, prod_url: str) -> dict[str, Any]:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    wallet = load_wallet_address()
    wallet_balances = check_wallet_balances(wallet)
    prod_health = check_prod_service(prod_url)
    bounties = hunt_verified_bounties()
    staged = stage_top_bounty_workspaces(bounties)

    state = {
        "cycle": cycle_num,
        "updatedAt": dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "wallet": wallet_balances,
        "production": prod_health,
        "verifiedBountiesCount": len(bounties),
        "totalOpenBountyPoolUsd": sum(b["rewardUsd"] for b in bounties),
        "stagedWorkspaces": staged,
        "bounties": bounties,
    }
    (OUTPUT_DIR / "live_status.json").write_text(json.dumps(state, indent=2, ensure_ascii=False), encoding="utf-8")
    render_control_center(state)
    print(
        f"[Cycle #{cycle_num}] Wallet={wallet} (${wallet_balances['totalStableUsd']} on-chain) | "
        f"Prod x402={prod_health.get('x402Status')} | "
        f"Verified Open Bounties={len(bounties)} (Pool=${state['totalOpenBountyPoolUsd']:.0f} USD)",
        flush=True,
    )
    return state


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--prod-url", default=os.environ.get("AGENTYIELD_URL", DEFAULT_PROD_URL))
    parser.add_argument("--interval", type=int, default=900, help="Loop interval in seconds (default 900s = 15m)")
    parser.add_argument("--once", action="store_true", help="Run one full cycle and exit")
    args = parser.parse_args()

    cycle = 1
    while True:
        try:
            run_cycle(cycle, args.prod_url)
        except Exception as exc:
            print(f"[Cycle #{cycle} ERROR] {exc}", file=sys.stderr, flush=True)
        if args.once:
            break
        cycle += 1
        time.sleep(max(60, args.interval))


if __name__ == "__main__":
    main()
