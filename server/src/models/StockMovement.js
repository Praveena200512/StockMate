
const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["IN", "OUT", "ADJUST"],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },
    adjustmentDirection: {
      type: String,
      enum: ["INCREASE", "DECREASE"],
      required: function () {
        return this.type === "ADJUST";
      },
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

stockMovementSchema.index({ createdAt: -1 });
stockMovementSchema.index({ product: 1, createdAt: -1 });
stockMovementSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model(
  "StockMovement",
  stockMovementSchema
);
