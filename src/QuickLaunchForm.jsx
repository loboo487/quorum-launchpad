import { useMemo, useState } from "react";

const TEMPLATES = [
  {
    id: "MEME",
    title: "Meme",
    icon: "✨",
    desc: "A community token: a small owner share, the rest to stakers. No buybacks, no governance.",
    bullets: [
      "Bonding-curve launch, trading opens at your price.",
      "10% to you, the owner, vested over 12 months.",
      "Liquidity: 0.1%, sized by the curve from your price and supply.",
      "The rest (89.7%) as community rewards, released evenly over 4 years to stakers. Staking is on.",
      "No buybacks, no burns.",
      "1% creator fee on bonding-curve trades. After graduation you receive the pool's trading fees instead (a fixed 0.30%).",
      "You are the single owner. No DAO, no governance.",
    ],
    footerNote:
      "0.2% of supply is the launch fee. Everything above stays editable, and there is more you can customize than this shows: a presale, more allocations, buybacks and burns, staking rules, a multisig or DAO.",
  },
  {
    id: "GAMING",
    title: "Gaming",
    icon: "🏆",
    desc: "Long lockups, an airdrop for players, and staking with player rewards to claim.",
    bullets: [
      "Bonding-curve launch with player airdrop allocation.",
      "Vested creator & studio share with anti-dump lockups.",
      "Staking pool funded by game/trading activity.",
    ],
    footerNote: "0.2% of supply is the launch fee. Every value stays editable before launch.",
  },
  {
    id: "DAO",
    title: "DAO",
    icon: "🏛️",
    desc: "Staking with rewards, a community airdrop and holder governance: stakers vote and the DAO owns the launch.",
    bullets: [
      "Governance-first launch with community treasury.",
      "Holder voting on parameters and upgrades.",
      "Transparent fee split between treasury and stakers.",
    ],
    footerNote: "0.2% of supply is the launch fee. Every value stays editable before launch.",
  },
  {
    id: "DEFI",
    title: "DeFi",
    icon: "🔥",
    desc: "Buybacks and burns funded by trading fees, long lockups and a treasury. No staking.",
    bullets: [
      "Fee-driven buyback & burn mechanics.",
      "Deep liquidity target and locked LP.",
      "Treasury reserve for protocol incentives.",
    ],
    footerNote: "0.2% of supply is the launch fee. Every value stays editable before launch.",
  },
];

const parseNum = (v) => {
  const cleaned = String(v ?? "").replace(/,/g, "").trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
};

const formatCommas = (n) => {
  if (!Number.isFinite(n)) return "0";
  return Math.round(n).toLocaleString("en-US");
};

