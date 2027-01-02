import React, { useEffect, useState } from "react";
import {
  ensureGiwaSepoliaNetwork,
  getGiwaDeploymentInfo,
  getAvailableEvmProviders,
  createGiwaWalletClient,
  getGiwaLaunchContracts,
  parseEthAmount,
  GIWA_SEPOLIA_CHAIN_ID,
} from "./ammoraClient";
import QuickLaunchForm from "./QuickLaunchForm";
const QUORUM_FACTORY_ADDRESS = "0xD348b34560D4EdE4eA947adCa4DdE16E84BF4E4e";
const QUORUM_BONDING_CURVE_ADDRESS = "0xFc0200C243E1f778FB61A71846b041bf8AdB2741";
const BUY_SELECTOR = "0xa6f2ae3a";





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
const SUPABASE_URL = "https://wssnsokovxjzqdsvxoh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_XIT4MIt45CQdov0yFbJS0Q_cwbURqG3";

const sbHeaders = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  "Content-Type": "application/json",
};

async function syncTokensToSupabase(list) {
  if (!SUPABASE_URL.startsWith("http") || !Array.isArray(list)) return;
  for (const t of list) {
    if (!t?.id) continue;
    await fetch(`${SUPABASE_URL}/rest/v1/tokens`, {
      method: "POST",
      headers: { ...sbHeaders, Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ id: String(t.id), data: t }),
    }).catch(() => {});
  }
}

async function syncTradesToSupabase(tradesMap) {
  if (!SUPABASE_URL.startsWith("http") || !tradesMap) return;
  for (const [tokenKey, arr] of Object.entries(tradesMap)) {
    const last = Array.isArray(arr) ? arr[0] : null;
    if (!last) continue;
    await fetch(`${SUPABASE_URL}/rest/v1/trades`, {
      method: "POST",
      headers: sbHeaders,
      body: JSON.stringify({ token_key: String(tokenKey), data: last }),
    }).catch(() => {});
  }
}
function LaunchpadBackdrop() {
  return (
    <div className="ql-hud-bg" aria-hidden="true">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        style={{ width: "100%", height: "100%" }}
      >
        <defs>
          <radialGradient id="qlHeroGlow" cx="50%" cy="18%" r="45%">
            <stop offset="0%" stopColor="rgba(45, 212, 191, 0.16)" />
            <stop offset="55%" stopColor="rgba(139, 92, 246, 0.06)" />
            <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
          </radialGradient>
        </defs>

        {/* Resplandor ambiental */}
        <rect x="0" y="0" width="1440" height="900" fill="url(#qlHeroGlow)" />

        {/* Anillo HUD superior derecho */}
        <g transform="translate(1230, 175)">
          <circle
            className="ql-hud-ring"
            r="125"
            fill="none"
            stroke="rgba(45, 212, 191, 0.24)"
            strokeWidth="1.5"
            strokeDasharray="14 10 4 10"
          />
          <circle
            className="ql-hud-ring-reverse"
            r="88"
            fill="none"
            stroke="rgba(245, 158, 11, 0.2)"
            strokeWidth="1.2"
            strokeDasharray="8 12"
          />
          <circle className="ql-hud-pulse" r="5" fill="rgba(45, 212, 191, 0.65)" />
        </g>

        {/* HUD secundario inferior izquierdo (balancea la pantalla) */}
        <g transform="translate(185, 735)">
          <circle
            className="ql-hud-ring-reverse"
            r="74"
            fill="none"
            stroke="rgba(45, 212, 191, 0.18)"
            strokeWidth="1.2"
            strokeDasharray="10 12"
          />
          <line x1="-96" y1="0" x2="-52" y2="0" stroke="rgba(45, 212, 191, 0.22)" strokeWidth="1" />
          <line x1="52" y1="0" x2="96" y2="0" stroke="rgba(45, 212, 191, 0.22)" strokeWidth="1" />
          <circle className="ql-hud-pulse" r="4" fill="rgba(245, 158, 11, 0.6)" />
        </g>

        {/* Trazos de telemetría y nodos */}
        <g fill="none" strokeLinecap="round">
          <path d="M 0 260 H 150 L 210 320 H 330" stroke="rgba(45, 212, 191, 0.18)" strokeWidth="1.2" />
          <circle className="ql-hud-pulse" cx="330" cy="320" r="4" fill="rgba(45, 212, 191, 0.65)" />
          <path d="M 1440 620 H 1260 L 1200 560 H 1090" stroke="rgba(245, 158, 11, 0.18)" strokeWidth="1.2" />
          <circle className="ql-hud-pulse" cx="1090" cy="560" r="4" fill="rgba(245, 158, 11, 0.65)" />
        </g>

        {/* Barras tipo gráfica crypto en la esquina inferior derecha */}
        <g transform="translate(1060, 650)">
          <line x1="-10" y1="205" x2="155" y2="205" stroke="rgba(45, 212, 191, 0.25)" strokeWidth="1.2" />
          <rect className="ql-hud-bar" x="0" y="90" width="22" height="110" rx="3" fill="rgba(45, 212, 191, 0.26)" />
          <rect className="ql-hud-bar" x="34" y="60" width="22" height="140" rx="3" fill="rgba(45, 212, 191, 0.32)" style={{ animationDelay: "0.8s" }} />
          <rect className="ql-hud-bar" x="68" y="30" width="22" height="170" rx="3" fill="rgba(245, 158, 11, 0.32)" style={{ animationDelay: "1.6s" }} />
          <rect className="ql-hud-bar" x="102" y="0" width="22" height="200" rx="3" fill="rgba(245, 158, 11, 0.42)" style={{ animationDelay: "2.4s" }} />
        </g>

        {/* Grupo compacto visible en pantallas estrechas (móvil) */}
        <g className="ql-hud-mobile-cluster" transform="translate(720, 460)">
          <circle
            className="ql-hud-ring"
            r="58"
            fill="none"
            stroke="rgba(45, 212, 191, 0.25)"
            strokeWidth="1.4"
            strokeDasharray="9 8"
          />
          <rect className="ql-hud-bar" x="-42" y="10" width="14" height="42" rx="2" fill="rgba(45, 212, 191, 0.35)" />
          <rect className="ql-hud-bar" x="-18" y="-4" width="14" height="56" rx="2" fill="rgba(45, 212, 191, 0.42)" style={{ animationDelay: "0.7s" }} />
          <rect className="ql-hud-bar" x="6" y="-20" width="14" height="72" rx="2" fill="rgba(245, 158, 11, 0.45)" style={{ animationDelay: "1.4s" }} />
        </g>
      </svg>
    </div>
  );
}



