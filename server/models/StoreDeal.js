import mongoose from "mongoose";

const storeDealSchema = new mongoose.Schema(
  {
    storeName: { type: String, required: true, trim: true },
    chain: {
      type: String,
      enum: [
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
      ],
      default: "Other",
    },
    address: { type: String, default: "" },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    pricePerKg: { type: Number, required: true, min: 0.5, max: 50 },
    brand: { type: String, default: "Candyking / Irtokarkit" },
    isWeekendPromo: { type: Boolean, default: false },
    verifiedByReceipt: { type: Boolean, default: false },
    confirmations: { type: Number, default: 1 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

storeDealSchema.index({ location: "2dsphere" });
storeDealSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("StoreDeal", storeDealSchema);