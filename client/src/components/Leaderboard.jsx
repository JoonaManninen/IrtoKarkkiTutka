export default function Leaderboard({ deals, onConfirmDeal, onSelectDeal, t }) {
  if (!deals || deals.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p className="font-bold text-slate-700 text-sm">{t.noDealsTitle}</p>
        <p className="text-xs mt-1.5 leading-relaxed">{t.noDealsHint}</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {deals.map((deal, idx) => (
        <div
          key={deal._id}
          onClick={() => onSelectDeal(deal)}
          className="p-3.5 hover:bg-pink-50/40 cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-extrabold text-xs flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate">{deal.storeName}</div>
              <div className="text-xs text-slate-500 truncate">
                {deal.chain} {deal.address ? `• ${deal.address}` : ""}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {deal.verifiedByReceipt ? `✅ ${t.verified}` : "📍 GPS"} • {deal.confirmations}x
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-base font-black text-pink-600">{deal.pricePerKg.toFixed(2)} €</div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onConfirmDeal(deal._id);
              }}
              className="mt-1 text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            >
              👍 {t.stillValid}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}