export default function App() {
  const [wallet, setWallet] = useState(null);
  const [tab, setTab] = useState("explore");
  const [tokens, setTokens] = useState(() => {
  try {
    const raw = localStorage.getItem("quorum_launched_tokens_v1");
    if (!raw) return INITIAL_TOKENS;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL_TOKENS;

    const cleanSaved = saved
      .filter((t) => t && t.id && t.name)
      .map((t) => ({
        ...t,
        logo: "",
        image:
          typeof t.image === "string" &&
          (t.image.startsWith("data:image/") ||
            t.image.startsWith("https://") ||
            t.image.startsWith("http://")) &&
          t.image.length < 250000
            ? t.image
            : t.emoji || "🪙",
      }));

    const savedIds = new Set(cleanSaved.map((t) => t.id));
    return [...cleanSaved, ...INITIAL_TOKENS.filter((t) => !savedIds.has(t.id))];
  } catch {
    return INITIAL_TOKENS;
  }
});

  const [selectedToken, setSelectedToken] = useState(null);
  const [notice, setNotice] = useState("");
    const [giwaInfo, setGiwaInfo] = useState(null);
    const [walletProvider, setWalletProvider] = useState(null);
  const [walletOptions, setWalletOptions] = useState([]);
  const [lang, setLang] = useState("en");
  const [tradeSide, setTradeSide] = useState("buy");
  const [tradeAmount, setTradeAmount] = useState("0.001");
  const [chartRange, setChartRange] = useState("1h");
  const [recentTradesByToken, setRecentTradesByToken] = useState(() => {
  try {
    const raw = localStorage.getItem("quorum_trades_by_token_v1");
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
});

useEffect(() => {
  try {
    const compact = tokens.slice(0, 50).map((t) => ({
      ...t,
      logo: "",
      image:
        typeof t?.image === "string" && t.image.length > 250000
          ? t?.emoji || "🪙"
          : t?.image,
    }));
    localStorage.setItem("quorum_launched_tokens_v1", JSON.stringify(compact));
            syncTokensToSupabase(compact);
  } catch {
    // Ignorar si el navegador bloquea storage o excede cuota
  }
}, [tokens]);
const getTokenKey = (t) => {
  const raw = t?.id || t?.address || t?.ticker || t?.name || "";
  return String(raw).trim().toLowerCase();
};

useEffect(() => {
  try {
    localStorage.setItem("quorum_trades_by_token_v1", JSON.stringify(recentTradesByToken || {}));
            syncTradesToSupabase(recentTradesByToken);
  } catch {
    // Ignorar si el navegador bloquea storage
  }
}, [recentTradesByToken]);
    useEffect(() => {
    if (!SUPABASE_URL.startsWith("http")) return;
    let alive = true;

    const pullGlobal = async () => {
      try {
        const [rTokens, rTrades] = await Promise.all([
          fetch(`${SUPABASE_URL}/rest/v1/tokens?select=data&order=created_at.desc`, { headers: sbHeaders }),
          fetch(`${SUPABASE_URL}/rest/v1/trades?select=token_key,data&order=id.desc&limit=200`, { headers: sbHeaders }),
        ]);
        if (!alive) return;

        if (rTokens.ok) {
          const rows = await rTokens.json();
          const remoteTokens = rows.map((r) => r.data).filter((t) => t?.id && t?.name);
          if (remoteTokens.length > 0) setTokens(remoteTokens);
        }

        if (rTrades.ok) {
          const rows = await rTrades.json();
          const grouped = {};
          for (const r of rows) {
            const k = String(r.token_key || "");
            if (!k) continue;
            if (!grouped[k]) grouped[k] = [];
            grouped[k].push(r.data);
          }
          if (Object.keys(grouped).length > 0) setRecentTradesByToken(grouped);
        }
      } catch {}
    };

    pullGlobal();
    const timer = setInterval(pullGlobal, 8000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

const renderTokenLogo = (token, size = 44) => {
  const img = token?.image;
  const hasValidImage =
    typeof img === "string" &&
    (img.startsWith("https://") ||
      img.startsWith("http://") ||
      img.startsWith("data:image/")) &&
    img.length < 250000;

  if (hasValidImage) {
    return (
      <img
        src={img}
        alt={token?.ticker || token?.name || "Token"}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          borderRadius: "10px",
          display: "block",
        }}
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    );
  }

  const cleanLabel = String(token?.ticker || token?.name || "Q")
    .replace(/^\$+/, "")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 800,
        fontSize: size <= 36 ? "13px" : "15px",
        letterSpacing: "0.02em",
        color: "#ffffff",
        background: "linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%)",
        borderRadius: "10px",
      }}
    >
      {cleanLabel || "Q"}
    </span>
  );
};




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
                maxWidth: "100%",
          margin: "0 auto",
          padding: "28px 32px 60px",
    },
    grid: {
                display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "16px",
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
     <LaunchpadBackdrop /> 
      <header style={styles.nav}>
        <button
  type="button"
  onClick={() => {
    setTab("explore");
    if (typeof setSelectedToken === "function") setSelectedToken(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }}
  style={{
    ...styles.brand,
    background: "transparent",
    border: "none",
    padding: 0,
    cursor: "pointer",
  }}
>
  <span>❖ QUORUM</span>
  <span style={styles.badge}>Ammora Builder</span>
</button>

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
                      overflow: "hidden",
                    }}
                  >
                                        {renderTokenLogo(t, 48)}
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
       image: nuevoToken.emoji || "🪙",
