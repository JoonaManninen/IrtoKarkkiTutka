import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from "react-leaflet";
import L from "leaflet";

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

function createPriceIcon(price, isVerified) {
  const bg = price <= 6.95 ? "#10b981" : price <= 8.95 ? "#f59e0b" : "#ec4899";
  return L.divIcon({
    className: "",
    html: `<div style="background:${bg};color:white;font-weight:800;font-size:12px;padding:4px 8px;border-radius:999px;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);white-space:nowrap;">
      ${price.toFixed(2)} €${isVerified ? " ✓" : ""}
    </div>`,
    iconSize: [72, 28],
    iconAnchor: [36, 14],
  });
}

export default function CandyMap({ center, deals, stores, onSelectStore, onConfirmDeal }) {
  return (
    <MapContainer center={center} zoom={13} preferCanvas={true} className="w-full h-full z-0">
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <RecenterMap center={center} />

      {/* Unreported Finnish Supermarkets */}
      {stores.map((store) => {
        const [lng, lat] = store.location.coordinates;
        return (
          <CircleMarker
            key={store._id}
            center={[lat, lng]}
            radius={6}
            pathOptions={{ color: "#475569", fillColor: "#94a3b8", fillOpacity: 0.85, weight: 1.5 }}
            eventHandlers={{
              click: () => onSelectStore(store),
            }}
          >
            <Popup>
              <div className="text-xs">
                <div className="font-bold text-slate-900">{store.name}</div>
                <div className="text-slate-500">{store.address || store.chain}</div>
                <button
                  onClick={() => onSelectStore(store)}
                  className="mt-2 w-full bg-pink-600 text-white font-bold py-1 px-2 rounded"
                >
                  + Ilmoita kilohinta
                </button>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}

      {/* Active Price Pins */}
      {deals.map((deal) => {
        const [lng, lat] = deal.location.coordinates;
        return (
          <Marker
            key={deal._id}
            position={[lat, lng]}
            icon={createPriceIcon(deal.pricePerKg, deal.verifiedByReceipt)}
          >
            <Popup>
              <div className="text-xs space-y-1 min-w-[160px]">
                <div className="font-extrabold text-slate-900 text-sm">{deal.storeName}</div>
                <div className="text-pink-600 font-black text-base">
                  {deal.pricePerKg.toFixed(2)} €/kg
                </div>
                <div className="text-slate-500">{deal.address || deal.chain}</div>
                <div className="text-[11px] text-slate-500">
                  {deal.verifiedByReceipt ? "✅ Kuitti vahvistettu" : "📍 GPS-ilmoitus"} •{" "}
                  {deal.confirmations} vahvistusta
                </div>
                <div className="flex gap-1 pt-1">
                  <button
                    onClick={() => onConfirmDeal(deal._id)}
                    className="flex-1 bg-emerald-600 text-white font-bold py-1 px-2 rounded"
                  >
                    👍 Pitää paikkansa
                  </button>
                  <button
                    onClick={() =>
                      onSelectStore({
                        name: deal.storeName,
                        chain: deal.chain,
                        address: deal.address,
                        location: deal.location,
                      })
                    }
                    className="bg-slate-200 text-slate-800 font-bold py-1 px-2 rounded"
                  >
                    Päivitä
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}