import { useState, useEffect } from "react";

const CHAINS = [
  "Prisma",
  "K-Citymarket",
  "K-Supermarket",
  "K-Market",
  "S-Market",
  "Alepa",
  "Sale",
  "Lidl",
  "Tokmanni",
  "R-Kioski",
  "Other",
];

export default function SubmitModal({
  isOpen,
  onClose,
  preselectedStore,
  userLocation,
  onDealCreated,
  onStoreRemoved,
  t,
}) {
  const [storeName, setStoreName] = useState("");
  const [chain, setChain] = useState("Prisma");
  const [address, setAddress] = useState("");
  const [pricePerKg, setPricePerKg] = useState("");
  const [coords, setCoords] = useState(null);
  const [verifiedByReceipt, setVerifiedByReceipt] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reportingNoCandy, setReportingNoCandy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg("");
    setStatusMsg("");
    setPricePerKg("");
    setVerifiedByReceipt(false);

    if (preselectedStore) {
      setStoreName(preselectedStore.name || "");
      setChain(preselectedStore.chain || "Other");
      setAddress(preselectedStore.address || "");
      const [lng, lat] = preselectedStore.location.coordinates;
      setCoords([lat, lng]);
    } else if (userLocation) {
      setCoords(userLocation);
      fetch(`/api/deals/nearby-stores?lat=${userLocation[0]}&lng=${userLocation[1]}`)
        .then((r) => r.json())
        .then((stores) => {
          if (Array.isArray(stores) && stores.length > 0) {
            setStoreName(stores[0].name);
            setChain(stores[0].chain || "Other");
            setAddress(stores[0].address || "");
            const [lng, lat] = stores[0].location.coordinates;
            setCoords([lat, lng]);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, preselectedStore, userLocation]);

  if (!isOpen) return null;

  async function handleImageScan(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setErrorMsg("");

    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/deals/scan", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Skannaus epäonnistui");

      if (data.pricePerKg) setPricePerKg(String(data.pricePerKg));
      if (data.storeName && !preselectedStore) setStoreName(data.storeName);
      if (data.chain && CHAINS.includes(data.chain)) setChain(data.chain);
      setVerifiedByReceipt(true);
      setStatusMsg("✅ Kuitti / hintalappu luettu! Tarkista tiedot ja tallenna.");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setScanning(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!coords) {
      setErrorMsg("Sijainti puuttuu. Valitse kauppa kartalta tai salli GPS.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName,
          chain,
          address,
          lat: coords[0],
          lng: coords[1],
          pricePerKg: Number(pricePerKg.replace(",", ".")),
          verifiedByReceipt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tallennus epäonnistui");

      onDealCreated?.(data);
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReportNoCandy() {
    if (!preselectedStore?._id) return;
    setReportingNoCandy(true);
    setErrorMsg("");

    try {
      const res = await fetch(`/api/deals/stores/${preselectedStore._id}/report-no-candy`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ilmoitus epäonnistui");

      if (data.removed) {
        onStoreRemoved?.(preselectedStore._id);
        onClose();
      } else {
        setStatusMsg(`Ilmoitus tallennettu (${data.reports}/3). Kauppa piilotetaan 3 ilmoituksen jälkeen.`);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setReportingNoCandy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[1500] bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-extrabold text-lg text-slate-900">🍬 Ilmoita irtokarkkihinta</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 font-bold text-sm">
            ✕
          </button>
        </div>

        <label className="block mb-4 p-3 rounded-xl border-2 border-dashed border-pink-300 bg-pink-50/50 text-center cursor-pointer hover:bg-pink-50">
          <span className="text-xs font-bold text-pink-700">
            {scanning ? "⏳ Luetaan hintalappua tekoälyllä..." : "📸 Ota kuva hintalapusta tai kuitista (AI-täyttö)"}
          </span>
          <input type="file" accept="image/*" capture="environment" onChange={handleImageScan} className="hidden" />
        </label>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Kaupan nimi *</label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="esim. Prisma Tripla"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ketju</label>
              <select
                value={chain}
                onChange={(e) => setChain(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
              >
                {CHAINS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kilohinta (€/kg) *</label>
              <input
                type="number"
                step="0.01"
                min="0.5"
                max="50"
                required
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.target.value)}
                placeholder="6.95"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
              />
            </div>
          </div>

          {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}
          {statusMsg && <p className="text-xs font-semibold text-emerald-700">{statusMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-pink-600 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-pink-700 disabled:opacity-50"
          >
            {submitting ? "Tallennetaan..." : "Julkaise hinta kartalle"}
          </button>
        </form>

        {preselectedStore?._id && (
          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={handleReportNoCandy}
              disabled={reportingNoCandy}
              className="text-xs font-semibold text-slate-400 hover:text-rose-600"
            >
              {reportingNoCandy ? t.reportingBtn : t.noCandyBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}