logo: "",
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
            background: "rgba(5, 6, 18, 0.82)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 50,
            overflowY: "auto",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...styles.card,
              maxWidth: "920px",
              width: "100%",
              padding: "24px",
              background: "linear-gradient(155deg, rgba(28, 16, 56, 0.96), rgba(10, 14, 34, 0.98))",
              border: "1px solid rgba(168, 85, 247, 0.45)",
              boxShadow: "0 28px 80px rgba(0, 0, 0, 0.7), 0 0 36px rgba(34, 211, 238, 0.16)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            {/* Cabecera */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "rgba(168, 85, 247, 0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px" }}>
                  {renderTokenLogo(selectedToken, 44)}

                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "20px", color: "#fff" }}>
                    {selectedToken.name} <span style={{ color: "#22d3ee", fontSize: "14px" }}>${selectedToken.ticker} / WETH</span>
                  </div>
                  <div style={{ fontSize: "12px", color: "#a1a8c2" }}>
                    GIWA Sepolia · Bonding Curve {selectedToken.progress}%
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedToken(null)}
                style={{ ...styles.btnGhost, padding: "8px 14px" }}
              >
                ✕
              </button>
            </div>

            {/* Grid principal: Gráfico + Buy/Sell */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}>
              {/* Columna Izquierda: Gráfico y Métricas */}
              <div style={{ background: "rgba(9, 12, 28, 0.75)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
                  <div>
                    <div style={{ fontSize: "11px", color: "#9aa6b8" }}>Last trade price</div>
                    <div style={{ fontSize: "20px", fontWeight: 700, color: "#ec4899" }}>0.00000042 WETH</div>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    {["1m", "5m", "15m", "1h", "Line"].map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setChartRange(tf)}
                        style={{
                          padding: "4px 9px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                          border: "1px solid rgba(168,85,247,0.35)",
                          background: chartRange === tf ? "linear-gradient(135deg, #a855f7, #22d3ee)" : "transparent",
                          color: chartRange === tf ? "#fff" : "#b8c0d9",
                        }}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Gráfico SVG ligero */}
                <svg viewBox="0 0 360 140" style={{ width: "100%", height: "140px", display: "block", marginBottom: "12px" }}>
                  <defs>
                    <linearGradient id="qGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a855f7" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <path
                    d={
                      chartRange === "1m"
                        ? "M0,115 L45,105 L90,112 L135,88 L180,92 L225,65 L270,74 L315,48 L360,35 L360,140 L0,140 Z"
                        : chartRange === "5m"
                        ? "M0,120 L60,96 L120,104 L180,72 L240,80 L300,45 L360,28 L360,140 L0,140 Z"
                        : "M0,125 L50,110 L100,98 L150,105 L200,78 L250,62 L300,54 L360,22 L360,140 L0,140 Z"
                    }
                    fill="url(#qGrad)"
                  />
                  <path
                    d={
                      chartRange === "1m"
                        ? "M0,115 L45,105 L90,112 L135,88 L180,92 L225,65 L270,74 L315,48 L360,35"
                        : chartRange === "5m"
                        ? "M0,120 L60,96 L120,104 L180,72 L240,80 L300,45 L360,28"
                        : "M0,125 L50,110 L100,98 L150,105 L200,78 L250,62 L300,54 L360,22"
                    }
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                  />
                </svg>

                {/* Métricas */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", fontSize: "12px" }}>
                  <div style={{ background: "rgba(255,255,255,0.04)", padding: "10px", borderRadius: "8px" }}>
                    <div style={{ color: "#9aa6b8" }}>MCap</div>
                    <div style={{ fontWeight: 700, color: "#fff" }}>{selectedToken.mcap}</div>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.04)", padding: "10px", borderRadius: "8px" }}>
                    <div style={{ color: "#9aa6b8" }}>Holders</div>
                    <div style={{ fontWeight: 700, color: "#fff" }}>{selectedToken.holders}</div>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.04)", padding: "10px", borderRadius: "8px" }}>
                    <div style={{ color: "#9aa6b8" }}>Volume WETH</div>
                    {(Array.isArray(recentTradesByToken?.[getTokenKey(selectedToken)])
  ? recentTradesByToken[getTokenKey(selectedToken)].reduce(
      (acc, tr) => acc + (Number(tr?.weth) || 0),
      0
    )
  : 0
).toFixed(4)} WETH
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.04)", padding: "10px", borderRadius: "8px" }}>
                    <div style={{ color: "#9aa6b8" }}>Trades</div>
                    {Array.isArray(recentTradesByToken?.[getTokenKey(selectedToken)])
  ? recentTradesByToken[getTokenKey(selectedToken)].length
  : 0}
                  </div>
                </div>
              </div>

              {/* Columna Derecha: Panel Buy / Sell */}
              <div style={{ background: "rgba(9, 12, 28, 0.75)", border: "1px solid rgba(168,85,247,0.3)", borderRadius: "14px", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "14px" }}>
                <div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "14px" }}>
                    <button
                      type="button"
                      onClick={() => setTradeSide("buy")}
                      style={{
                        padding: "10px",
                        borderRadius: "8px",
                        border: "none",
                        fontWeight: 700,
                        cursor: "pointer",
                        background: tradeSide === "buy" ? "linear-gradient(135deg, #22d3ee, #a855f7)" : "rgba(255,255,255,0.06)",
                        color: "#fff",
                      }}
                    >
                      Buy
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradeSide("sell")}
                      style={{
                        padding: "10px",
                        borderRadius: "8px",
                        border: "none",
                        fontWeight: 700,
                        cursor: "pointer",
                        background: tradeSide === "sell" ? "linear-gradient(135deg, #ec4899, #a855f7)" : "rgba(255,255,255,0.06)",
                        color: "#fff",
                      }}
                    >
                      Sell
                    </button>
                  </div>

                  <div style={{ fontSize: "12px", color: "#9aa6b8", marginBottom: "6px" }}>
                    {tradeSide === "buy" ? "You spend (GIWA ETH)" : `You sell ($${selectedToken.ticker})`}
                  </div>
                  <input
                    type="number"
                    value={tradeAmount}
                    onChange={(e) => setTradeAmount(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid rgba(168,85,247,0.4)",
                      background: "rgba(18, 22, 48, 0.9)",
                      color: "#fff",
                      fontSize: "16px",
                      fontWeight: 700,
                      marginBottom: "10px",
                    }}
                  />

                  <div style={{ display: "flex", gap: "6px", marginBottom: "14px" }}>
                    {["10%", "25%", "50%", "75%", "100%"].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setTradeAmount((parseFloat(pct) * 0.0001).toFixed(4))}
                        style={{
                          flex: 1,
                          padding: "6px 0",
                          borderRadius: "6px",
                          border: "1px solid rgba(255,255,255,0.12)",
                          background: "rgba(255,255,255,0.05)",
                          color: "#d1d5eb",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                      >
                        {pct}
                      </button>
                    ))}
                  </div>

                  <div style={{ fontSize: "12px", color: "#9aa6b8", display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span>Est. receive:</span>
                    <span style={{ color: "#22d3ee", fontWeight: 700 }}>
                      {tradeSide === "buy"
                        ? `${Math.round((parseFloat(tradeAmount || 0) / 0.00000042)).toLocaleString()} $${selectedToken.ticker}`
                        : `${(parseFloat(tradeAmount || 0) * 0.00000042).toFixed(6)} WETH`}
                    </span>
                  </div>
                </div>

                               <button
                  type="button"
                  onClick={async () => {
                    if (!wallet) {
                      connectWallet();
                      return;
                    }
                    try {
                      parseEthAmount(tradeAmount);
                    const provider = walletProvider || window.ethereum;
                  if (!provider) {
                    throw new Error("No se detectó MetaMask / proveedor de billetera.");
                  }
                  let txHash = "";
                      let receipt = null;
                  if (tradeSide === "buy") {
                    const weiValue = parseEthAmount(tradeAmount);
                    const valueHex = "0x" + BigInt(weiValue).toString(16);
                    txHash = await provider.request({
                      method: "eth_sendTransaction",
                      params: [{
                        from: wallet,
                        to: QUORUM_BONDING_CURVE_ADDRESS,
                        value: valueHex,
                        gas: "0x30d40",
                        data: BUY_SELECTOR,
                      }],
                    });
                  } else {
  const weiAmount = parseEthAmount(tradeAmount);
  const amountHex = BigInt(weiAmount).toString(16).padStart(64, "0");
  const SELL_SELECTOR = "0xe4849b32";
  txHash = await provider.request({
    method: "eth_sendTransaction",
    params: [{
      from: wallet,
      to: QUORUM_BONDING_CURVE_ADDRESS,
      gas: "0x30d40",
      data: SELL_SELECTOR + amountHex,
    }],
  });
}

                               if (txHash) {
               
               for (let i = 0; i < 15; i += 1) {
                 receipt = await provider.request({
                   method: "eth_getTransactionReceipt",
                   params: [txHash],
                 });
                 if (receipt) break;
                 await new Promise((r) => setTimeout(r, 1500));
               }
               if (!receipt || receipt.status !== "0x1") {
                 throw new Error(`La transacción ${txHash.slice(0, 10)}... revirtió on-chain.`);
               }
             }
                const blockNumberDec = receipt?.blockNumber
                  ? parseInt(receipt.blockNumber, 16)
                  : null;

                const newRow = {

                        id: Date.now(),
                        side: tradeSide === "buy" ? "Buy" : "Sell",
                        amt: `${tradeAmount} ETH`,
                        weth: Number(tradeAmount || 0).toFixed(4),
                        w: `${wallet.slice(0, 6)}...${wallet.slice(-4)}`,
                                    txHash,
                  blockNumber: blockNumberDec,
                      };
                      setRecentTradesByToken((prev) => ({
                        ...prev,
                        [selectedToken.id]: [newRow, ...(prev[selectedToken.id] || [])],
                      }));

                      setNotice(`Wallet conectada (${wallet.slice(0, 6)}...${wallet.slice(-4)}). Orden ${tradeSide.toUpperCase()} de ${tradeAmount} en ${selectedToken.name} enviada · tx: ${txHash ? txHash.slice(0, 10) + "..." : "sim"}`);
                                        } catch (err) {
                      setNotice(err.message);
                    }
                  }}
                  style={{ ...styles.btnPrimary, width: "100%", padding: "12px" }}
                >
                  {wallet ? `${tradeSide === "buy" ? "Buy" : "Sell"} $${selectedToken.ticker}` : "Connect Wallet"}
                </button>
              </div>
            </div>
                {notice && (
                  <div
                    style={{
                      marginTop: "12px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "rgba(16, 185, 129, 0.14)",
                      border: "1px solid rgba(16, 185, 129, 0.45)",
                      color: "#6ee7b7",
                      fontSize: "13px",
                    }}
                  >
                    {notice}
                  </div>
                )}

            {/* Tabla Recent Trades */}
            <div style={{ marginTop: "18px", background: "rgba(9, 12, 28, 0.75)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "14px", minHeight: "220px", overflowX: "auto", overflowY: "visible" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
  <div style={{ fontWeight: 700, fontSize: "14px", color: "#fff" }}>Recent trades</div>
  <a
    href="https://sepolia-explorer.giwa.io/address/0xFc0200C243E1f778FB61A71846b041bf8AdB2741"
    target="_blank"
    rel="noreferrer"
    style={{ color: "#60a5fa", fontSize: "12px", textDecoration: "none" }}
  >
    Explorer ↗
  </a>
</div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                <thead>
                  <tr style={{ color: "#9aa6b8", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <th style={{ padding: "6px" }}>Side</th>
                    <th style={{ padding: "6px" }}>Amount</th>
                    <th style={{ padding: "6px" }}>WETH</th>
                    <th style={{ padding: "6px" }}>Wallet</th>
                                    <th style={{ padding: "6px" }}>Tx</th>
                  </tr>
                </thead>
                <tbody>
                            {(Array.isArray(recentTradesByToken?.[getTokenKey(selectedToken)])
            ? recentTradesByToken[getTokenKey(selectedToken)]
            : []
          ).map((row, idx) => (


                    <tr key={idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                      <td style={{ padding: "8px 6px", color: row.side === "Buy" ? "#22d3ee" : "#ec4899", fontWeight: 700 }}>{row.side}</td>
                      <td style={{ padding: "8px 6px", color: "#fff" }}>{row.amt}</td>
                      <td style={{ padding: "8px 6px", color: "#d1d5eb" }}>{row.weth}</td>
                      <td style={{ padding: "8px 6px", color: "#9aa6b8" }}>{row.w}</td>
                                        <td style={{ padding: "8px 6px" }}>
                    {row.txHash ? (
                      <a
                        href={`https://sepolia-explorer.giwa.io/tx/${row.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "#60a5fa", textDecoration: "none" }}
                      >
                        {row.blockNumber ? `#${row.blockNumber}` : "Tx ↗"}
                      </a>
                    ) : (
                      <span style={{ color: "#6b7280" }}>—</span>
                    )}
                  </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

          
              <button
                onClick={() => setSelectedToken(null)}
                style={{ background: "none", border: "none", color: "#9aa6b8", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>         
    
          <footer
  style={{
    marginTop: "24px",
    paddingTop: "14px",
    borderTop: "1px solid rgba(255,255,255,0.08)",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    fontSize: "12px",
    color: "#9aa6b8",
  }}
>
  <a
    href="https://ammora.org/builders"
    target="_blank"
    rel="noreferrer"
    style={{ color: "#9aa6b8", textDecoration: "none" }}
  >
    QUORUM · Powered by Ammora SDK 0.4.4
  </a>
  <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
    <a
      href="https://faucet.giwa.io/"
      target="_blank"
      rel="noreferrer"
      style={{ color: "#60a5fa", textDecoration: "none" }}
    >
      Get GIWA ETH ↗
    </a>
    <a
      href="https://docs.ammora.org/guides/launchpad"
      target="_blank"
      rel="noreferrer"
      style={{ color: "#60a5fa", textDecoration: "none" }}
    >
      Docs ↗
    </a>
  </div>
</footer>
</div>
  );
}