export default function QuickLaunchForm({ onCreateToken, onSuccess, onClose }) {
  const [step, setStep] = useState("pick"); // "pick" | "form"
  const [selectedId, setSelectedId] = useState("MEME");

  const [name, setName] = useState("SPICY");
  const [ticker, setTicker] = useState("SPICY");
  const [emoji, setEmoji] = useState("🌶️");
  const [logo, setLogo] = useState("");

  const [maxSupplyText, setMaxSupplyText] = useState("1,000,000,000");
  const [mode, setMode] = useState("price"); // "price" | "fdv"
  const [metricText, setMetricText] = useState("0.1");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const tpl = useMemo(
    () => TEMPLATES.find((t) => t.id === selectedId) || TEMPLATES[0],
    [selectedId]
  );

  const { supply, price, fdv } = useMemo(() => {
    const s = Math.max(0, parseNum(maxSupplyText));
    const m = Math.max(0, parseNum(metricText));
    if (mode === "price") {
      return { supply: s, price: m, fdv: s * m };
    }
    return { supply: s, price: s > 0 ? m / s : 0, fdv: m };
  }, [maxSupplyText, metricText, mode]);

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    if (nextMode === "fdv") {
      setMetricText(fdv ? String(Math.round(fdv)) : "0");
    } else {
      setMetricText(price ? String(Number(price.toFixed(6))) : "0");
    }
    setMode(nextMode);
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Usa una imagen de menos de 2 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => setLogo(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanTicker = ticker.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (!cleanName || !cleanTicker) {
      setError("Completa Name y Ticker.");
      return;
    }
    setError("");

    onCreateToken?.({
      name: cleanName,
      ticker: cleanTicker,
      category: tpl.id,
      emoji: emoji.trim() || "🪙",
      logo: logo || "",
      maxSupply: supply || 1_000_000_000,
      price,
      fdv,
      description: description.trim() || tpl.desc,
    });
    onSuccess?.();
  };

  return (
    <div style={s.shell}>
      <div style={s.topRainbow} />
      <div style={s.card}>
        <div style={s.header}>
          <div style={s.titleGroup}>
            <span style={s.boltBadge}>{step === "pick" ? "⚡" : tpl.icon}</span>
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px", flexWrap: "wrap" }}>
                <h2 style={s.title}>Quick launch</h2>
                {step === "form" && (
                  <span style={s.tplTag}>· {tpl.title} template</span>
                )}
              </div>
            </div>
          </div>
          {onClose && (
            <button type="button" onClick={onClose} style={s.closeBtn} aria-label="Cerrar">
              ✕
            </button>
          )}
        </div>

        <p style={s.lead}>
          {step === "pick"
            ? "What kind of token is it? Each one pre-fills the whole design from its own template. Nothing is locked: every value stays editable before you simulate or launch."
            : `Four answers and the design is pre-filled from the ${tpl.title} template. You land on its launch section, and nothing is locked: go back to change or simulate anything before launching.`}
        </p>

        {step === "pick" ? (
          <>
            <div style={s.tplList}>
              {TEMPLATES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setStep("form");
                  }}
                  style={s.tplCard}
                >
                  <span style={s.tplIcon}>{item.icon}</span>
                  <div style={{ flex: 1, textAlign: "left" }}>
                    <div style={s.tplTitle}>{item.title}</div>
                    <div style={s.tplDesc}>{item.desc}</div>
                  </div>
                  <span style={s.arrow}>→</span>
                </button>
              ))}
            </div>
            <div style={s.footerBar}>
              <button type="button" onClick={() => onClose?.()} style={s.textAction}>
                Back
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit} style={s.form}>
            <div style={s.logoIdentityRow}>
              <div style={s.logoCol}>
                <span style={s.label}>Logo</span>
                <div style={s.logoBox}>
                  {logo ? (
                    <>
                      <img src={logo} alt="Logo" style={s.logoImg} />
                      <button
                        type="button"
                        onClick={() => setLogo("")}
                        style={s.removeLogoBtn}
                        title="Quitar logo"
                      >
                        ✕
                      </button>
                    </>
                  ) : (
                    <label style={s.logoUploadLabel}>
                      <span style={{ fontSize: "28px" }}>{emoji || "🪙"}</span>
                      <span style={{ fontSize: "11px", color: "#9ca3af" }}>Subir</span>
                      <input type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
                    </label>
                  )}
                </div>
              </div>

              <div style={{ flex: 1, display: "grid", gap: "12px" }}>
                <label style={s.field}>
                  <span style={s.label}>
                    Name <span style={s.req}>*</span>
                  </span>
                  <input
                    style={s.input}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="SPICY"
                  />
                </label>

                <label style={s.field}>
                  <span style={s.label}>
                    Ticker <span style={s.req}>*</span>
                  </span>
                  <input
                    style={{ ...s.input, maxWidth: "180px" }}
                    value={ticker}
                    maxLength={6}
                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                    placeholder="SPICY"
                  />
                  <span style={s.hint}>Letters and numbers, up to 6.</span>
                </label>
              </div>
            </div>

            <label style={s.field}>
              <span style={s.label}>
                Max supply <span style={s.req}>*</span>
              </span>
              <input
                style={s.input}
                value={maxSupplyText}
                onChange={(e) => setMaxSupplyText(e.target.value)}
                onBlur={() => setMaxSupplyText(formatCommas(parseNum(maxSupplyText)))}
                placeholder="1,000,000,000"
              />
            </label>

            <div style={s.field}>
              <div style={s.metricHeader}>
                <span style={s.label}>
                  {mode === "price" ? "Price per token" : "FDV at launch"}{" "}
                  <span style={s.req}>*</span>
                </span>
                <div style={s.segWrap}>
                  <button
                    type="button"
                    onClick={() => switchMode("fdv")}
                    style={{ ...s.segBtn, ...(mode === "fdv" ? s.segActive : null) }}
                  >
                    FDV
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("price")}
                    style={{ ...s.segBtn, ...(mode === "price" ? s.segActive : null) }}
                  >
                    Price
                  </button>
                </div>
              </div>
              <input
                style={s.input}
                value={metricText}
                onChange={(e) => setMetricText(e.target.value)}
                placeholder={mode === "price" ? "0.1" : "100,000,000"}
              />
              <span style={s.calcText}>
                {mode === "price"
                  ? `FDV at launch: $${fdv.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
                  : `Price per token: $${price.toLocaleString("en-US", { maximumFractionDigits: 6 })}`}
              </span>
            </div>

            <div style={s.infoBox}>
              <div style={s.infoTitle}>What the template fills in</div>
              <ul style={s.infoList}>
                {tpl.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <p style={s.infoNote}>{tpl.footerNote}</p>
            </div>

            {error && <div style={s.error}>{error}</div>}

            <div style={s.actions}>
              <button type="button" onClick={() => setStep("pick")} style={s.backBtn}>
                Back
              </button>
              <button type="submit" style={s.launchBtn}>
                Launch token
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const s = {
  shell: {
    maxWidth: "520px",
    margin: "0 auto",
    borderRadius: "18px",
    overflow: "hidden",
    background: "#0d0e12",
    border: "1px solid rgba(255,255,255,0.1)",
    boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
    color: "#f3f4f6",
  },
  topRainbow: {
    height: "4px",
    background: "linear-gradient(90deg, #ef4444, #a855f7, #3b82f6, #22c55e)",
  },
  card: { padding: "22px", display: "grid", gap: "14px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  titleGroup: { display: "flex", alignItems: "center", gap: "10px" },
  boltBadge: {
    width: "30px",
    height: "30px",
    borderRadius: "999px",
    background: "rgba(129,140,248,0.16)",
    display: "grid",
    placeItems: "center",
    fontSize: "15px",
  },
  title: { margin: 0, fontSize: "20px", fontWeight: 700 },
  tplTag: { fontSize: "13px", color: "#9ca3af" },
  closeBtn: {
    background: "transparent",
    border: "none",
    color: "#9ca3af",
    fontSize: "18px",
    cursor: "pointer",
  },
  lead: { margin: 0, fontSize: "13.5px", lineHeight: 1.45, color: "#b5bcc8" },
  tplList: { display: "grid", gap: "10px" },
  tplCard: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    padding: "16px",
    borderRadius: "14px",
    background: "#13151b",
    border: "1px solid rgba(255,255,255,0.08)",
    color: "#f3f4f6",
    cursor: "pointer",
  },
  tplIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "999px",
    background: "#1b1e27",
    display: "grid",
    placeItems: "center",
    fontSize: "18px",
    flexShrink: 0,
  },
  tplTitle: { fontSize: "16px", fontWeight: 700, marginBottom: "3px" },
  tplDesc: { fontSize: "12.5px", color: "#9ca3af", lineHeight: 1.35 },
  arrow: { color: "#6b7280", fontSize: "18px" },
  footerBar: { display: "flex", justifyContent: "flex-end", paddingTop: "4px" },
  textAction: {
    background: "transparent",
    border: "none",
    color: "#f3f4f6",
    fontWeight: 600,
    cursor: "pointer",
  },
  form: { display: "grid", gap: "16px" },
  logoIdentityRow: { display: "flex", gap: "16px", alignItems: "flex-start" },
  logoCol: { display: "grid", gap: "6px", flexShrink: 0 },
  logoBox: {
    position: "relative",
    width: "112px",
    height: "112px",
    borderRadius: "16px",
    overflow: "hidden",
    background: "#171922",
    border: "1px solid rgba(255,255,255,0.12)",
  },
  logoImg: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  logoUploadLabel: {
    width: "100%",
    height: "100%",
    display: "grid",
    placeItems: "center",
    alignContent: "center",
    gap: "2px",
    cursor: "pointer",
  },
  removeLogoBtn: {
    position: "absolute",
    top: "6px",
    right: "6px",
    width: "22px",
    height: "22px",
    borderRadius: "999px",
    border: "1px solid rgba(255,255,255,0.18)",
    background: "rgba(15,17,23,0.82)",
    color: "#fff",
    fontSize: "11px",
    cursor: "pointer",
  },
  field: { display: "grid", gap: "6px" },
  label: { fontSize: "13.5px", fontWeight: 700, color: "#f3f4f6" },
  req: { color: "#ef4444" },
  input: {
    width: "100%",
    boxSizing: "border-box",
    background: "#14161d",
    color: "#f9fafb",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "12px",
    padding: "12px 14px",
    fontSize: "15px",
    outline: "none",
  },
  hint: { fontSize: "12px", color: "#9ca3af" },
  metricHeader: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  segWrap: {
    display: "inline-flex",
    background: "#14161d",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "10px",
    padding: "2px",
  },
  segBtn: {
    background: "transparent",
    border: "none",
    color: "#9ca3af",
    padding: "5px 12px",
    borderRadius: "8px",
    fontSize: "12.5px",
    fontWeight: 600,
    cursor: "pointer",
  },
  segActive: { background: "#2a2e3b", color: "#ffffff" },
  calcText: { fontSize: "13px", color: "#9ca3af" },
  infoBox: {
    background: "#12141a",
    border: "1px solid rgba(255,255,255,0.09)",
    borderRadius: "14px",
    padding: "16px",
    display: "grid",
    gap: "10px",
  },
  infoTitle: { fontSize: "13.5px", fontWeight: 700 },
  infoList: {
    margin: 0,
    paddingLeft: "18px",
    display: "grid",
    gap: "6px",
    fontSize: "12.5px",
    color: "#c4cbd6",
    lineHeight: 1.4,
  },
  infoNote: { margin: 0, fontSize: "12px", color: "#9ca3af", lineHeight: 1.45 },
  error: {
    background: "rgba(239,68,68,0.15)",
    border: "1px solid rgba(239,68,68,0.4)",
    color: "#fecaca",
    padding: "10px 12px",
    borderRadius: "10px",
    fontSize: "12.5px",
  },
  actions: { display: "flex", gap: "10px", justifyContent: "space-between" },
  backBtn: {
    background: "#171922",
    color: "#e5e7eb",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "12px",
    padding: "12px 16px",
    fontWeight: 600,
    cursor: "pointer",
  },
  launchBtn: {
    flex: 1,
    background: "#22c55e",
    color: "#07140c",
    border: "none",
    borderRadius: "12px",
    padding: "12px 18px",
    fontWeight: 700,
    fontSize: "14.5px",
    cursor: "pointer",
  },
};
