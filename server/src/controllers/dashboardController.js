
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");

const getDashboardStats = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalProducts,
      stockValueResult,
      lowStockProducts,
      movementSummary,
      totalMovements,
      recentMovements,
    ] = await Promise.all([
      Product.countDocuments({ isActive: true }),

      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            total: {
              $sum: { $multiply: ["$price", "$quantity"] },
            },
          },
        },
      ]),

      Product.find({
        isActive: true,
        $expr: { $lte: ["$quantity", "$reorderLevel"] },
      })
        .select("name quantity reorderLevel")
        .sort({ quantity: 1 })
        .limit(5)
        .lean(),

      StockMovement.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: {
              date: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                },
              },
              type: "$type",
            },
            totalQuantity: { $sum: "$quantity" },
          },
        },
        { $sort: { "_id.date": 1 } },
      ]),

      StockMovement.countDocuments({
        createdAt: { $gte: thirtyDaysAgo },
      }),

      StockMovement.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("product", "name")
        .populate("performedBy", "name role")
        .lean(),
    ]);

    const movementsByDate = {};

    for (const item of movementSummary) {
      const date = item._id.date;

      if (!movementsByDate[date]) {
        movementsByDate[date] = {
          date,
          IN: 0,
          OUT: 0,
          ADJUST: 0,
        };
      }

      movementsByDate[date][item._id.type] =
        item.totalQuantity;
    }

    res.status(200).json({
      success: true,

      stats: {
        totalProducts,
        totalStockValue: stockValueResult[0]?.total || 0,
        lowStockCount: await Product.countDocuments({
          isActive: true,
          $expr: { $lte: ["$quantity", "$reorderLevel"] },
        }),
        totalMovements,
      },

      movementSummary: Object.values(movementsByDate),
      lowStockProducts,
      recentMovements,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
