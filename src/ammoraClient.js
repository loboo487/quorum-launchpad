import {
  giwaSepoliaAutoRouteDeployment,
  giwaSepoliaTokenLockDeployment,
} from "@ammora-protocol/sdk";
import { createPublicClient, createWalletClient, custom, http, parseEther } from "viem";


export const GIWA_SEPOLIA_CHAIN_ID = 91342;
export const GIWA_SEPOLIA_HEX_CHAIN_ID = "0x164ce";

const deployment = giwaSepoliaAutoRouteDeployment;

export function getGiwaDeploymentInfo() {
  return {
    chainId: deployment.chain.id,
    protocolVersion: deployment.contracts.launch.protocolVersion,
    configRegistry: deployment.contracts.launch.configRegistry,
    factory: deployment.contracts.launch.factory,
    tokenLock: giwaSepoliaTokenLockDeployment,
  };
}

const discoveredEip6963Providers = [];

if (typeof window !== "undefined") {
  window.addEventListener("eip6963:announceProvider", (event) => {
    const detail = event?.detail;
    if (!detail?.provider || !detail?.info?.rdns) return;
    const exists = discoveredEip6963Providers.some(
      (item) => item.info.rdns === detail.info.rdns || item.provider === detail.provider
    );
    if (!exists) {
      discoveredEip6963Providers.push(detail);
    }
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));
}

function isEvmProvider(provider) {
  return Boolean(provider && typeof provider.request === "function");
}

export function getAvailableEvmProviders() {
  if (typeof window === "undefined") return [];

  const list = [];
  const seen = new Set();

    const seenKeys = new Set();

  const addProvider = (provider, label, rdns = "") => {
    if (!isEvmProvider(provider) || seen.has(provider)) return;
    const normKey = (rdns || label).trim().toLowerCase();
    if (seenKeys.has(normKey)) return;
    seen.add(provider);
    seenKeys.add(normKey);
    list.push({ provider, label, rdns });
  };


  for (const entry of discoveredEip6963Providers) {
    addProvider(entry.provider, entry.info.name || "Wallet EVM", entry.info.rdns || "");
  }

  const injectedList = Array.isArray(window.ethereum?.providers)
    ? window.ethereum.providers
    : [];

  for (const prov of injectedList) {
    const label = prov?.isRabby
      ? "Rabby Wallet"
      : prov?.isMetaMask
        ? "MetaMask"
        : prov?.isOkxWallet || prov?.isOKExWallet
          ? "OKX Wallet"
          : prov?.isBitKeep || prov?.isBitgetWallet
            ? "Bitget Wallet"
            : "Injected EVM";
    addProvider(prov, label);
  }

  if (window.ethereum) {
    const label = window.ethereum?.isRabby
      ? "Rabby Wallet"
      : window.ethereum?.isMetaMask
        ? "MetaMask"
        : window.ethereum?.isOkxWallet || window.ethereum?.isOKExWallet
          ? "OKX Wallet"
          : "Browser Wallet";
    addProvider(window.ethereum, label);
  }

  const priority = (item) => {
    const key = `${item.label} ${item.rdns}`.toLowerCase();
    if (key.includes("rabby")) return 0;
    if (key.includes("metamask")) return 1;
    if (key.includes("okx")) return 2;
    if (key.includes("bitget")) return 3;
    return 10;
  };

  return list.sort((a, b) => priority(a) - priority(b));
}

const GIWA_SEPOLIA_FALLBACK_RPC = [
  "https://sepolia-rpc.giwa.io",
];

function normalizeChainIdHex(chainId) {
  if (typeof chainId === "number") {
    return `0x${chainId.toString(16)}`.toLowerCase();
  }
  if (typeof chainId !== "string") return "";
  const clean = chainId.trim().toLowerCase();
  if (clean.startsWith("0x")) return clean;
  const parsed = Number(clean);
  return Number.isFinite(parsed) ? `0x${parsed.toString(16)}` : clean;
}

export async function ensureGiwaSepoliaNetwork(provider = null) {
  const target = isEvmProvider(provider)
    ? provider
    : getAvailableEvmProviders()[0]?.provider;

  if (!target) {
    throw new Error("No se detectó una wallet EVM compatible en el navegador.");
  }

  const targetHex = "0x164ce"; // 91342
  const currentChainId = normalizeChainIdHex(
    await target.request({ method: "eth_chainId" })
  );
  if (currentChainId === targetHex) {
    return true;
  }

  try {
    await target.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: targetHex }],
    });
    return true;
  } catch (err) {
    const code = err?.code ?? err?.data?.originalError?.code;
    const afterSwitchChainId = normalizeChainIdHex(
      await target.request({ method: "eth_chainId" }).catch(() => "")
    );
    if (afterSwitchChainId === targetHex) {
      return true;
    }

    if (code === 4902 || code === -32603 || !code || err?.code === 400) {
  try {
    await target.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: targetHex,
          chainName: "GIWA Sepolia",
          nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
          rpcUrls: ["https://sepolia-rpc.giwa.io"],
          blockExplorerUrls: ["https://sepolia-explorer.giwa.io"],
        },
      ],
    });
  } catch (_err) {
    // Si ya existe en MetaMask, dejamos que siga la verificación de red abajo
  }
}


      const verifiedChainId = normalizeChainIdHex(
        await target.request({ method: "eth_chainId" }).catch(() => "")
      );
      if (verifiedChainId === targetHex) {
        return true;
      }
    }

    throw new Error("Cambia tu wallet a GIWA Sepolia (Chain ID 91342) para continuar.");
  }


const GIWA_SEPOLIA_RPC_URL = "https://sepolia-rpc.giwa.io";

export const giwaSepoliaChain = {
  id: GIWA_SEPOLIA_CHAIN_ID,
  name: "GIWA Sepolia",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: [GIWA_SEPOLIA_RPC_URL] },
    public: { http: [GIWA_SEPOLIA_RPC_URL] },
  },
  blockExplorers: {
    default: { name: "GIWA Sepolia Explorer", url: "https://sepolia-explorer.giwa.io" },
  },
  testnet: true,
};

export const giwaPublicClient = createPublicClient({
  chain: giwaSepoliaChain,
  transport: http(GIWA_SEPOLIA_RPC_URL),
});

export function createGiwaWalletClient(provider) {
  if (!provider || typeof provider.request !== "function") {
    throw new Error("No hay un proveedor EVM activo para firmar.");
  }
  return createWalletClient({
    chain: giwaSepoliaChain,
    transport: custom(provider),
  });
}


export function parseEthAmount(amount) {
  const clean = String(amount ?? "").trim();
  if (!clean || Number(clean) <= 0) {
    throw new Error("Ingresa un monto mayor que 0.");
  }
  return parseEther(clean);
}

export function getGiwaLaunchContracts() {
  const info = getGiwaDeploymentInfo();
  return {
    factory: info.factory,
    configRegistry: info.configRegistry,
    tokenLock: info.tokenLock,
    protocolVersion: info.protocolVersion,
  };
}
