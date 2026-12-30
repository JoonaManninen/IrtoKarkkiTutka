import { useState, useEffect, useCallback } from "react";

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

export default function AdminModal({ isOpen, onClose, mapCenter, onDataChanged }) {
  const [secret, setSecret] = useState(() => sessionStorage.getItem("adminSecret") || "");
  const [passwordInput, setPasswordInput] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Manual store entry form
  const [name, setName] = useState("");
  const [chain, setChain] = useState("Prisma");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [lat, setLat] = useState(mapCenter?.[0]?.toFixed(5) || "60.1699");
  const [lng, setLng] = useState(mapCenter?.[1]?.toFixed(5) || "24.9384");

  useEffect(() => {
    if (mapCenter) {
      setLat(mapCenter[0].toFixed(5));
      setLng(mapCenter[1].toFixed(5));
    }
  }, [mapCenter]);

  const fetchOverview = useCallback(async (adminKey) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", {
        headers: { "x-admin-secret": adminKey },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Kirjautuminen epäonnistui");
      setData(json);
      sessionStorage.setItem("adminSecret", adminKey);
      setSecret(adminKey);
    } catch (err) {
      setError(err.message);
      setData(null);
      sessionStorage.removeItem("adminSecret");
      setSecret("");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && secret) {
      fetchOverview(secret);
    }
  }, [isOpen, secret, fetchOverview]);

  if (!isOpen) return null;

  async function handleLogin(e) {
    e.preventDefault();
    fetchOverview(passwordInput);
  }

  async function handleAddStore(e) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/stores", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-secret": secret,
      },
      body: JSON.stringify({
        name,
        chain,
        address,
        city,
        lat: Number(lat),
        lng: Number(lng),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Kaupan lisäys epäonnistui");
      return;
    }
    setName("");
    setAddress("");
    setCity("");
    fetchOverview(secret);
    onDataChanged?.();
  }

  async function handleToggleStore(storeId, hasLooseCandy) {
    await fetch(`/api/admin/stores/${storeId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-secret": secret,
      },
      body: JSON.stringify({ hasLooseCandy }),
    });
    fetchOverview(secret);
    onDataChanged?.();
  }

  async function handleDeleteStore(storeId) {
    await fetch(`/api/admin/stores/${storeId}`, {
      method: "DELETE",
      headers: { "x-admin-secret": secret },
    });
    fetchOverview(secret);
    onDataChanged?.();
  }

  async function handleDeleteDeal(dealId) {
    await fetch(`/api/admin/deals/${dealId}`, {
      method: "DELETE",
      headers: { "x-admin-secret": secret },
    });
    fetchOverview(secret);
    onDataChanged?.();
  }

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-extrabold text-lg text-slate-900">⚙️ Admin Dashboard</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 font-bold text-sm">
            ✕
          </button>
        </div>

        {!secret || !data ? (
          <form onSubmit={handleLogin} className="space-y-3">
            <label className="block text-xs font-bold text-slate-700">Admin-salasana (`ADMIN_SECRET`)</label>
            <input
              type="password"
              required
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Syötä salasana"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-slate-800"
            >
              {loading ? "Tarkistetaan..." : "Kirjaudu"}
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 p-3 rounded-xl">
                <div className="text-[11px] text-slate-500 font-semibold">Aktiiviset kaupat</div>
                <div className="text-xl font-black text-slate-900">{data.stats.totalStores}</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl">
                <div className="text-[11px] text-slate-500 font-semibold">Piilotetut</div>
                <div className="text-xl font-black text-rose-600">{data.stats.hiddenStoresCount}</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl">
                <div className="text-[11px] text-slate-500 font-semibold">Aktiiviset hinnat</div>
                <div className="text-xl font-black text-pink-600">{data.stats.activeDealsCount}</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl">
                <div className="text-[11px] text-slate-500 font-semibold">Keskihinta</div>
                <div className="text-xl font-black text-emerald-600">{data.stats.avgPrice.toFixed(2)} €</div>
              </div>
            </div>

            {/* Manual Store Entry */}
            <form onSubmit={handleAddStore} className="bg-slate-50 p-4 rounded-xl space-y-3">
              <h3 className="font-bold text-sm text-slate-900">+ Lisää kauppa käsin</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Kaupan nimi"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                />
                <select
                  value={chain}
                  onChange={(e) => setChain(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                >
                  {CHAINS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Katuosoite"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Kaupunki"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                />
                <input
                  type="number"
                  step="any"
                  required
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="Latitude"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                />
                <input
                  type="number"
                  step="any"
                  required
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="Longitude"
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                />
              </div>
              <button
                type="submit"
                className="bg-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-pink-700"
              >
                Tallenna kauppa
              </button>
            </form>

            {/* Flagged / Hidden Stores */}
            <div>
              <h3 className="font-bold text-sm text-slate-900 mb-2">
                🚩 Ilmoitetut / piilotetut kaupat ({data.flaggedStores.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-44 overflow-y-auto">
                {data.flaggedStores.length === 0 ? (
                  <p className="text-xs text-slate-400 p-3">Ei ilmoitettuja kauppoja.</p>
                ) : (
                  data.flaggedStores.map((s) => (
                    <div key={s._id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{s.name}</div>
                        <div className="text-slate-500">
                          {s.noCandyReports} ilmoitusta • {s.hasLooseCandy ? "Näkyvissä" : "Piilotettu"}
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleToggleStore(s._id, !s.hasLooseCandy)}
                          className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 font-bold"
                        >
                          {s.hasLooseCandy ? "Piilota" : "Palauta"}
                        </button>
                        <button
                          onClick={() => handleDeleteStore(s._id)}
                          className="px-2 py-1 rounded bg-rose-100 text-rose-700 font-bold"
                        >
                          Poista
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Active Deals */}
            <div>
              <h3 className="font-bold text-sm text-slate-900 mb-2">
                🏷️ Aktiiviset hinnat ({data.activeDeals.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-44 overflow-y-auto">
                {data.activeDeals.length === 0 ? (
                  <p className="text-xs text-slate-400 p-3">Ei aktiivisia hintoja.</p>
                ) : (
                  data.activeDeals.map((d) => (
                    <div key={d._id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">
                          {d.storeName} — <span className="text-pink-600">{d.pricePerKg.toFixed(2)} €/kg</span>
                        </div>
                        <div className="text-slate-500">{d.chain} • {d.confirmations} vahvistusta</div>
                      </div>
                      <button
                        onClick={() => handleDeleteDeal(d._id)}
                        className="px-2 py-1 rounded bg-rose-100 text-rose-700 font-bold"
                      >
                        Poista
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => {
                  sessionStorage.removeItem("adminSecret");
                  setSecret("");
                  setData(null);
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Kirjaudu ulos
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}