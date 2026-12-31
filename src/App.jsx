import React, { useEffect, useState } from "react";
import {
  ensureGiwaSepoliaNetwork,
  getGiwaDeploymentInfo,
  getAvailableEvmProviders,
  createGiwaWalletClient,
  getGiwaLaunchContracts,
  GIWA_SEPOLIA_CHAIN_ID,
} from "./ammoraClient";
import QuickLaunchForm from "./QuickLaunchForm";
const QUORUM_FACTORY_ADDRESS = "0xD348b34560D4EdE4eA947adCa4DdE16E84BF4E4e";



const INITIAL_TOKENS = [
  {
    id: 1,
    name: "Spicy Noodle",
    ticker: "NOODLE",
    desc: "El primer meme picante lanzado en QUORUM sobre Ammora.",
    mcap: "18.4 WETH",
    progress: 72,
    holders: 148,
    image: "🍜",
  },
  {
    id: 2,
    name: "Zapper",
    ticker: "ZAP",
    desc: "Velocidad pura en testnet. Sin frenos, solo comunidad.",
    mcap: "9.2 WETH",
    progress: 41,
    holders: 83,
    image: "⚡",
  },
  {
    id: 3,
    name: "Quorum Cat",
    ticker: "QCAT",
    desc: "La mascota oficial de los builders de QUORUM.",
    mcap: "24.8 WETH",
    progress: 94,
    holders: 215,
    image: "🐱",
  },
];

