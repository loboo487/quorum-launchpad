import { useState, useRef, useEffect } from "react";

const TEMPLATES = {
  MEME: {
    label: "MEME",
    icon: "🐸",
    maxSupply: "1000000000",
    fdv: "100000",
    description: "Curva de bonding comunitaria lista para lanzamientos rápidos.",
  },
  DAO: {
    label: "DAO",
    icon: "🏛️",
    maxSupply: "100000000",
    fdv: "1000000",
    description: "Estructura pensada para gobernanza y tesorería comunitaria.",
  },
  GAMING: {
    label: "GAMING",
    icon: "🎮",
    maxSupply: "500000000",
    fdv: "500000",
    description: "Suministro optimizado para economías y recompensas de juego.",
  },
  DEFI: {
    label: "DEFI",
    icon: "⚡",
    maxSupply: "250000000",
    fdv: "2000000",
    description: "Parámetros iniciales orientados a liquidez y utilidad del protocolo.",
  },
};

export default function QuickLaunchForm({ onCreateToken }) {
  const [category, setCategory] = useState("MEME");
  const [name, setName] = useState("");
  const [ticker, setTicker] = useState("");
  const [emoji, setEmoji] = useState("🚀");
  const [description, setDescription] = useState("");

  const [logoPreview, setLogoPreview] = useState(null);
  const [logoError, setLogoError] = useState("");
  const fileInputRef = useRef(null);

  const [maxSupply, setMaxSupply] = useState(TEMPLATES.MEME.maxSupply);
  const [pricingMode, setPricingMode] = useState("FDV"); // "FDV" | "PRICE"
  const [fdv, setFdv] = useState(TEMPLATES.MEME.fdv);
  const [price, setPrice] = useState(
    (Number(TEMPLATES.MEME.fdv) / Number(TEMPLATES.MEME.maxSupply)).toFixed(6)
  );

  // Limpia la URL temporal cuando cambia la imagen o se desmonta
  useEffect(() => {
    return () => {
      if (logoPreview && logoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  const handleSelectTemplate = (key) => {
    const tpl = TEMPLATES[key];
    setCategory(key);
    setMaxSupply(tpl.maxSupply);
    setFdv(tpl.fdv);
    const numSupply = Number(tpl.maxSupply) || 1;
    setPrice((Number(tpl.fdv) / numSupply).toFixed(6));
    if (!logoPreview) setEmoji(tpl.icon);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
    if (!validTypes.includes(file.type)) {
      setLogoError("Usa PNG, JPG, WEBP o GIF.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError("La imagen no debe superar 2 MB.");
      return;
    }

    setLogoError("");
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(reader.result); // Data URL para guardar fácil en estado/localStorage
    reader.readAsDataURL(file);
  };

  const handleSupplyChange = (val) => {
    const clean = val.replace(/[^\d.]/g, "");
    setMaxSupply(clean);
    const s = Number(clean) || 0;
    if (pricingMode === "FDV" && s > 0) {
      setPrice((Number(fdv || 0) / s).toFixed(6));
    } else if (pricingMode === "PRICE" && s > 0) {
      setFdv((Number(price || 0) * s).toFixed(2));
    }
  };

  const handleFdvChange = (val) => {
    const clean = val.replace(/[^\d.]/g, "");
    setFdv(clean);
    const s = Number(maxSupply) || 0;
    if (s > 0) setPrice((Number(clean || 0) / s).toFixed(6));
  };

  const handlePriceChange = (val) => {
    const clean = val.replace(/[^\d.]/g, "");
    setPrice(clean);
    const s = Number(maxSupply) || 0;
    if (s > 0) setFdv((Number(clean || 0) * s).toFixed(2));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !ticker.trim()) return;

    onCreateToken?.({
      category,
      name: name.trim(),
      ticker: ticker.trim().toUpperCase().slice(0, 6),
      emoji: emoji || TEMPLATES[category].icon,
      logo: logoPreview, // Si existe, se muestra la imagen; si no, el emoji
      description: description.trim() || TEMPLATES[category].description,
      maxSupply: Number(maxSupply) || 0,
      fdv: Number(fdv) || 0,
      price: Number(price) || 0,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-2xl rounded-2xl border border-emerald-500/20 bg-[#0b1014] p-6 text-slate-100 shadow-2xl"
    >
      {/* Encabezado */}
      <div className="mb-5">
        <div className="flex items-center gap-2 text-xl font-bold">
          <span>{TEMPLATES[category].icon}</span>
          <span>Quick Launch</span>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
            Plantilla {TEMPLATES[category].label}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Elige una categoría y los valores se completan automáticamente. Puedes editar todo antes de lanzar.
        </p>
      </div>

      {/* Selector de categoría */}
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(TEMPLATES).map(([key, tpl]) => {
          const active = category === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectTemplate(key)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700/80 bg-[#11181e] text-slate-300 hover:border-slate-500"
              }`}
            >
              <span>{tpl.icon}</span>
              <span>{tpl.label}</span>
            </button>
          );
        })}
      </div>

      {/* Logo + Nombre + Ticker */}
      <div className="mb-5 grid grid-cols-1 gap-5 sm:grid-cols-[140px_1fr]">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">Logo</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleImageChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="group relative flex h-[140px] w-[140px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-600 bg-[#11181e] transition hover:border-emerald-400"
          >
            {logoPreview ? (
              <img src={logoPreview} alt="Vista previa" className="h-full w-full object-cover" />
            ) : (
              <>
                <span className="text-3xl">{emoji}</span>
                <span className="mt-2 text-xs text-slate-400 group-hover:text-emerald-300">
                  Subir imagen
                </span>
              </>
            )}
          </button>
          {logoPreview && (
            <button
              type="button"
              onClick={() => setLogoPreview(null)}
              className="mt-1.5 text-xs text-slate-400 hover:text-rose-400"
            >
              Quitar imagen
            </button>
          )}
          {logoError && <p className="mt-1 text-xs text-rose-400">{logoError}</p>}
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Nombre <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Quorum Token"
              className="w-full rounded-xl border border-slate-700 bg-[#11181e] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Ticker <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                placeholder="Ej. QRM"
                className="w-full rounded-xl border border-slate-700 bg-[#11181e] px-3.5 py-2.5 text-sm uppercase outline-none focus:border-emerald-400"
              />
              <p className="mt-1 text-[11px] text-slate-500">Hasta 6 caracteres.</p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Emoji (respaldo)
              </label>
              <input
                type="text"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                placeholder="🚀"
                className="w-full rounded-xl border border-slate-700 bg-[#11181e] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Suministro máximo */}
      <div className="mb-4">
        <label className="mb-1.5 block text-sm font-medium text-slate-300">
          Max supply <span className="text-rose-400">*</span>
        </label>
        <input
          type="text"
          value={maxSupply}
          onChange={(e) => handleSupplyChange(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-[#11181e] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
        />
      </div>

      {/* FDV / Price con toggle */}
      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium text-slate-300">
            {pricingMode === "FDV" ? "FDV al lanzar ($)" : "Precio inicial ($)"}{" "}
            <span className="text-rose-400">*</span>
          </label>
          <div className="flex rounded-full border border-slate-700 bg-[#11181e] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPricingMode("FDV")}
              className={`rounded-full px-3 py-1 font-medium transition ${
                pricingMode === "FDV" ? "bg-emerald-500/20 text-emerald-300" : "text-slate-400"
              }`}
            >
              FDV
            </button>
            <button
              type="button"
              onClick={() => setPricingMode("PRICE")}
              className={`rounded-full px-3 py-1 font-medium transition ${
                pricingMode === "PRICE" ? "bg-emerald-500/20 text-emerald-300" : "text-slate-400"
              }`}
            >
              Price
            </button>
          </div>
        </div>

        <input
          type="text"
          value={pricingMode === "FDV" ? fdv : price}
          onChange={(e) =>
            pricingMode === "FDV"
              ? handleFdvChange(e.target.value)
              : handlePriceChange(e.target.value)
          }
          className="w-full rounded-xl border border-slate-700 bg-[#11181e] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
        />
        <p className="mt-1.5 text-xs text-slate-400">
          Equivale a:{" "}
          <span className="text-emerald-300">
            {pricingMode === "FDV"
              ? `$${price} por token`
              : `$${Number(fdv).toLocaleString()} FDV`}
          </span>
        </p>
      </div>

      {/* Descripción */}
      <div className="mb-5">
        <label className="mb-1.5 block text-sm font-medium text-slate-300">Descripción</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Cuenta brevemente la historia o utilidad de tu token..."
          className="w-full rounded-xl border border-slate-700 bg-[#11181e] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-400"
        />
      </div>

      {/* Resumen de la plantilla */}
      <div className="mb-6 rounded-xl border border-slate-800 bg-[#0f151b] p-3.5 text-xs text-slate-400">
        <p className="mb-1 font-semibold text-slate-200">Qué incluye esta plantilla</p>
        <p>• {TEMPLATES[category].description}</p>
        <p>• Lanzamiento en curva de bonding sobre GIWA Sepolia (91342).</p>
      </div>

      <button
        type="submit"
        className="w-full rounded-xl bg-emerald-400 py-3 text-sm font-bold text-[#07130d] transition hover:bg-emerald-300"
      >
        Lanzar token (vista previa)
      </button>
    </form>
  );
}
