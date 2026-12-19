
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");

const getInventoryReport = async (req, res, next) => {
  try {
    const [products, movementSummary, totalMovements] =
      await Promise.all([
        Product.find({ isActive: true })
          .select("name sku category price quantity reorderLevel")
          .sort({ createdAt: -1 })
          .lean(),

        StockMovement.aggregate([
          {
            $group: {
              _id: "$type",
              totalQuantity: { $sum: "$quantity" },
            },
          },
        ]),

        StockMovement.countDocuments(),
      ]);

    const summary = {
      stockIn: 0,
      stockOut: 0,
      totalMovements,
    };

    for (const movement of movementSummary) {
      if (movement._id === "IN") {
        summary.stockIn = movement.totalQuantity;
      }

      if (movement._id === "OUT") {
        summary.stockOut = movement.totalQuantity;
      }
    }

    return res.status(200).json({
      success: true,
      products,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getInventoryReport };
