
process.env.JWT_SECRET = "stockmate-test-secret-key";

const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../../src/app");
const User = require("../../src/models/User");
const Supplier = require("../../src/models/Supplier");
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

const testSupplier = {
  name: "ABC Technologies",
  email: "abc@example.com",
  phone: "9876543210",
  address: "Hyderabad",
};

const createSupplier = async (overrides = {}) => {
  return Supplier.create({
    ...testSupplier,
    ...overrides,
  });
};

const createLinkedProduct = async (supplierId) => {
  return Product.create({
    name: "Laptop",
    sku: "LAP001",
    category: "Electronics",
    price: 50000,
    quantity: 10,
    supplier: supplierId,
  });
};

beforeAll(async () => {
  await connectTestDB();
  await User.init();
  await Supplier.init();
  await Product.init();
}, 60000);

beforeEach(async () => {
  await Product.deleteMany({});
  await Supplier.deleteMany({});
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

describe("Suppliers API", () => {
  test("POST /api/suppliers should create a supplier as admin", async () => {
    const response = await request(app)
      .post("/api/suppliers")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(testSupplier);

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Supplier created successfully");
    expect(response.body.supplier.name).toBe("ABC Technologies");
    expect(response.body.supplier.email).toBe("abc@example.com");
  });

  test("POST /api/suppliers should reject invalid supplier details", async () => {
    const response = await request(app)
      .post("/api/suppliers")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "A",
        email: "invalid-email",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid supplier details");
  });

  test("POST /api/suppliers should allow an empty email", async () => {
    const response = await request(app)
      .post("/api/suppliers")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Local Supplier",
        email: "",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.supplier.name).toBe("Local Supplier");
  });

  test("POST /api/suppliers should reject staff users", async () => {
    const response = await request(app)
      .post("/api/suppliers")
      .set("Authorization", `Bearer ${staffToken}`)
      .send(testSupplier);

    expect(response.statusCode).toBe(403);
  });

  test("GET /api/suppliers should return active suppliers", async () => {
    await createSupplier();

    const response = await request(app)
      .get("/api/suppliers")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.suppliers).toHaveLength(1);
    expect(response.body.suppliers[0].name).toBe("ABC Technologies");
    expect(response.body.pagination.total).toBe(1);
  });

  test("GET /api/suppliers should search suppliers", async () => {
    await createSupplier();

    await createSupplier({
      name: "XYZ Traders",
      email: "xyz@example.com",
    });

    const response = await request(app)
      .get("/api/suppliers?search=ABC")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.suppliers).toHaveLength(1);
    expect(response.body.suppliers[0].name).toBe("ABC Technologies");
  });

  test("GET /api/suppliers should support pagination", async () => {
    await createSupplier();

    await createSupplier({
      name: "XYZ Traders",
      email: "xyz@example.com",
    });

    const response = await request(app)
      .get("/api/suppliers?page=1&limit=1")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.suppliers).toHaveLength(1);
    expect(response.body.pagination.limit).toBe(1);
    expect(response.body.pagination.total).toBe(2);
    expect(response.body.pagination.totalPages).toBe(2);
  });

  test("GET /api/suppliers/:id should return a supplier", async () => {
    const supplier = await createSupplier();

    const response = await request(app)
      .get(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.supplier.name).toBe("ABC Technologies");
  });

  test("GET /api/suppliers/:id should reject invalid supplier ID", async () => {
    const response = await request(app)
      .get("/api/suppliers/invalid-id")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid supplier ID");
  });

  test("GET /api/suppliers/:id should return 404 for missing supplier", async () => {
    const supplier = await createSupplier();

    await Supplier.deleteOne({ _id: supplier._id });

    const response = await request(app)
      .get(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Supplier not found");
  });

  test("PUT /api/suppliers/:id should update a supplier as admin", async () => {
    const supplier = await createSupplier();

    const response = await request(app)
      .put(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Technologies",
        phone: "9999999999",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Supplier updated successfully");
    expect(response.body.supplier.name).toBe("Updated Technologies");
    expect(response.body.supplier.phone).toBe("9999999999");
  });

  test("PUT /api/suppliers/:id should reject invalid update details", async () => {
    const supplier = await createSupplier();

    const response = await request(app)
      .put(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        unknownField: "Invalid",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid supplier update details");
  });

  test("PUT /api/suppliers/:id should reject invalid supplier ID", async () => {
    const response = await request(app)
      .put("/api/suppliers/invalid-id")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Supplier",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid supplier ID");
  });

  test("PUT /api/suppliers/:id should reject staff users", async () => {
    const supplier = await createSupplier();

    const response = await request(app)
      .put(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${staffToken}`)
      .send({
        name: "Updated Supplier",
      });

    expect(response.statusCode).toBe(403);
  });

  test("DELETE /api/suppliers/:id should prevent archiving linked suppliers", async () => {
    const supplier = await createSupplier();

    await createLinkedProduct(supplier._id);

    const response = await request(app)
      .delete(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe(
      "Cannot archive a supplier linked to active products"
    );
  });

  test("DELETE /api/suppliers/:id should archive an unlinked supplier", async () => {
    const supplier = await createSupplier();

    const response = await request(app)
      .delete(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Supplier archived successfully");

    const archivedSupplier = await Supplier.findById(supplier._id);

    expect(archivedSupplier.isActive).toBe(false);
  });

  test("DELETE /api/suppliers/:id should reject invalid supplier ID", async () => {
    const response = await request(app)
      .delete("/api/suppliers/invalid-id")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid supplier ID");
  });

  test("DELETE /api/suppliers/:id should reject staff users", async () => {
    const supplier = await createSupplier();

    const response = await request(app)
      .delete(`/api/suppliers/${supplier._id}`)
      .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(403);
  });

  test("GET /api/suppliers should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/suppliers");

    expect(response.statusCode).toBe(401);
  });
});
