import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../src/index";

// Mock Twilio
vi.mock("twilio/lib/jwt/AccessToken", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      identity: "",
      addGrant: vi.fn(),
      toJwt: vi.fn().mockReturnValue("mock-jwt-token"),
    })),
  };
});

vi.mock("twilio/lib/jwt/AccessToken/VideoGrant", () => {
  return {
    default: vi.fn(),
  };
});

describe("Video API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/video/token", () => {
    it("should generate a token with valid input", async () => {
      const response = await request(app)
        .post("/api/video/token")
        .send({
          identity: "test-user",
          room: "test-room",
          ttlMinutes: 60,
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("token");
      expect(response.body).toHaveProperty("identity", "test-user");
      expect(response.body).toHaveProperty("room", "test-room");
      expect(response.body).toHaveProperty("expiresAt");
    });

    it("should return 400 for invalid input", async () => {
      const response = await request(app)
        .post("/api/video/token")
        .send({
          identity: "",
          room: "test-room",
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error", "Bad Request");
    });

    it("should use default TTL when not provided", async () => {
      const response = await request(app)
        .post("/api/video/token")
        .send({
          identity: "test-user",
          room: "test-room",
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("token");
    });
  });

  describe("GET /health", () => {
    it("should return health status", async () => {
      const response = await request(app).get("/health");

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("status", "ok");
      expect(response.body).toHaveProperty("timestamp");
    });
  });
});
