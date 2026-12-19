
process.env.JWT_SECRET = "stockmate-test-secret-key";

const request = require("supertest");
const app = require("../../src/app");
const User = require("../../src/models/User");

const {
  connectTestDB,
  disconnectTestDB,
} = require("../config/database");

beforeAll(async () => {
  console.log("AUTH TEST: Starting MongoDB");
  await connectTestDB();

  console.log("AUTH TEST: MongoDB connected");
  await User.init();

  console.log("AUTH TEST: User model initialized");
}, 60000);

beforeEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await disconnectTestDB();
});

describe("Authentication API", () => {
  const testUser = {
    name: "Test User",
    email: "test@example.com",
    password: "password123",
  };

  test("POST /api/auth/register should register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(testUser);

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Registration successful");
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(testUser.email);
    expect(response.body.user.role).toBe("staff");
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  test("POST /api/auth/register should reject duplicate email", async () => {
    await request(app)
      .post("/api/auth/register")
      .send(testUser);

    const response = await request(app)
      .post("/api/auth/register")
      .send(testUser);

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe(
      "An account with this email already exists"
    );
  });

  test("POST /api/auth/register should reject invalid details", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "A",
        email: "invalid-email",
        password: "123",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Invalid registration details"
    );
  });

  test("POST /api/auth/login should login with valid credentials", async () => {
    await request(app)
      .post("/api/auth/register")
      .send(testUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Login successful");
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(testUser.email);
  });

  test("POST /api/auth/login should reject incorrect password", async () => {
    await request(app)
      .post("/api/auth/register")
      .send(testUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "wrongpassword",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Invalid email or password"
    );
  });

  test("POST /api/auth/login should reject unknown email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: "password123",
      });

    expect(response.statusCode).toBe(401);
  });

  test("GET /api/auth/me should reject requests without token", async () => {
    const response = await request(app)
      .get("/api/auth/me");

    expect(response.statusCode).toBe(401);
  });

  test("GET /api/auth/me should return logged-in user", async () => {
    const registerResponse = await request(app)
      .post("/api/auth/register")
      .send(testUser);

    const token = registerResponse.body.token;

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.user.email).toBe(testUser.email);
    expect(response.body.user.role).toBe("staff");
  });
});
