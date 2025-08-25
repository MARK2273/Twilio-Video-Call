import { vi } from "vitest";

// Mock environment variables
process.env.NODE_ENV = "test";
process.env.PORT = "4000";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.TWILIO_ACCOUNT_SID = "ACtest123";
process.env.TWILIO_API_KEY_SID = "SKtest123";
process.env.TWILIO_API_KEY_SECRET = "test-secret";
process.env.TWILIO_CHAT_ENABLED = "true";
