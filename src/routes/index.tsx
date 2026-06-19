import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Settings } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Custom Jewelry Pricing Calculator" },
      { name: "description", content: "Calculate custom jewelry pricing with gold, diamonds, baguettes and commission." },
    ],
  }),
  component: Calculator,
});

// =====================================================================
// EDIT PRICES HERE — change any number and the calculator updates.
// All prices are in EURO (€).
// =====================================================================

const GOLD_PRICES: Record<string, number> = {
  "10K": 56.25,
  "14K": 78.75,
  "18K": 101.25,
};

// Defaults for settings (editable via gear icon, saved in browser)
const DEFAULT_SHIPPING = 0;        // S — € flat
const DEFAULT_INSURANCE = 0;       // I — € flat
const DEFAULT_CUSTOMS_PERCENT = 0; // D — %
const DEFAULT_COMMISSION_PERCENT = 30; // M — %
const DEFAULT_COUNTRY = "Germany";

// VAT rates by country (%) — from the reference sheet
const VAT_RATES: Record<string, number> = {
  Germany: 19,
  France: 20,
  Italy: 22,
  Spain: 21,
  Netherlands: 21,
  Belgium: 21,
  Austria: 20,
  Poland: 23,
  "Czech Republic": 21,
  Denmark: 25,
  Sweden: 25,
  Ireland: 23,
  Finland: 25.5,
  Luxembourg: 17,
  Hungary: 27,
  Custom: 0,
};

const NATURAL_ROUND_PRICES = [250, 275, 325, 400, 450, 425, 650];

const CVD_PRICES = [
  { label: "CVD",    price: 100 },
  { label: "CVD -2", price: 150 },
  { label: "CVD -3", price: 200 },
  { label: "CVD -4", price: 250 },
  { label: "CVD -5", price: 300 },
];

const BAGUETTE_PRICE = 345.4;

// =====================================================================

function num(v: string | number) {
  const n = typeof v === "number" ? v : parseFloat(v);
  return isNaN(n) ? 0 : n;
}

