import {
  giwaSepoliaAutoRouteDeployment,
  giwaSepoliaTokenLockDeployment,
} from "@ammora-protocol/sdk";

export const GIWA_SEPOLIA_CHAIN_ID = 91342;
export const GIWA_SEPOLIA_HEX_CHAIN_ID = "0x164ee"; // 91342 en hexadecimal

export function getGiwaDeploymentInfo() {
  const deployment = giwaSepoliaAutoRouteDeployment;

  if (deployment.chain.id !== GIWA_SEPOLIA_CHAIN_ID) {
    throw new Error("Se requiere la red GIWA Sepolia (Chain ID 91342).");
  }

  return {
    chainId: deployment.chain.id,
    protocolVersion: deployment.contracts.launch.protocolVersion,
    configRegistry: deployment.contracts.launch.configRegistry,
    factory: deployment.contracts.launch.factory,
    tokenLock: giwaSepoliaTokenLockDeployment,
  };
}

export async function ensureGiwaSepoliaNetwork() {
  if (!window.ethereum) {
    throw new Error("No se detectó una wallet EVM en el navegador.");
  }

  const currentChainId = await window.ethereum.request({ method: "eth_chainId" });
  if (currentChainId?.toLowerCase() === GIWA_SEPOLIA_HEX_CHAIN_ID) {
    return true;
  }

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: GIWA_SEPOLIA_HEX_CHAIN_ID }],
    });
    return true;
  } catch (err) {
    // 4902 = la red aún no está agregada en la wallet
    if (err?.code === 4902) {
      const chain = giwaSepoliaAutoRouteDeployment.chain;
      const rpcUrl = chain.rpcUrls?.default?.http?.[0];
      const blockExplorer = chain.blockExplorers?.default?.url;

      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: GIWA_SEPOLIA_HEX_CHAIN_ID,
            chainName: chain.name || "GIWA Sepolia",
            nativeCurrency: chain.nativeCurrency || {
              name: "Ether",
              symbol: "ETH",
              decimals: 18,
            },
            rpcUrls: rpcUrl ? [rpcUrl] : [],
            blockExplorerUrls: blockExplorer ? [blockExplorer] : [],
          },
        ],
      });
      return true;
    }

    throw new Error("Cambia tu wallet a GIWA Sepolia (Chain ID 91342) para continuar.");
  }
}

