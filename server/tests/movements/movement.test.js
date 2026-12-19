
const request = require("supertest");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const app = require("../../src/app");
const User = require("../../src/models/User");
const Product = require("../../src/models/Product");
const StockMovement = require("../../src/models/StockMovement");

const {
  connectTestDB,
  disconnectTestDB,
} = require("../config/database");

process.env.JWT_SECRET = "stockmate-test-secret-key";

let adminToken;
let staffToken;
let productId;

const createToken = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

const createProduct = async (quantity = 20) => {
  const product = await Product.create({
    name: "Test Laptop",
    sku: `LAP-${Date.now()}-${Math.random()}`,
    category: "Electronics",
    quantity,
    price: 50000,
    lowStockThreshold: 5,
  });

  return product;
};

beforeAll(async () => {
  await connectTestDB();
  await User.init();
  await Product.init();
  await StockMovement.init();
}, 180000);

beforeEach(async () => {
  await User.deleteMany({});
  await Product.deleteMany({});
  await StockMovement.deleteMany({});

  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await User.create({
    name: "Admin User",
    email: "admin@example.com",
    passwordHash,
    role: "admin",
  });

  const staff = await User.create({
    name: "Staff User",
    email: "staff@example.com",
    passwordHash,
    role: "staff",
  });

  adminToken = createToken(admin);
  staffToken = createToken(staff);

  const product = await createProduct();
  productId = product._id.toString();
});

describe("Stock Movements API", () => {
  describe("POST /api/movements", () => {
    test("should record IN movement and increase stock", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "IN",
          quantity: 10,
          reason: "New stock received",
        });

      expect(response.status).toBe(201);
      expect(response.body.product.quantity).toBe(30);
      expect(response.body.movement.type).toBe("IN");
      expect(response.body.movement.quantity).toBe(10);

      expect(await StockMovement.countDocuments()).toBe(1);
    });

    test("should record OUT movement and decrease stock", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "OUT",
          quantity: 5,
          reason: "Items sold",
        });

      expect(response.status).toBe(201);
      expect(response.body.product.quantity).toBe(15);
      expect(response.body.movement.type).toBe("OUT");
    });

    test("should reject OUT movement when stock is insufficient", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "OUT",
          quantity: 50,
          reason: "Items sold",
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Insufficient stock for this movement"
      );

      const product = await Product.findById(productId);

      expect(product.quantity).toBe(20);
      expect(await StockMovement.countDocuments()).toBe(0);
    });

    test("should increase stock using ADJUST INCREASE", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "ADJUST",
          quantity: 8,
          adjustmentDirection: "INCREASE",
          reason: "Stock count correction",
        });

      expect(response.status).toBe(201);
      expect(response.body.product.quantity).toBe(28);
      expect(response.body.movement.adjustmentDirection).toBe("INCREASE");
    });

    test("should decrease stock using ADJUST DECREASE", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "ADJUST",
          quantity: 4,
          adjustmentDirection: "DECREASE",
          reason: "Damaged items correction",
        });

      expect(response.status).toBe(201);
      expect(response.body.product.quantity).toBe(16);
    });

    test("should reject ADJUST without adjustmentDirection", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "ADJUST",
          quantity: 5,
          reason: "Stock correction",
        });

      expect(response.status).toBe(400);
    });

    test("should reject adjustmentDirection for IN movement", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "IN",
          quantity: 5,
          adjustmentDirection: "INCREASE",
          reason: "New stock received",
        });

      expect(response.status).toBe(400);
    });

    test("should reject invalid movement type", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "INVALID",
          quantity: 5,
          reason: "Testing invalid type",
        });

      expect(response.status).toBe(400);
    });

    test("should reject zero quantity", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: productId,
          type: "IN",
          quantity: 0,
          reason: "Testing zero quantity",
        });

      expect(response.status).toBe(400);
    });

    test("should reject invalid product ID", async () => {
      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: "invalid-id",
          type: "IN",
          quantity: 5,
          reason: "Testing invalid product",
        });

      expect(response.status).toBe(400);
    });

    test("should return 404 when product does not exist", async () => {
      const missingId = new (require("mongoose").Types.ObjectId)();

      const response = await request(app)
        .post("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          product: missingId.toString(),
          type: "IN",
          quantity: 5,
          reason: "Testing missing product",
        });

      expect(response.status).toBe(404);
      expect(await StockMovement.countDocuments()).toBe(0);
    });

    test("should reject requests without authentication", async () => {
      const response = await request(app)
        .post("/api/movements")
        .send({
          product: productId,
          type: "IN",
          quantity: 5,
          reason: "New stock received",
        });

      expect(response.status).toBe(401);
    });
  });

  describe("GET /api/movements", () => {
    beforeEach(async () => {
      await StockMovement.create([
        {
          product: productId,
          type: "IN",
          quantity: 10,
          reason: "Stock received",
          performedBy: (await User.findOne({ email: "admin@example.com" }))._id,
        },
        {
          product: productId,
          type: "OUT",
          quantity: 5,
          reason: "Items sold",
          performedBy: (await User.findOne({ email: "admin@example.com" }))._id,
        },
      ]);
    });

    test("should return movement history", async () => {
      const response = await request(app)
        .get("/api/movements")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.movements).toHaveLength(2);
      expect(response.body.pagination.total).toBe(2);
    });

    test("should filter movements by type", async () => {
      const response = await request(app)
        .get("/api/movements?type=IN")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.movements).toHaveLength(1);
      expect(response.body.movements[0].type).toBe("IN");
    });

    test("should reject invalid movement type filter", async () => {
      const response = await request(app)
        .get("/api/movements?type=INVALID")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });

    test("should filter movements by product", async () => {
      const response = await request(app)
        .get(`/api/movements?product=${productId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.movements).toHaveLength(2);
    });

    test("should reject invalid product filter", async () => {
      const response = await request(app)
        .get("/api/movements?product=invalid-id")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });

    test("should support pagination", async () => {
      const response = await request(app)
        .get("/api/movements?page=1&limit=1")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.movements).toHaveLength(1);
      expect(response.body.pagination.total).toBe(2);
      expect(response.body.pagination.totalPages).toBe(2);
    });

    test("should reject requests without authentication", async () => {
      const response = await request(app).get("/api/movements");

      expect(response.status).toBe(401);
    });
  });

  describe("GET /api/movements/product/:productId", () => {
    test("should return movement history for a product", async () => {
      const admin = await User.findOne({ email: "admin@example.com" });

      await StockMovement.create({
        product: productId,
        type: "IN",
        quantity: 10,
        reason: "Stock received",
        performedBy: admin._id,
      });

      const response = await request(app)
        .get(`/api/movements/product/${productId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.product.name).toBe("Test Laptop");
      expect(response.body.movements).toHaveLength(1);
    });

    test("should reject invalid product ID", async () => {
      const response = await request(app)
        .get("/api/movements/product/invalid-id")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });

    test("should return 404 for missing product", async () => {
      const missingId = new (require("mongoose").Types.ObjectId)();

      const response = await request(app)
        .get(`/api/movements/product/${missingId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });

    test("should reject requests without authentication", async () => {
      const response = await request(app)
        .get(`/api/movements/product/${productId}`);

      expect(response.status).toBe(401);
    });
  });
});