export default function App() {
  const [wallet, setWallet] = useState(null);
  const [tab, setTab] = useState("explore");
  const [tokens, setTokens] = useState(INITIAL_TOKENS);
  const [selectedToken, setSelectedToken] = useState(null);
  const [notice, setNotice] = useState("");
    const [giwaInfo, setGiwaInfo] = useState(null);
    const [walletProvider, setWalletProvider] = useState(null);
  const [walletOptions, setWalletOptions] = useState([]);
  const [lang, setLang] = useState("en");



  // Form states
  const [name, setName] = useState("");
  const [ticker, setTicker] = useState("");
  const [desc, setDesc] = useState("");
  const [emoji, setEmoji] = useState("🚀");

       const connectWallet = async (preferredProvider = null) => {
    const rawCandidate =
      preferredProvider && typeof preferredProvider.request === "function"
        ? preferredProvider
        : preferredProvider?.provider;

    const providers = getAvailableEvmProviders();
    setWalletOptions(providers);

    const selectedProvider =
      rawCandidate && typeof rawCandidate.request === "function"
        ? rawCandidate
        : providers[0]?.provider;

    if (!selectedProvider || typeof selectedProvider.request !== "function") {
      setNotice("El proveedor seleccionado no soporta eth_requestAccounts.");
      return;
    }


         try {
        const accounts = await selectedProvider.request({
          method: "eth_requestAccounts",
        });
        const connectedAddress = accounts?.[0];
        if (!connectedAddress) return;

        setWalletProvider(selectedProvider);
        setWallet(connectedAddress);

        try {
          await ensureGiwaSepoliaNetwork(selectedProvider);
          const info = getGiwaDeploymentInfo();
          setGiwaInfo(info);
          setNotice(`Conectado en GIWA Sepolia (${GIWA_SEPOLIA_CHAIN_ID}).`);
        } catch (netErr) {
          setGiwaInfo(getGiwaDeploymentInfo());
          setNotice(
            netErr?.message ||
              "Wallet conectada, pero cambia manualmente a GIWA Sepolia (91342)."
          );
        }
      } catch (err) {
        setNotice(err?.message || "Conexión cancelada o red no compatible.");
      }
  };

  const disconnectWallet = () => {
    setWallet(null);
    setWalletProvider(null);
    setGiwaInfo(null);
    setNotice("Wallet desconectada de la vista.");
  };

 useEffect(() => {
   if (!walletProvider?.on) return;

   const handleAccountsChanged = (accs) => {
     setWallet(accs?.[0] || null);
   };
   const handleChainChanged = () => {
     setGiwaInfo(getGiwaDeploymentInfo());
   };

   walletProvider.on("accountsChanged", handleAccountsChanged);
   walletProvider.on("chainChanged", handleChainChanged);

   return () => {
     walletProvider.removeListener?.("accountsChanged", handleAccountsChanged);
     walletProvider.removeListener?.("chainChanged", handleChainChanged);
   };
 }, [walletProvider]);


  const shortAddr = (addr) =>
    addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";

  const handleLaunch = (e) => {
    e.preventDefault();
    if (!name.trim() || !ticker.trim()) {
      setNotice("Por favor completa el nombre y el ticker del token.");
      return;
    }
    const newToken = {
      id: Date.now(),
      name: name.trim(),
      ticker: ticker.trim().toUpperCase(),
      desc: desc.trim() || "Nuevo token lanzado en QUORUM Launchpad.",
      mcap: "0.1 WETH",
      progress: 5,
      holders: 1,
      image: emoji || "🚀",
    };
    setTokens([newToken, ...tokens]);
    setName("");
    setTicker("");
    setDesc("");
    setTab("explore");
    setNotice(`¡Token $${newToken.ticker} creado en la interfaz de QUORUM!`);
  };
  const handleTrade = async (token, side) => {
    if (!token) return;

    if (!wallet || !walletProvider) {
      await connectWallet();
      return;
    }

    try {
      await ensureGiwaSepoliaNetwork(walletProvider);

      const tokenAddress =
        token.address || token.tokenAddress || token.contractAddress;
      if (!tokenAddress) {
        setNotice(
          `Simulación: orden de ${side === "buy" ? "compra" : "venta"} para $${token.ticker} (sin contrato on-chain aún).`
        );
        setSelectedToken(null);
        return;
      }

      const walletClient = createGiwaWalletClient(walletProvider);
      const { factory } = getGiwaLaunchContracts();

      setNotice(
        `Listo para ${side === "buy" ? "comprar" : "vender"} $${token.ticker} en GIWA Sepolia (factory ${shortAddr(factory)}). Falta el ABI/método del contrato.`
      );
      setSelectedToken(null);
    } catch (err) {
      setNotice(err?.message || "No se pudo preparar la orden en GIWA Sepolia.");
    }
  };

  const styles = {
    page: {
      minHeight: "100vh",
          background: "radial-gradient(circle at 80% 0%, rgba(0, 255, 163, 0.14), transparent 45%), radial-gradient(circle at 15% 85%, rgba(0, 210, 255, 0.10), transparent 50%), #070b10",

      color: "#e6edf3",
      fontFamily:
        "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    },
    nav: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "16px 28px",
      borderBottom: "1px solid #1e2631",
        background: "rgba(14, 19, 26, 0.78)",
      position: "sticky",
      top: 0,
      zIndex: 10,
        backdropFilter: "blur(12px)",

    },
    brand: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      fontWeight: 800,
      fontSize: "20px",
      letterSpacing: "1px",
    },
    badge: {
      fontSize: "11px",
      background: "rgba(0, 255, 163, 0.12)",
      color: "#00ffa3",
      border: "1px solid rgba(0, 255, 163, 0.3)",
      padding: "2px 8px",
      borderRadius: "999px",
      fontWeight: 600,
    },
    btnPrimary: {
        background: "linear-gradient(135deg, #a855f7, #ec4899 55%, #22d3ee)",
        color: "#ffffff",
      border: "none",
      padding: "10px 18px",
      borderRadius: "10px",
      fontWeight: 700,
      cursor: "pointer",
      fontSize: "14px",
      boxShadow: "0 0 18px rgba(0, 255, 163, 0.28)",
    },
    btnGhost: {
      background: "#161d27",
      color: "#e6edf3",
      border: "1px solid #263040",
      padding: "10px 16px",
      borderRadius: "10px",
      fontWeight: 600,
      cursor: "pointer",
      fontSize: "14px",
    },
    container: {
      maxWidth: "1080px",
      margin: "0 auto",
      padding: "32px 20px 60px",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
      gap: "18px",
      marginTop: "20px",
    },
    card: {
       background: "rgba(17, 23, 34, 0.76)",
       border: "1px solid rgba(0, 255, 163, 0.18)",
      borderRadius: "14px",
       boxShadow: "0 14px 34px rgba(0, 0, 0, 0.45)",
 backdropFilter: "blur(10px)",
      padding: "18px",
      display: "flex",
      flexDirection: "column",
      gap: "12px",
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      background: "#0b1017",
      border: "1px solid #263040",
      borderRadius: "10px",
      padding: "12px 14px",
      color: "#e6edf3",
      fontSize: "14px",
      outline: "none",
    },
  };
      const t = lang === "en"
    ? {
        explore: "Explore",
        launch: "+ Launch Token",
        walletTitle: wallet ? "Click to disconnect" : "Connect wallet",
        heroTitlePrefix: "Launch memecoins in seconds with",
        heroSubtitle: "Community testnet launchpad for the Ammora ecosystem. Create a token, track its bonding curve, and grow your community.",
        viewTrade: "View / Trade",
        tokenDesc: {
          NOODLE: "The first spicy meme launched on QUORUM over Ammora.",
          ZAP: "Pure testnet speed. No brakes, just community.",
          QCAT: "The official mascot of QUORUM builders.",
        },
      }
    : {
        explore: "Explorar",
        launch: "+ Lanzar Token",
        walletTitle: wallet ? "Clic para desconectar" : "Conectar wallet",
        heroTitlePrefix: "Lanza memecoins en segundos con",
        heroSubtitle: "Launchpad comunitario en fase testnet para el ecosistema Ammora. Crea un token, sigue su curva de bonding y comparte tu comunidad.",
        viewTrade: "Ver / Trade",
        tokenDesc: {
          NOODLE: "El primer meme picante lanzado en QUORUM sobre Ammora.",
          ZAP: "Velocidad pura en testnet. Sin frenos, solo comunidad.",
          QCAT: "La mascota oficial de los builders de QUORUM.",
        },
      };



  return (
    <div style={styles.page}>
      <header style={styles.nav}>
        <div style={styles.brand}>
          <span>◈ QUORUM</span>
          <span style={styles.badge}>Ammora Builder</span>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button
            style={tab === "explore" ? styles.btnPrimary : styles.btnGhost}
            onClick={() => setTab("explore")}
          >
                  {t.explore}

          </button>
          <button
            style={tab === "launch" ? styles.btnPrimary : styles.btnGhost}
            onClick={() => setTab("launch")}
          >
            {t.launch}
          </button>
                <button
        type="button"
        style={styles.btnGhost}
        onClick={() => setLang((prev) => (prev === "en" ? "es" : "en"))}
      >
        {lang === "en" ? "ES" : "EN"}
      </button>

                    <button
            style={styles.btnGhost}
            onClick={wallet ? disconnectWallet : connectWallet}
                  title={t.walletTitle}


          >
            {wallet ? `${shortAddr(wallet)} ✕` : "Connect Wallet"}
          </button>

        </div>
      </header>
            <style>{`
        .quorum-3d-grid {
          perspective: 1200px;
        }
        .quorum-3d-card {
          position: relative;
          transform-style: preserve-3d;
          transition: transform 180ms ease-out, box-shadow 220ms ease, border-color 220ms ease;
          background: linear-gradient(155deg, rgba(36, 20, 68, 0.86), rgba(13, 18, 42, 0.92)) !important;
          border: 1px solid rgba(168, 85, 247, 0.35) !important;
          box-shadow: 0 18px 40px rgba(5, 8, 24, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
          overflow: hidden;
        }
        .quorum-3d-card::before {
          content: "";
          position: absolute;
          inset: -1px;
          background: radial-gradient(380px circle at var(--mx, 50%) var(--my, 0%), rgba(34, 211, 238, 0.24), rgba(236, 72, 153, 0.14) 42%, transparent 70%);
          pointer-events: none;
        }
        .quorum-3d-card:hover {
          border-color: rgba(34, 211, 238, 0.7) !important;
          box-shadow: 0 28px 60px rgba(139, 92, 246, 0.28), 0 0 28px rgba(34, 211, 238, 0.18) !important;
        }
      `}</style>

            {giwaInfo && (
        <div style={{ fontSize: "12px", opacity: 0.85, marginBottom: "16px", textAlign: "center" }}>
          Red: GIWA Sepolia ({giwaInfo.chainId}) · Protocolo v{giwaInfo.protocolVersion} ·
          Factory: {shortAddr(giwaInfo.factory)}
        </div>
      )}
          {walletOptions.length > 1 && !wallet && (
        <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginBottom: "12px", flexWrap: "wrap" }}>
          {walletOptions.map((item, idx) => (
            <button
              key={`${item.label}-${idx}`}
              type="button"
              style={styles.btnGhost}
              onClick={() => connectWallet(item.provider)}
            >
              Usar {item.label}
            </button>
          ))}
        </div>
      )}



      <main style={styles.container}>
        <section style={{ marginBottom: "28px" }}>
          <h1 style={{ fontSize: "34px", margin: "0 0 8px" }}>
            {t.heroTitlePrefix}{" "}
            <span style={{ color: "#00ffa3" }}>QUORUM</span>
          </h1>
          <p style={{ color: "#8b98a9", margin: 0, fontSize: "15px" }}>
           {t.heroSubtitle}
          </p>
        </section>

        {notice && (
          <div
            style={{
              background: "rgba(0, 255, 163, 0.1)",
              border: "1px solid rgba(0, 255, 163, 0.35)",
              color: "#00ffa3",
              padding: "12px 16px",
              borderRadius: "10px",
              marginBottom: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "14px",
            }}
          >
            <span>{notice}</span>
            <button
              onClick={() => setNotice("")}
              style={{
                background: "none",
                border: "none",
                color: "#00ffa3",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              ✕
            </button>
          </div>
        )}

        {tab === "explore" && (
          <div style={styles.grid} className="quorum-3d-grid">
            {tokens.map((t) => (
                    <div
        key={t.id}
        style={styles.card}
        className="quorum-3d-card"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          const rx = (0.5 - y) * 14;
          const ry = (x - 0.5) * 16;
          e.currentTarget.style.setProperty("--mx", `${x * 100}%`);
          e.currentTarget.style.setProperty("--my", `${y * 100}%`);
          e.currentTarget.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "rotateX(0deg) rotateY(0deg) translateY(0px)";
        }}
      >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      background: "#1a2433",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "24px",
                    }}
                  >
                    {t.image}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "17px" }}>
                      {t.name}
                    </div>
                    <div style={{ color: "#00ffa3", fontSize: "13px", fontWeight: 600 }}>
                      ${t.ticker}
                    </div>
                  </div>
                </div>

                <p style={{ color: "#9aa6b8", fontSize: "13.5px", margin: 0, lineHeight: 1.45 }}>
                  {lang === "en"
  ? {
      NOODLE: "The first spicy meme launched on QUORUM over Ammora.",
      ZAP: "Pure testnet speed. No brakes, just community.",
      QCAT: "The official mascot of QUORUM builders.",
    }[t.ticker] ?? t.desc
  : t.desc}

                </p>

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      color: "#8b98a9",
                      marginBottom: "6px",
                    }}
                  >
                    <span>Bonding Curve</span>
                    <span style={{ color: "#e6edf3", fontWeight: 600 }}>
                      {t.progress}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: "8px",
                      background: "#1b2533",
                      borderRadius: "999px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${t.progress}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #00ffa3, #00b8ff)",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "12.5px",
                    color: "#8b98a9",
                    paddingTop: "4px",
                  }}
                >
                  <span>MCap: <strong style={{ color: "#e6edf3" }}>{t.mcap}</strong></span>
                  <span>Holders: <strong style={{ color: "#e6edf3" }}>{t.holders}</strong></span>
                </div>

                <button
                  style={styles.btnGhost}
                  onClick={() => setSelectedToken(t)}
                >
                  {lang === "en" ? "View / Trade" : "Ver / Trade"}

                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "launch" && (
          
            <QuickLaunchForm
              factoryAddress={QUORUM_FACTORY_ADDRESS}

  onCreateToken={(nuevoToken) => {
    setTokens((prev) => [
      {
        id: Date.now(),
        name: nuevoToken.name,
        ticker: nuevoToken.ticker,
        desc: nuevoToken.description,
        mcap: `$${Number(nuevoToken.fdv || 0).toLocaleString()} USD`,
        progress: 0,
        holders: 1,
        image: nuevoToken.logo || nuevoToken.emoji,
        logo: nuevoToken.logo,
        emoji: nuevoToken.emoji,
        category: nuevoToken.category,
        maxSupply: nuevoToken.maxSupply,
        fdv: nuevoToken.fdv,
        price: nuevoToken.price,
      },
      ...prev,
    ]);
  }}
       
        />
      )}
      </main>

      {selectedToken && (
        <div
          onClick={() => setSelectedToken(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 50,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ ...styles.card, maxWidth: "420px", width: "100%", padding: "24px" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>
                {selectedToken.image} {selectedToken.name} (${selectedToken.ticker})
              </h3>
              <button
                onClick={() => setSelectedToken(null)}
                style={{ background: "none", border: "none", color: "#9aa6b8", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>
            <p style={{ color: "#9aa6b8", fontSize: "14px", margin: 0 }}>
              {selectedToken.desc}
            </p>
            <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
              <button
  style={{ ...styles.btnPrimary, flex: 1 }}
  onClick={() => handleTrade(selectedToken, "buy")}
>
  Comprar
</button>
<button
  style={{ ...styles.btnGhost, flex: 1 }}
  onClick={() => handleTrade(selectedToken, "sell")}
>
  Vender
</button>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
