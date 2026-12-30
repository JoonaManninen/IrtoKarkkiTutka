import { useState, useEffect, useCallback } from "react";
import CandyMap from "./components/CandyMap";
import Leaderboard from "./components/Leaderboard";
import SubmitModal from "./components/SubmitModal";
import AdminModal from "./components/AdminModal";
import { TRANSLATIONS } from "./i18n";

export default function App() {
  const [lang, setLang] = useState("fi");
  const t = TRANSLATIONS[lang];

  const [deals, setDeals] = useState([]);
  const [stores, setStores] = useState([]);
  const [chainFilter, setChainFilter] = useState("ALL");
  const [mapCenter, setMapCenter] = useState([60.1699, 24.9384]);
  const [userLocation, setUserLocation] = useState(null);

  const [submitOpen, setSubmitOpen] = useState(false);
  const [selectedStore, setSelectedStore] = useState(null);
  const [adminOpen, setAdminOpen] = useState(
    () => new URLSearchParams(window.location.search).get("admin") === "1"
  );

  const fetchDeals = useCallback(async () => {
    try {
      const res = await fetch("/api/deals?radiusKm=500");
      const data = await res.json();
      if (Array.isArray(data)) setDeals(data);
    } catch (err) {
      console.error("Failed to fetch deals:", err);
    }
  }, []);

  const fetchStores = useCallback(async () => {
    try {
      const res = await fetch("/api/deals/stores");
      const data = await res.json();
      if (Array.isArray(data)) setStores(data);
    } catch (err) {
      console.error("Failed to fetch stores:", err);
    }
  }, []);

  useEffect(() => {
    fetchDeals();
    fetchStores();
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setUserLocation(coords);
          setMapCenter(coords);
        },
        () => {}
      );
    }
  }, [fetchDeals, fetchStores]);

  async function handleConfirmDeal(id) {
    await fetch(`/api/deals/${id}/confirm`, { method: "POST" });
    fetchDeals();
  }

  const filteredDeals =
    chainFilter === "ALL" ? deals : deals.filter((d) => d.chain === chainFilter);
  const filteredStores =
    chainFilter === "ALL" ? stores : stores.filter((s) => s.chain === chainFilter);

  return (
    <div className="h-full flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-2 z-10">
        <div>
          <h1 className="font-black text-base sm:text-lg text-pink-600 leading-tight">
            🍬 {t.appName}
          </h1>
          <p className="text-[11px] text-slate-500 hidden sm:block">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={chainFilter}
            onChange={(e) => setChainFilter(e.target.value)}
            className="text-xs font-bold bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700"
          >
            <option value="ALL">{t.allChains}</option>
            <option value="Prisma">Prisma</option>
            <option value="K-Citymarket">K-Citymarket</option>
            <option value="K-Supermarket">K-Supermarket</option>
            <option value="K-Market">K-Market</option>
            <option value="S-Market">S-Market</option>
            <option value="Alepa">Alepa</option>
            <option value="Sale">Sale</option>
            <option value="Lidl">Lidl</option>
            <option value="Tokmanni">Tokmanni</option>
          </select>

          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="text-xs font-bold bg-slate-100 rounded-lg px-2 py-1.5 text-slate-700"
          >
            <option value="fi">FI</option>
            <option value="sv">SV</option>
            <option value="en">EN</option>
          </select>

          <button
            onClick={() => {
              setSelectedStore(null);
              setSubmitOpen(true);
            }}
            className="bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold px-3 py-2 rounded-xl shadow-sm"
          >
            {t.reportBtn}
          </button>

          <button
            onClick={() => setAdminOpen(true)}
            title="Admin"
            className="text-slate-400 hover:text-slate-700 text-sm px-1.5 py-1"
          >
            ⚙️
          </button>
        </div>
      </header>

      {/* Main Split View: Map + Leaderboard */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <div className="h-[55%] md:h-full md:flex-1 relative">
          <CandyMap
            center={mapCenter}
            deals={filteredDeals}
            stores={filteredStores}
            onSelectStore={(store) => {
              setSelectedStore(store);
              setSubmitOpen(true);
            }}
            onConfirmDeal={handleConfirmDeal}
          />
        </div>

        <aside className="h-[45%] md:h-full md:w-96 bg-white border-t md:border-t-0 md:border-l border-slate-200 overflow-y-auto">
          <Leaderboard
            deals={filteredDeals}
            onConfirmDeal={handleConfirmDeal}
            onSelectDeal={(deal) => {
              const [lng, lat] = deal.location.coordinates;
              setMapCenter([lat, lng]);
            }}
            t={t}
          />
        </aside>
      </main>

      <SubmitModal
        isOpen={submitOpen}
        onClose={() => setSubmitOpen(false)}
        preselectedStore={selectedStore}
        userLocation={userLocation}
        onDealCreated={() => fetchDeals()}
        onStoreRemoved={(id) => setStores((prev) => prev.filter((s) => s._id !== id))}
        t={t}
      />

      <AdminModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        mapCenter={mapCenter}
        onDataChanged={() => {
          fetchDeals();
          fetchStores();
        }}
      />
    </div>
  );
}