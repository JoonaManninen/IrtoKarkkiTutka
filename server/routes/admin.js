import express from "express";
import Store from "../models/Store.js";
import StoreDeal from "../models/StoreDeal.js";

const router = express.Router();

function requireAdmin(req, res, next) {
  const secret = req.headers["x-admin-secret"];
  if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ error: "Väärä admin-salasana" });
  }
  next();
}

router.use(requireAdmin);

router.get("/overview", async (req, res) => {
  try {
    const now = new Date();
    const [totalStores, hiddenStoresCount, activeDeals, flaggedStores, chainStats] = await Promise.all([
      Store.countDocuments({ hasLooseCandy: { $ne: false } }),
      Store.countDocuments({ hasLooseCandy: false }),
      StoreDeal.find({ expiresAt: { $gt: now } }).sort({ updatedAt: -1 }).lean(),
      Store.find({ $or: [{ noCandyReports: { $gt: 0 } }, { hasLooseCandy: false }] })
        .sort({ noCandyReports: -1, updatedAt: -1 })
        .lean(),
      Store.aggregate([
        { $match: { hasLooseCandy: { $ne: false } } },
        { $group: { _id: "$chain", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    const avgPrice =
      activeDeals.length > 0
        ? activeDeals.reduce((sum, d) => sum + d.pricePerKg, 0) / activeDeals.length
        : 0;

    const cheapestDeal =
      activeDeals.length > 0 ? [...activeDeals].sort((a, b) => a.pricePerKg - b.pricePerKg)[0] : null;

    res.json({
      stats: {
        totalStores,
        hiddenStoresCount,
        activeDealsCount: activeDeals.length,
        avgPrice: Number(avgPrice.toFixed(2)),
        cheapestDeal,
        chainStats,
      },
      flaggedStores,
      activeDeals,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/stores", async (req, res) => {
  try {
    const { name, chain, address, city, lat, lng } = req.body;
    if (!name || lat == null || lng == null) {
      return res.status(400).json({ error: "Kaupan nimi ja koordinaatit (lat, lng) vaaditaan." });
    }

    const store = await Store.create({
      osmId: `manual/${Date.now()}`,
      name: name.trim(),
      chain: chain || "Other",
      address: address ? address.trim() : "",
      city: city ? city.trim() : "",
      hasLooseCandy: true,
      noCandyReports: 0,
      location: { type: "Point", coordinates: [Number(lng), Number(lat)] },
    });

    res.status(201).json(store);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch("/stores/:id/status", async (req, res) => {
  try {
    const { hasLooseCandy } = req.body;
    const store = await Store.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          hasLooseCandy: Boolean(hasLooseCandy),
          ...(hasLooseCandy ? { noCandyReports: 0 } : {}),
        },
      },
      { new: true }
    );
    if (!store) return res.status(404).json({ error: "Kauppaa ei löytynyt" });
    res.json(store);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/stores/:id", async (req, res) => {
  try {
    await Store.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/deals/:id", async (req, res) => {
  try {
    await StoreDeal.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;