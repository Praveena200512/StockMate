
process.env.JWT_SECRET = "stockmate-test-secret-key";

const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../../src/app");
const User = require("../../src/models/User");
const Product = require("../../src/models/Product");

const {
  connectTestDB,
  disconnectTestDB,
} = require("../config/database");

let adminToken;
let staffToken;

const createToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

const testProduct = {
  name: "Laptop",
  sku: "LAP001",
  category: "Electronics",
  price: 50000,
  reorderLevel: 10,
};

const createProduct = async (overrides = {}) => {
  return Product.create({
    ...testProduct,
    ...overrides,
  });
};

beforeAll(async () => {
  await connectTestDB();
  await User.init();
  await Product.init();
}, 180000);

beforeEach(async () => {
  await Product.deleteMany({});
  await User.deleteMany({});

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
});

afterAll(async () => {
  await disconnectTestDB();
});

describe("Products API", () => {
  test("POST /api/products should create a product as admin", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(testProduct);

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Product created successfully");
    expect(response.body.product.name).toBe("Laptop");
    expect(response.body.product.sku).toBe("LAP001");
    expect(response.body.product.quantity).toBe(0);
  });

  test("POST /api/products should reject invalid product details", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "A",
        sku: "L",
        category: "X",
        price: -100,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid product details");
  });

  test("POST /api/products should reject duplicate SKU", async () => {
    await createProduct();

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(testProduct);

    expect(response.statusCode).toBe(409);
  });

  test("POST /api/products should reject staff users", async () => {
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${staffToken}`)
      .send(testProduct);

    expect(response.statusCode).toBe(403);
    expect(response.body.message).toBe(
      "You do not have permission to perform this action"
    );
  });

  test("GET /api/products should return active products", async () => {
    await createProduct();

    const response = await request(app)
      .get("/api/products")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.products).toHaveLength(1);
    expect(response.body.products[0].name).toBe("Laptop");
    expect(response.body.pagination.total).toBe(1);
  });

  test("GET /api/products should search products", async () => {
    await createProduct();
    await createProduct({
      name: "Mobile Phone",
      sku: "MOB001",
    });

    const response = await request(app)
      .get("/api/products?search=Laptop")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.products).toHaveLength(1);
    expect(response.body.products[0].name).toBe("Laptop");
  });

  test("GET /api/products should filter by category", async () => {
    await createProduct();

    await createProduct({
      name: "Office Chair",
      sku: "CHR001",
      category: "Furniture",
    });

    const response = await request(app)
      .get("/api/products?category=Electronics")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.products).toHaveLength(1);
    expect(response.body.products[0].category).toBe("Electronics");
  });

  test("GET /api/products/:id should return a product", async () => {
    const product = await createProduct();

    const response = await request(app)
      .get(`/api/products/${product._id}`)
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.product.name).toBe("Laptop");
  });

  test("GET /api/products/:id should reject invalid product ID", async () => {
    const response = await request(app)
      .get("/api/products/invalid-id")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid product ID");
  });

  test("PUT /api/products/:id should update a product as admin", async () => {
    const product = await createProduct();

    const response = await request(app)
      .put(`/api/products/${product._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Laptop",
        price: 60000,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Product updated successfully");
    expect(response.body.product.name).toBe("Updated Laptop");
    expect(response.body.product.price).toBe(60000);
  });

  test("PUT /api/products/:id should prevent direct quantity updates", async () => {
    const product = await createProduct();

    const response = await request(app)
      .put(`/api/products/${product._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        quantity: 50,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Product quantity can only be changed through stock movements"
    );
  });

  test("PUT /api/products/:id should reject staff users", async () => {
    const product = await createProduct();

    const response = await request(app)
      .put(`/api/products/${product._id}`)
      .set("Authorization", `Bearer ${staffToken}`)
      .send({
        name: "Updated Laptop",
      });

    expect(response.statusCode).toBe(403);
  });

  test("DELETE /api/products/:id should archive a product", async () => {
    const product = await createProduct();

    const response = await request(app)
      .delete(`/api/products/${product._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Product archived successfully");

    const archivedProduct = await Product.findById(product._id);

    expect(archivedProduct.isActive).toBe(false);
  });

  test("GET /api/products should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/products");

    expect(response.statusCode).toBe(401);
  });
});
