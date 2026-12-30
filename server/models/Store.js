import mongoose from "mongoose";

const storeSchema = new mongoose.Schema(
  {
    osmId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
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
    city: { type: String, default: "" },
    hasLooseCandy: { type: Boolean, default: true },
    noCandyReports: { type: Number, default: 0 },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
  },
  { timestamps: true }
);

storeSchema.index({ location: "2dsphere" });

export default mongoose.model("Store", storeSchema);