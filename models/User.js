const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "receptionist", "supervisor", "viewer"],
      default: "receptionist",
    },
    permissions: {
      dashboard:     { view: { type: Boolean, default: true } },
      subscriptions: { view: { type: Boolean, default: true }, add: { type: Boolean, default: false }, edit: { type: Boolean, default: false } },
      receipts:      { view: { type: Boolean, default: true }, add: { type: Boolean, default: false } },
      refunds:       { view: { type: Boolean, default: true }, add: { type: Boolean, default: false } },
      customers:     { view: { type: Boolean, default: true } },
      reports:       { view: { type: Boolean, default: true } },
      settings:      { view: { type: Boolean, default: false }, edit: { type: Boolean, default: false } },
      dues:          { view: { type: Boolean, default: true }, edit: { type: Boolean, default: false } },
      users:         { view: { type: Boolean, default: false }, edit: { type: Boolean, default: false } },
    },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date },
    notes: { type: String },
  },
  { timestamps: true }
);

// Default permissions per role
userSchema.statics.defaultPermissions = function (role) {
  const all = { view: true, add: true, edit: true };
  const viewOnly = { view: true, add: false, edit: false };
  const noAccess = { view: false, add: false, edit: false };

  switch (role) {
    case "admin":
      return {
        dashboard:     { view: true },
        subscriptions: { view: true, add: true, edit: true },
        receipts:      { view: true, add: true },
        refunds:       { view: true, add: true },
        customers:     { view: true },
        reports:       { view: true },
        dues:          { view: true, edit: true },
        settings:      { view: true, edit: true },
        users:         { view: true, edit: true },
      };
    case "receptionist":
      return {
        dashboard:     { view: true },
        subscriptions: { view: true, add: true, edit: false },
        receipts:      { view: true, add: true },
        refunds:       { view: true, add: true },
        customers:     { view: true },
        reports:       { view: false },
        dues:          { view: true, edit: false },
        settings:      { view: false, edit: false },
        users:         { view: false, edit: false },
      };
    case "supervisor":
      return {
        dashboard:     { view: true },
        subscriptions: { view: true, add: false, edit: true },
        receipts:      { view: true, add: false },
        refunds:       { view: true, add: false },
        customers:     { view: true },
        reports:       { view: true },
        dues:          { view: true, edit: true },
        settings:      { view: true, edit: false },
        users:         { view: false, edit: false },
      };
    case "viewer":
    default:
      return {
        dashboard:     { view: true },
        subscriptions: { view: true, add: false, edit: false },
        receipts:      { view: true, add: false },
        refunds:       { view: true, add: false },
        customers:     { view: true },
        reports:       { view: true },
        dues:          { view: true, edit: false },
        settings:      { view: false, edit: false },
        users:         { view: false, edit: false },
      };
  }
};

module.exports = mongoose.model("User", userSchema);
