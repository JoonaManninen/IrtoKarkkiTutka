import express from "express";
import multer from "multer";
import StoreDeal from "../models/StoreDeal.js";
import Store from "../models/Store.js";
import { extractCandyPriceFromImage } from "../services/priceExtractor.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

router.get("/", async (req, res) => {
  try {
    const { lat, lng, radiusKm = 15 } = req.query;
    const query = { expiresAt: { $gt: new Date() } };

    if (lat && lng) {
      query.location = {
        $near: {
          $geometry: { type: "Point", coordinates: [Number(lng), Number(lat)] },
          $maxDistance: Number(radiusKm) * 1000,
        },
      };
    }

    const deals = await StoreDeal.find(query).limit(100).lean();
    deals.sort((a, b) => a.pricePerKg - b.pricePerKg);
    res.json(deals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/stores", async (req, res) => {
  try {
    const stores = await Store.find({ hasLooseCandy: { $ne: false } }).limit(5000).lean();
    res.json(stores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/nearby-stores", async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: "lat and lng required" });

    const stores = await Store.find({
      hasLooseCandy: { $ne: false },
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [Number(lng), Number(lat)] },
          $maxDistance: 300,
        },
      },
    })
      .limit(5)
      .lean();

    res.json(stores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/scan", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });
    const extracted = await extractCandyPriceFromImage(req.file.buffer, req.file.mimetype);
    res.json(extracted);
  } catch (err) {
    res.status(500).json({ error: `Vision extraction failed: ${err.message}` });
  }
});

router.post("/", async (req, res) => {
  try {
    const { storeName, chain, address, lat, lng, pricePerKg, brand, isWeekendPromo, verifiedByReceipt } = req.body;

    if (!storeName || lat == null || lng == null || !pricePerKg) {
      return res.status(400).json({ error: "Kaupan nimi, GPS-sijainti ja kilohinta vaaditaan." });
    }

    const numericLat = Number(lat);
    const numericLng = Number(lng);
    const numericPrice = Number(pricePerKg);
    const isVerified = Boolean(verifiedByReceipt);

    const ttlMs = isVerified ? 7 * 24 * 60 * 60 * 1000 : 48 * 60 * 60 * 1000;
    const newExpiresAt = new Date(Date.now() + ttlMs);

    await Store.findOneAndUpdate(
      {
        location: {
          $near: {
            $geometry: { type: "Point", coordinates: [numericLng, numericLat] },
            $maxDistance: 120,
          },
        },
      },
      {
        $set: {
          name: storeName.trim(),
          hasLooseCandy: true,
          noCandyReports: 0,
          ...(chain && chain !== "Other" ? { chain } : {}),
          ...(address ? { address: address.trim() } : {}),
        },
      }
    );

    const existingStore = await StoreDeal.findOne({
      expiresAt: { $gt: new Date() },
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [numericLng, numericLat] },
          $maxDistance: 120,
        },
      },
    });

    if (existingStore) {
      const hoursSinceUpdate = (Date.now() - new Date(existingStore.updatedAt).getTime()) / (1000 * 60 * 60);
      if (existingStore.verifiedByReceipt && !isVerified && hoursSinceUpdate < 24) {
        return res.status(409).json({
          error: "Tällä kaupalla on alle 24h sitten kuitilla vahvistettu hinta. Ota kuva hintalapusta päivittääksesi sen.",
        });
      }

      existingStore.pricePerKg = numericPrice;
      existingStore.storeName = storeName.trim();
      if (chain && chain !== "Other") existingStore.chain = chain;
      if (address) existingStore.address = address.trim();
      if (brand) existingStore.brand = brand;
      existingStore.isWeekendPromo = Boolean(isWeekendPromo);
      existingStore.verifiedByReceipt = isVerified;
      existingStore.confirmations = 1;
      existingStore.expiresAt = newExpiresAt;

      await existingStore.save();
      return res.status(200).json(existingStore);
    }

    const deal = await StoreDeal.create({
      storeName: storeName.trim(),
      chain: chain || "Other",
      address: address ? address.trim() : "",
      location: { type: "Point", coordinates: [numericLng, numericLat] },
      pricePerKg: numericPrice,
      brand: brand || "Candyking / Irtokarkit",
      isWeekendPromo: Boolean(isWeekendPromo),
      verifiedByReceipt: isVerified,
      expiresAt: newExpiresAt,
    });

    res.status(201).json(deal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post("/:id/confirm", async (req, res) => {
  try {
    const deal = await StoreDeal.findByIdAndUpdate(
      req.params.id,
      {
        $inc: { confirmations: 1 },
        $set: { expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      },
      { new: true }
    );
    if (!deal) return res.status(404).json({ error: "Deal not found" });
    res.json(deal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post("/stores/:id/report-no-candy", async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ error: "Kauppaa ei löytynyt" });

    store.noCandyReports = (store.noCandyReports || 0) + 1;
    const removed = store.noCandyReports >= 3;
    if (removed) store.hasLooseCandy = false;

    await store.save();
    res.json({ store, removed, reports: store.noCandyReports });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;