function Calculator() {
  const [goldKarat, setGoldKarat] = useState<string>("10K");
  const [goldPrice, setGoldPrice] = useState<number>(GOLD_PRICES["10K"]);
  const [goldWeight, setGoldWeight] = useState("");

  const [roundWeight, setRoundWeight] = useState("");
  const [roundPrice, setRoundPrice] = useState<number>(NATURAL_ROUND_PRICES[0]);

  const [cvdWeight, setCvdWeight] = useState("");
  const [cvdPrice, setCvdPrice] = useState<number>(CVD_PRICES[0].price);

  const [baguetteWeight, setBaguetteWeight] = useState("");
  const [baguettePrice, setBaguettePrice] = useState<number>(BAGUETTE_PRICE);

  const [miscWeight, setMiscWeight] = useState("");
  const [miscPrice, setMiscPrice] = useState<number>(0);

  // Settings (hidden behind gear icon)
  const [showSettings, setShowSettings] = useState(false);
  const [shipping, setShipping] = useState<number>(DEFAULT_SHIPPING);
  const [insurance, setInsurance] = useState<number>(DEFAULT_INSURANCE);
  const [customsPercent, setCustomsPercent] = useState<number>(DEFAULT_CUSTOMS_PERCENT);
  const [commissionPercent, setCommissionPercent] = useState<number>(DEFAULT_COMMISSION_PERCENT);
  const [country, setCountry] = useState<string>(DEFAULT_COUNTRY);
  const [vatPercent, setVatPercent] = useState<number>(VAT_RATES[DEFAULT_COUNTRY]);

  // Load saved settings
  useEffect(() => {
    try {
      const s = localStorage.getItem("calc_settings_v2");
      if (s) {
        const o = JSON.parse(s);
        if (typeof o.shipping === "number") setShipping(o.shipping);
        if (typeof o.insurance === "number") setInsurance(o.insurance);
        if (typeof o.customs === "number") setCustomsPercent(o.customs);
        if (typeof o.commission === "number") setCommissionPercent(o.commission);
        if (typeof o.country === "string") setCountry(o.country);
        if (typeof o.vat === "number") setVatPercent(o.vat);
      }
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "calc_settings_v2",
      JSON.stringify({
        shipping, insurance, customs: customsPercent,
        commission: commissionPercent, country, vat: vatPercent,
      })
    );
  }, [shipping, insurance, customsPercent, commissionPercent, country, vatPercent]);

  function handleCountryChange(c: string) {
    setCountry(c);
    if (c !== "Custom" && VAT_RATES[c] !== undefined) {
      setVatPercent(VAT_RATES[c]);
    }
  }

  const goldTotal = goldPrice * num(goldWeight);
  const roundTotal = roundPrice * num(roundWeight);
  const cvdTotal = cvdPrice * num(cvdWeight);
  const baguetteTotal = baguettePrice * num(baguetteWeight);
  const miscTotal = miscPrice * num(miscWeight);

  // Manufacturing cost without round diamonds (so we can show multiple quotes)
  const manufWithoutRound = goldTotal + cvdTotal + baguetteTotal + miscTotal;

  // Total = ((P + S + I) * (1 + D) * (1 + M)) * (1 + V)
  function finalQuote(roundCt: number, perCarat: number) {
    const P = manufWithoutRound + roundCt * perCarat;
    const base = (P + shipping + insurance)
      * (1 + customsPercent / 100)
      * (1 + commissionPercent / 100)
      * (1 + vatPercent / 100);
    return Math.ceil(base / 10) * 10;
  }

  function handleKaratChange(k: string) {
    setGoldKarat(k);
    setGoldPrice(GOLD_PRICES[k] ?? 0);
  }

  function resetForm() {
    setGoldWeight("");
    setRoundWeight("");
    setCvdWeight("");
    setBaguetteWeight("");
    setMiscWeight("");
    setRoundPrice(NATURAL_ROUND_PRICES[0]);
    setCvdPrice(CVD_PRICES[0].price);
    setBaguettePrice(BAGUETTE_PRICE);
    setMiscPrice(0);
  }

  function copyQuotes(e: React.MouseEvent) {
    e.preventDefault();
    const rWeight = num(roundWeight);
    const text = NATURAL_ROUND_PRICES.map(
      (v) => `€${v} / Ct = ${finalQuote(rWeight, v)}`
    ).join("\n");
    navigator.clipboard?.writeText(text);
  }

  const inputCls =
    "w-20 text-center text-gray-600 border-0 border-b border-black bg-transparent focus:outline-none mx-2";
  const selectCls = "text-gray-600 border border-gray-300 rounded px-2 py-1 bg-white";

  return (
    <div className="min-h-screen bg-white">
      {/* Branding bar */}
      <div className="relative py-4" style={{ backgroundColor: "#e7f5fe" }}>
        <h1
          className="text-center text-2xl font-bold tracking-wide text-gray-800"
          style={{ fontFamily: "Georgia, serif" }}
        >
          Noxa Facets
        </h1>
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded hover:bg-white/60 text-gray-700"
          aria-label="Settings"
        >
          <Settings size={22} />
        </button>
      </div>

      {/* Settings modal */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold mb-1 text-gray-800">Settings</h2>
            <p className="text-xs text-gray-500 mb-4">
              Formula: ((P + S + I) × (1+D) × (1+M)) × (1+V)
            </p>

            <label className="block mb-3">
              <span className="block text-sm text-gray-600 mb-1">Shipping — S (€)</span>
              <input type="number" value={shipping}
                onChange={(e) => setShipping(num(e.target.value))}
                className="w-full border border-gray-300 rounded px-2 py-1" />
            </label>

            <label className="block mb-3">
              <span className="block text-sm text-gray-600 mb-1">Insurance — I (€)</span>
              <input type="number" value={insurance}
                onChange={(e) => setInsurance(num(e.target.value))}
                className="w-full border border-gray-300 rounded px-2 py-1" />
            </label>

            <label className="block mb-3">
              <span className="block text-sm text-gray-600 mb-1">Customs Duty — D (%)</span>
              <input type="number" value={customsPercent}
                onChange={(e) => setCustomsPercent(num(e.target.value))}
                className="w-full border border-gray-300 rounded px-2 py-1" />
            </label>

            <label className="block mb-3">
              <span className="block text-sm text-gray-600 mb-1">Commission — M (%)</span>
              <input type="number" value={commissionPercent}
                onChange={(e) => setCommissionPercent(num(e.target.value))}
                className="w-full border border-gray-300 rounded px-2 py-1" />
            </label>

            <label className="block mb-3">
              <span className="block text-sm text-gray-600 mb-1">Country (auto-sets VAT)</span>
              <select value={country}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="w-full border border-gray-300 rounded px-2 py-1 bg-white">
                {Object.keys(VAT_RATES).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <label className="block mb-4">
              <span className="block text-sm text-gray-600 mb-1">VAT — V (%) (editable)</span>
              <input type="number" step="0.1" value={vatPercent}
                onChange={(e) => { setVatPercent(num(e.target.value)); setCountry("Custom"); }}
                className="w-full border border-gray-300 rounded px-2 py-1" />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShipping(DEFAULT_SHIPPING);
                  setInsurance(DEFAULT_INSURANCE);
                  setCustomsPercent(DEFAULT_CUSTOMS_PERCENT);
                  setCommissionPercent(DEFAULT_COMMISSION_PERCENT);
                  setCountry(DEFAULT_COUNTRY);
                  setVatPercent(VAT_RATES[DEFAULT_COUNTRY]);
                }}
                className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100 text-sm"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="mx-auto max-w-3xl p-4 md:p-10">
        <h3 className="text-center text-2xl py-2" style={{ fontFamily: "Georgia, serif" }}>
          Custom Jewelry Pricing
        </h3>

        {/* GOLD */}
        <div className="gold-containers">
          <div className="flex items-center mb-3">
            <h4 className="me-2 m-0 text-lg font-semibold mr-2">Gold</h4>
            <input type="number" className={inputCls} value={goldWeight}
              onChange={(e) => setGoldWeight(e.target.value)} aria-label="Grams" />
            <span className="text-gray-500">Gr.</span>
          </div>
          <div className="flex items-center mb-3 pr-10 flex-wrap gap-2">
            <select className={selectCls} value={goldKarat}
              onChange={(e) => handleKaratChange(e.target.value)}>
              {Object.keys(GOLD_PRICES).map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
            <label className="text-gray-500">&nbsp;€&nbsp;</label>
            <input type="number" className={inputCls} value={goldPrice}
              onChange={(e) => setGoldPrice(num(e.target.value))} aria-label="Price per gram" />
            <label className="mx-3 text-gray-500">=</label>
            <label className="text-gray-700">{goldTotal.toFixed(2)}</label>
          </div>
        </div>

        <hr className="my-4" />

        {/* ROUND DIAMONDS */}
        <div className="round-diam-container">
          <div className="flex items-center mb-3">
            <h4 className="text-lg font-semibold mr-2">Round Diamonds (Natural)</h4>
            <input type="number" className={inputCls} value={roundWeight}
              onChange={(e) => setRoundWeight(e.target.value)} aria-label="Carat weight" />
            <span className="text-gray-500">Ctw.</span>
          </div>
          <div className="flex items-center mb-3 pr-10 flex-wrap gap-2">
            <select className={selectCls} value={roundPrice}
              onChange={(e) => setRoundPrice(num(e.target.value))}>
              {NATURAL_ROUND_PRICES.map((p) => (
                <option key={p} value={p}>€{p}</option>
              ))}
            </select>
            <label className="mx-3 text-gray-500">=</label>
            <label className="text-gray-700">{roundTotal.toFixed(2)}</label>
          </div>
        </div>

        <hr className="my-4" />

        {/* CVD */}
        <div className="cvd-diam-container">
          <div className="flex items-center mb-3">
            <h4 className="text-lg font-semibold mr-2">CVD Diamonds (Lab Grown)</h4>
            <input type="number" className={inputCls} value={cvdWeight}
              onChange={(e) => setCvdWeight(e.target.value)} aria-label="Carat weight" />
            <span className="text-gray-500">Ctw.</span>
          </div>
          <div className="flex items-center mb-3 pr-10 flex-wrap gap-2">
            <select className={selectCls} value={cvdPrice}
              onChange={(e) => setCvdPrice(num(e.target.value))}>
              {CVD_PRICES.map((c) => (
                <option key={c.label} value={c.price}>{c.label} — €{c.price}</option>
              ))}
            </select>
            <label className="mx-3 text-gray-500">=</label>
            <label className="text-gray-700">{cvdTotal.toFixed(2)}</label>
          </div>
        </div>

        <hr className="my-4" />

        {/* BAGUETTE */}
        <div className="baguette-diam-container">
          <div className="flex items-center mb-3">
            <h4 className="text-lg font-semibold mr-2">Baguette Diamonds</h4>
            <input type="number" className={inputCls} value={baguetteWeight}
              onChange={(e) => setBaguetteWeight(e.target.value)} aria-label="Carat weight" />
            <span className="text-gray-500">Ctw.</span>
          </div>
          <div className="flex items-center mb-3 pr-10 flex-wrap gap-2">
            <label className="text-gray-500">€</label>
            <input type="number" className={inputCls} value={baguettePrice}
              onChange={(e) => setBaguettePrice(num(e.target.value))} aria-label="Rate" />
            <label className="mx-3 text-gray-500">=</label>
            <label className="text-gray-700">{baguetteTotal.toFixed(2)}</label>
          </div>
        </div>

        <hr className="my-4" />

        {/* MISC */}
        <div className="misc-diam-container">
          <div className="flex items-center mb-3">
            <h4 className="text-lg font-semibold mr-2">Misc Diamond</h4>
            <input type="number" className={inputCls} value={miscWeight}
              onChange={(e) => setMiscWeight(e.target.value)} aria-label="Carat weight" />
            <span className="text-gray-500">Ctw.</span>
          </div>
          <div className="flex items-center mb-3 pr-10 flex-wrap gap-2">
            <label className="text-gray-500">€</label>
            <input type="number" className={inputCls} value={miscPrice}
              onChange={(e) => setMiscPrice(num(e.target.value))} aria-label="Rate per carat" />
            <label className="mx-3 text-gray-500">=</label>
            <label className="text-gray-700">{miscTotal.toFixed(2)}</label>
          </div>
        </div>

        <hr className="my-4" />

        {/* TOTAL */}
        <div className="total-container">
          <div className="flex justify-between items-center">
            <h3 className="text-blue-700 text-2xl font-semibold">Grand Total</h3>
            <button type="button" onClick={resetForm}
              className="text-2xl text-gray-700 hover:text-black">Clear</button>
          </div>
          <div className="p-3 mt-2 border border-gray-400 relative">
            <div>
              {NATURAL_ROUND_PRICES.map((value) => {
                const rWeight = num(roundWeight);
                return (
                  <div className="flex items-center" key={value}>
                    <span className="text-lg">€{value} / ct = </span>
                    <span className="text-lg ml-2 font-medium">
                      €{finalQuote(rWeight, value)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="absolute right-2 top-2">
              <button onClick={copyQuotes}
                className="px-3 py-1 border border-gray-400 rounded hover:bg-gray-100 text-sm">
                Copy
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
