import mongoose from "mongoose";
import dotenv from "dotenv";
import Store from "../models/Store.js";

dotenv.config();

const ALL_CHAINS = [
  { label: "Prisma", filter: `["brand"="Prisma"]`, chain: "Prisma" },
  { label: "K-Citymarket", filter: `["brand"="K-Citymarket"]`, chain: "K-Citymarket" },
  { label: "K-Supermarket", filter: `["brand"="K-Supermarket"]`, chain: "K-Supermarket" },
  { label: "K-Market", filter: `["brand"="K-Market"]`, chain: "K-Market" },
  { label: "S-Market", filter: `["brand"~"^S-[Mm]arket$"]`, chain: "S-Market" },
  { label: "Alepa", filter: `["name"~"^Alepa"]`, chain: "Alepa" },
  { label: "Sale", filter: `["name"~"^Sale( |$)"]`, chain: "Sale" },
  { label: "Lidl", filter: `["brand"="Lidl"]`, chain: "Lidl" },
  { label: "Tokmanni", filter: `["brand"="Tokmanni"]`, chain: "Tokmanni", anyShop: true },
];

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

async function fetchChain(filter, anyShop = false) {
  const shopClause = anyShop ? "" : `["shop"~"supermarket|convenience"]`;
  const query = `
    [out:json][timeout:45];
    area["ISO3166-1"="FI"]->.fi;
    nwr(area.fi)${shopClause}${filter};
    out center tags;
  `;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50000);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "IrtokarkkiTutka/1.0",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      const rawText = await res.text();
      if (!res.ok || rawText.trim().startsWith("<")) continue;

      const data = JSON.parse(rawText);
      return data.elements || [];
    } catch {
      // Try next mirror
    } finally {
      clearTimeout(timer);
    }
  }

  return [];
}

async function importAllStores() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB. Syncing Finnish supermarket chains...\n");

  let totalUpserted = 0;
  let totalModified = 0;

  for (const { label, filter, chain, anyShop } of ALL_CHAINS) {
    process.stdout.write(`Fetching ${label}... `);
    const elements = await fetchChain(filter, anyShop);
    console.log(`${elements.length} found.`);

    const ops = [];
    for (const el of elements) {
      const tags = el.tags || {};
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (lat == null || lng == null) continue;

      const road = tags["addr:street"] || "";
      const house = tags["addr:housenumber"] || "";
      const city = tags["addr:city"] || tags["addr:municipality"] || "";
      const streetPart = road.trim();
      const address = [road && `${road} ${house}`.trim(), city].filter(Boolean).join(", ");

      const rawName = (tags.name || label).trim();
      let name = rawName;
      if (rawName.toLowerCase() === label.toLowerCase()) {
        if (tags.branch || tags["addr:suburb"]) {
          name = `${chain} ${tags.branch || tags["addr:suburb"]}`;
        } else if (city && streetPart) {
          name = `${chain} ${city} (${streetPart})`;
        } else if (city) {
          name = `${chain} ${city}`;
        } else if (streetPart) {
          name = `${chain} ${streetPart}`;
        }
      }

      ops.push({
        updateOne: {
          filter: { osmId: `${el.type}/${el.id}` },
          update: {
            $set: {
              osmId: `${el.type}/${el.id}`,
              name,
              chain,
              address,
              city,
              location: { type: "Point", coordinates: [Number(lng), Number(lat)] },
            },
          },
          upsert: true,
        },
      });
    }

    if (ops.length > 0) {
      const result = await Store.bulkWrite(ops);
      totalUpserted += result.upsertedCount;
      totalModified += result.modifiedCount;
    }

    await new Promise((r) => setTimeout(r, 3000));
  }

  const totalInDb = await Store.countDocuments();
  console.log(`\nSync complete! New: ${totalUpserted}, Updated: ${totalModified}. Total in DB: ${totalInDb}`);
  await mongoose.disconnect();
}

importAllStores().catch((err) => {
  console.error(err);
  process.exit(1);
});