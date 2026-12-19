
const { z } = require("zod");
const Product = require("../models/Product");
const Supplier = require("../models/Supplier");
const mongoose = require("mongoose"); // ADDED

// ADDED
const isValidId = (id) => /^[a-fA-F0-9]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  sku: z.string().trim().min(2).max(50),
  category: z.string().trim().min(2).max(80),
  price: z.coerce.number().min(0),
  reorderLevel: z.coerce.number().min(0).default(10),
  supplier: z.string().optional().nullable(),
});

const updateSchema = productSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one valid field must be provided",
  });

const validateSupplier = async (supplierId) => {
  if (supplierId === undefined || supplierId === null || supplierId === "") {
    return { valid: true };
  }

  if (!/^[a-fA-F0-9]{24}$/.test(supplierId)) {
    return {
      valid: false,
      message: "Invalid supplier ID",
    };
  }

  const supplier = await Supplier.findOne({
    _id: supplierId,
    isActive: true,
  });

  if (!supplier) {
    return {
      valid: false,
      message: "Supplier not found or archived",
    };
  }

  return { valid: true };
};

const createProduct = async (req, res, next) => {
  try {
    const result = productSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid product details",
        errors: result.error.issues,
      });
    }

    const data = result.data;

    const supplierCheck = await validateSupplier(data.supplier);

    if (!supplierCheck.valid) {
      return res.status(400).json({
        success: false,
        message: supplierCheck.message,
      });
    }

    const existing = await Product.findOne({
      sku: data.sku.toUpperCase(),
    });

    if (existing) {
      return res.status(409).json({
        message: "A product with this SKU already exists",
      });
    }

    const product = await Product.create({
      ...data,
      sku: data.sku.toUpperCase(),
      quantity: 0,
    });

    return res.status(201).json({
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "SKU already exists",
      });
    }
    next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = { isActive: true };

    if (req.query.category) {
      filter.category = req.query.category;
    }

    if (req.query.lowStock === "true") {
      filter.$expr = { $lte: ["$quantity", "$reorderLevel"] };
    }

    if (req.query.search) {
      const search = req.query.search.trim().slice(0, 80);
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { sku: { $regex: escaped, $options: "i" } },
      ];
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("supplier", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      products,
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

const getProductById = async (req, res, next) => {
  try {
    // ADDED: Validate product ID
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true,
    }).populate("supplier", "name email");

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    return res.status(200).json({ product });
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    // ADDED: Validate product ID
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    // Quantity must only be changed through stock movements.
    if (
      req.body &&
      Object.prototype.hasOwnProperty.call(req.body, "quantity")
    ) {
      return res.status(400).json({
        success: false,
        message: "Product quantity can only be changed through stock movements",
      });
    }

    const result = updateSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid product update details",
        errors: result.error.issues,
      });
    }

    const updates = result.data;

    const supplierCheck = await validateSupplier(updates.supplier);

    if (!supplierCheck.valid) {
      return res.status(400).json({
        success: false,
        message: supplierCheck.message,
      });
    }

    if (updates.sku) {
      updates.sku = updates.sku.toUpperCase();
    }

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "SKU already exists",
      });
    }

    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    // ADDED: Validate product ID
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      { $set: { isActive: false } },
      { returnDocument: "after" }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    return res.status(200).json({
      message: "Product archived successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};