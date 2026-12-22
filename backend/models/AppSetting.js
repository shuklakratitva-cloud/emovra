import mongoose from "mongoose";

/** Tiny key/value store for server bookkeeping, e.g. when the weekly summary last went out. */
const appSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const AppSetting = mongoose.models.AppSetting || mongoose.model("AppSetting", appSettingSchema);
export default AppSetting;
