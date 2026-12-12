import mongoose from "mongoose"

const usageSchema = new mongoose.Schema({
  scope: { type: String, required: true, unique: true, index: true },
  usageDate: { type: String, default: null },
  dailyRequestCount: { type: Number, default: 0 },
  dailyTokenEstimate: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now }
}, { versionKey: false })

export default mongoose.model("Usage", usageSchema)
