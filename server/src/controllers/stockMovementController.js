
const mongoose = require("mongoose");
const { z } = require("zod");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");

const movementSchema = z.object({
  product: z.string().refine(
    (value) => mongoose.isValidObjectId(value),
    "Invalid product ID"
  ),
  type: z.enum(["IN", "OUT", "ADJUST"]),
  quantity: z.coerce.number().positive(),
  adjustmentDirection: z.enum(["INCREASE", "DECREASE"]).optional(),
  reason: z.string().trim().min(3).max(300),
}).superRefine((data, ctx) => {
  if (data.type === "ADJUST" && !data.adjustmentDirection) {
    ctx.addIssue({
      code: "custom",
      path: ["adjustmentDirection"],
      message: "Adjustment direction is required for ADJUST movements",
    });
  }

  if (data.type !== "ADJUST" && data.adjustmentDirection) {
    ctx.addIssue({
      code: "custom",
      path: ["adjustmentDirection"],
      message: "Adjustment direction is only valid for ADJUST movements",
    });
  }
});

const createMovement = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const result = movementSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid stock movement details",
        errors: result.error.issues,
      });
    }

    const {
      product: productId,
      type,
      quantity,
      adjustmentDirection,
      reason,
    } = result.data;

    const isDecrease =
      type === "OUT" ||
      (type === "ADJUST" && adjustmentDirection === "DECREASE");

    let updatedProduct;
    let movement;

    await session.withTransaction(async () => {
      const update = isDecrease
        ? { $inc: { quantity: -quantity } }
        : { $inc: { quantity } };

      const filter = {
        _id: productId,
        isActive: true,
        ...(isDecrease ? { quantity: { $gte: quantity } } : {}),
      };

      updatedProduct = await Product.findOneAndUpdate(
        filter,
        update,
        {
          returnDocument: "after",
          runValidators: true,
          session,
        }
      );

      if (!updatedProduct) {
        const existingProduct = await Product.findOne({
          _id: productId,
          isActive: true,
        }).session(session);

        const error = new Error(
          existingProduct
            ? "Insufficient stock for this movement"
            : "Product not found"
        );

        error.status = existingProduct ? 400 : 404;
        throw error;
      }

      const createdMovements = await StockMovement.create(
        [
          {
            product: productId,
            type,
            quantity,
            adjustmentDirection,
            reason,
            performedBy: req.user._id,
          },
        ],
        { session }
      );

      movement = createdMovements[0];
    });

    return res.status(201).json({
      message: "Stock movement recorded successfully",
      product: updatedProduct,
      movement,
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

const getMovements = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {};

    if (req.query.product) {
      if (!mongoose.isValidObjectId(req.query.product)) {
        return res.status(400).json({
          message: "Invalid product ID",
        });
      }

      filter.product = req.query.product;
    }

    if (req.query.type) {
      if (!["IN", "OUT", "ADJUST"].includes(req.query.type)) {
        return res.status(400).json({
          message: "Invalid movement type",
        });
      }

      filter.type = req.query.type;
    }

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .populate("product", "name sku category")
        .populate("performedBy", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      StockMovement.countDocuments(filter),
    ]);

    return res.status(200).json({
      movements,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getProductMovements = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: req.params.productId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    const movements = await StockMovement.find({
      product: req.params.productId,
    })
      .populate("performedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      product: {
        id: product._id,
        name: product.name,
        sku: product.sku,
        quantity: product.quantity,
      },
      movements,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMovement,
  getMovements,
  getProductMovements,
};
