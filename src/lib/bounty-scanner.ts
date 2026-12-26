export interface LiveBountyItem {
  id: string;
  title: string;
  rewardUsd: number;
  repo: string;
  issueNumber: number;
  url: string;
  comments: number;
  createdAt: string;
  expectedValueScore: number;
  tags: string[];
}

interface GithubIssueSearchItem {
  id: number;
  number: number;
  title: string;
  html_url: string;
  comments: number;
  created_at: string;
  body?: string | null;
  labels?: { name?: string }[];
}

function parseRewardUsd(text: string): number {
  const matches = [
    ...text.matchAll(/\$\s*([0-9]{1,5}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/g),
    ...text.matchAll(/([0-9]{1,5})\s*(?:USD|USDC|USDT)\b/gi),
  ];
  let best = 0;
  for (const m of matches) {
    const val = parseFloat(m[1].replace(/,/g, ""));
    if (!Number.isNaN(val) && val > best && val <= 25000) {
      best = val;
    }
  }
  return best;
}

function extractUpstreamReference(item: GithubIssueSearchItem): {
  repo: string;
  issueNumber: number;
  url: string;
  cleanTitle: string;
} {
  // Detect mirror aggregators like bounty-plaza that embed "owner/repo#123" in title/body
  const titleRef = item.title.match(/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)#(\d+)/);
  if (titleRef && item.html_url.includes("bounty-plaza")) {
    const upstreamRepo = titleRef[1];
    const upstreamNum = parseInt(titleRef[2], 10);
    const cleaned = item.title
      .replace(/^\[Bounty\]\s*/i, "")
      .replace(/\[BOUNTY\s*\$[0-9,.]+\]\s*/i, "")
      .replace(`${upstreamRepo}#${upstreamNum}`, "")
      .replace(/^\s*[—\-:]+\s*/, "")
      .trim();
    return {
      repo: upstreamRepo,
      issueNumber: upstreamNum,
      url: `https://github.com/${upstreamRepo}/issues/${upstreamNum}`,
      cleanTitle: cleaned || item.title,
    };
  }

  const urlMatch = item.html_url.match(/github\.com\/([^/]+\/[^/]+)\/issues\/(\d+)/);
  return {
    repo: urlMatch ? urlMatch[1] : "github/open-source",
    issueNumber: urlMatch ? parseInt(urlMatch[2], 10) : item.number,
    url: item.html_url,
    cleanTitle: item.title,
  };
}

export async function fetchLivePaidBounties(): Promise<LiveBountyItem[]> {
  const query = encodeURIComponent("label:bounty state:open is:issue");
  const apiUrl = `https://api.github.com/search/issues?q=${query}&sort=created&order=desc&per_page=35`;

  const res = await fetch(apiUrl, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "AgentYield-BountyRadar/1.0",
    },
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    return [];
  }

  const data = (await res.json()) as { items?: GithubIssueSearchItem[] };
  const items = data.items || [];
  const dedup = new Map<string, LiveBountyItem>();

  for (const raw of items) {
    const labelNames = (raw.labels || []).map((l) => (l.name || "").toLowerCase());
    if (labelNames.includes("zero-bounty")) continue;

    const combinedText = `${raw.title} ${labelNames.join(" ")} ${(raw.body || "").slice(0, 600)}`;
    const rewardUsd = parseRewardUsd(combinedText);
    if (rewardUsd < 5) continue;

    const upstream = extractUpstreamReference(raw);
    const key = `${upstream.repo}#${upstream.issueNumber}`;
    if (dedup.has(key)) continue;

    // Expected Value heuristic: higher reward + fewer existing comments = higher EV
    const competitionFactor = 1 / (1 + raw.comments * 0.35);
    const evScore = Math.round(rewardUsd * competitionFactor * 10) / 10;

    dedup.set(key, {
      id: key,
      title: upstream.cleanTitle.slice(0, 120),
      rewardUsd,
      repo: upstream.repo,
      issueNumber: upstream.issueNumber,
      url: upstream.url,
      comments: raw.comments,
      createdAt: raw.created_at,
      expectedValueScore: evScore,
      tags: labelNames.filter((l) => l !== "bounty" && l !== "real").slice(0, 3),
    });
  }

  return Array.from(dedup.values())
    .sort((a, b) => b.expectedValueScore - a.expectedValueScore)
    .slice(0, 12);
}
