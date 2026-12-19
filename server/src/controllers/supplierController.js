
const { z } = require("zod");
const Supplier = require("../models/Supplier");
const Product = require("../models/Product");
const mongoose = require("mongoose");

const supplierSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.union([
    z.string().trim().email(),
    z.literal(""),
  ]).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
});

const updateSchema = supplierSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one valid field must be provided",
  });

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const createSupplier = async (req, res, next) => {
  try {
    const result = supplierSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid supplier details",
        errors: result.error.issues,
      });
    }

    const data = result.data;

    if (data.email === "") {
      delete data.email;
    }

    const supplier = await Supplier.create(data);

    return res.status(201).json({
      message: "Supplier created successfully",
      supplier,
    });
  } catch (error) {
    next(error);
  }
};

const getSuppliers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = { isActive: true };

    if (req.query.search) {
      const search = req.query.search.trim().slice(0, 80);
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
      ];
    }

    const [suppliers, total] = await Promise.all([
      Supplier.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Supplier.countDocuments(filter),
    ]);

    return res.status(200).json({
      suppliers,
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

const getSupplierById = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!supplier) {
      return res.status(404).json({
        message: "Supplier not found",
      });
    }

    return res.status(200).json({ supplier });
  } catch (error) {
    next(error);
  }
};

const updateSupplier = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid supplier ID",
      });
    }

    const result = updateSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid supplier update details",
        errors: result.error.issues,
      });
    }

    const updates = result.data;

    if (updates.email === "") {
      updates.email = undefined;
    }

    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    if (!supplier) {
      return res.status(404).json({
        message: "Supplier not found",
      });
    }

    return res.status(200).json({
      message: "Supplier updated successfully",
      supplier,
    });
  } catch (error) {
    next(error);
  }
};

const deleteSupplier = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!supplier) {
      return res.status(404).json({
        message: "Supplier not found",
      });
    }

    const linkedProducts = await Product.countDocuments({
      supplier: supplier._id,
      isActive: true,
    });

    if (linkedProducts > 0) {
      return res.status(409).json({
        message: "Cannot archive a supplier linked to active products",
      });
    }

    supplier.isActive = false;
    await supplier.save();

    return res.status(200).json({
      message: "Supplier archived successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSupplier,
  getSuppliers,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
};
