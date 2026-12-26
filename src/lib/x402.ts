import { DEFAULT_PAYOUT_ADDRESS, SUPPORTED_CHAINS } from "./config";

export interface X402ChallengeOptions {
  resourceUrl: string;
  description: string;
  priceUsd: string;
  usdcBaseUnits: string; // 6 decimals on Base (e.g. "50000" = $0.05, "250000" = $0.25)
  usdtBscUnits: string; // 18 decimals on BSC
  category: string;
  tags: string[];
  queryParamsExample: Record<string, string>;
}

export function buildX402ChallengeResponse(opts: X402ChallengeOptions) {
  const x402V2Payload = {
    x402Version: 2,
    error: "Payment required",
    resource: {
      url: opts.resourceUrl,
      description: opts.description,
      mimeType: "application/json",
    },
    accepts: [
      {
        scheme: "exact",
        network: SUPPORTED_CHAINS.base.networkId,
        amount: opts.usdcBaseUnits,
        asset: SUPPORTED_CHAINS.base.tokens[0].address,
        payTo: DEFAULT_PAYOUT_ADDRESS,
        maxTimeoutSeconds: 300,
        extra: {
          name: "USD Coin",
          version: "2",
        },
      },
      {
        scheme: "exact",
        network: SUPPORTED_CHAINS.bsc.networkId,
        amount: opts.usdtBscUnits,
        asset: SUPPORTED_CHAINS.bsc.tokens[0].address,
        payTo: DEFAULT_PAYOUT_ADDRESS,
        maxTimeoutSeconds: 300,
        extra: {
          name: "Tether USD",
          version: "1",
        },
      },
    ],
    extensions: {
      bazaar: {
        discoverable: true,
        category: opts.category,
        tags: opts.tags,
        info: {
          input: {
            type: "http",
            queryParams: opts.queryParamsExample,
            method: "GET",
          },
          output: {
            type: "json",
          },
        },
        schema: {
          properties: {
            input: {
              properties: {
                method: {
                  type: "string",
                  enum: ["GET"],
                },
              },
              required: ["method"],
            },
          },
        },
      },
    },
  };

  const base64Header = Buffer.from(JSON.stringify(x402V2Payload), "utf-8").toString("base64");

  const body = {
    ...x402V2Payload,
    priceUsd: opts.priceUsd,
    recipient: DEFAULT_PAYOUT_ADDRESS,
    retryInstructions: {
      queryParams: "?chain=<base|bsc>&txHash=<0x_your_onchain_tx_hash>",
      headers: {
        "X-Payment-Tx": "<0x_your_onchain_tx_hash>",
        "X-Payment-Chain": "base | bsc",
      },
    },
  };

  const headers: Record<string, string> = {
    "payment-required": base64Header,
    "X-Payment-Required": `x402; price=${opts.priceUsd}; currency=USDC; payTo=${DEFAULT_PAYOUT_ADDRESS}`,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "payment-required, X-Payment-Required",
  };

  return { body, headers };
}
