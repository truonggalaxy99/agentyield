import { DEFAULT_PAYOUT_ADDRESS, SUPPORTED_CHAINS } from "./config";

// Keccak256("Transfer(address,address,uint256)")
const ERC20_TRANSFER_TOPIC0 =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export interface VerificationOutcome {
  verified: boolean;
  chain: "base" | "bsc";
  txHash: string;
  payer?: string;
  assetSymbol?: string;
  amountRaw?: string;
  explorerUrl?: string;
  reason?: string;
}

interface RpcLog {
  address: string;
  topics: string[];
  data: string;
}

interface RpcReceipt {
  status: string;
  from: string;
  to: string | null;
  logs: RpcLog[];
}

interface RpcTx {
  from: string;
  to: string | null;
  value: string;
}

async function callJsonRpc<T>(rpcUrls: string[], method: string, params: unknown[]): Promise<T | null> {
  let lastError: Error | null = null;
  for (const rpcUrl of rpcUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const res = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as { result?: T | null; error?: { message?: string } };
      if (payload.error) throw new Error(payload.error.message || "RPC Error");
      return payload.result ?? null;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error("All RPC endpoints failed");
}

function topicToAddress(topicHex: string): string {
  const clean = topicHex.toLowerCase().replace(/^0x/, "");
  if (clean.length !== 64) return "";
  return "0x" + clean.slice(24);
}

export async function verifyOnchainPayment(params: {
  txHash: string;
  chain: "base" | "bsc";
  recipientAddress?: string;
  minUsdCents?: number;
}): Promise<VerificationOutcome> {
  const chainKey = params.chain === "bsc" ? "bsc" : "base";
  const chainCfg = SUPPORTED_CHAINS[chainKey];
  const recipient = (params.recipientAddress || DEFAULT_PAYOUT_ADDRESS).toLowerCase();
  const cents = BigInt(params.minUsdCents ?? 25);

  if (!/^0x[a-fA-F0-9]{64}$/.test(params.txHash.trim())) {
    return {
      verified: false,
      chain: chainKey,
      txHash: params.txHash,
      reason: "Invalid EVM transaction hash format (expected 0x + 64 hex chars).",
    };
  }

  const hash = params.txHash.trim();

  try {
    const [receipt, tx] = await Promise.all([
      callJsonRpc<RpcReceipt>(chainCfg.rpcUrls, "eth_getTransactionReceipt", [hash]),
      callJsonRpc<RpcTx>(chainCfg.rpcUrls, "eth_getTransactionByHash", [hash]),
    ]);

    if (!receipt || !tx) {
      return {
        verified: false,
        chain: chainKey,
        txHash: hash,
        reason: `Transaction not found or not yet confirmed on ${chainCfg.name}.`,
      };
    }

    if (receipt.status !== "0x1") {
      return {
        verified: false,
        chain: chainKey,
        txHash: hash,
        reason: "Transaction reverted on-chain.",
      };
    }

    // 1. Check ERC-20 USDC / USDT Transfer logs to recipient
    for (const log of receipt.logs || []) {
      const matchedToken = chainCfg.tokens.find(
        (t) => t.address.toLowerCase() === (log.address || "").toLowerCase()
      );
      if (!matchedToken) continue;
      if (!log.topics || log.topics.length < 3) continue;
      if (log.topics[0].toLowerCase() !== ERC20_TRANSFER_TOPIC0) continue;

      const fromAddr = topicToAddress(log.topics[1]);
      const toAddr = topicToAddress(log.topics[2]);
      const rawData = log.data && log.data !== "0x" ? log.data : "0x0";
      const amount = BigInt(rawData);

      const requiredTokenUnits = (matchedToken.minUnits * cents) / BigInt(25);
      if (toAddr === recipient && amount >= requiredTokenUnits) {
        return {
          verified: true,
          chain: chainKey,
          txHash: hash,
          payer: fromAddr,
          assetSymbol: matchedToken.symbol,
          amountRaw: amount.toString(),
          explorerUrl: `${chainCfg.explorerTxUrl}${hash}`,
        };
      }
    }

    // 2. Fallback: Native ETH / BNB transfer >= floor
    const nativeValue = tx.value && tx.value !== "0x" ? BigInt(tx.value) : BigInt(0);
    const requiredNativeWei = (chainCfg.minNativeWei * cents) / BigInt(25);
    if (tx.to && tx.to.toLowerCase() === recipient && nativeValue >= requiredNativeWei) {
      return {
        verified: true,
        chain: chainKey,
        txHash: hash,
        payer: tx.from,
        assetSymbol: chainCfg.nativeSymbol,
        amountRaw: nativeValue.toString(),
        explorerUrl: `${chainCfg.explorerTxUrl}${hash}`,
      };
    }

    return {
      verified: false,
      chain: chainKey,
      txHash: hash,
      reason: `No transfer >= $0.25 (${chainCfg.tokens.map((t) => t.symbol).join("/")}/${chainCfg.nativeSymbol}) to ${recipient} found in this transaction.`,
    };
  } catch (err) {
    return {
      verified: false,
      chain: chainKey,
      txHash: hash,
      reason:
        err instanceof Error
          ? `RPC verification error: ${err.message.slice(0, 140)}`
          : "Unable to verify transaction on-chain.",
    };
  }
}
