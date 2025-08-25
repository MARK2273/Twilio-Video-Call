import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default("4000").transform(Number),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  TWILIO_ACCOUNT_SID: z.string().min(1, "TWILIO_ACCOUNT_SID is required"),
  TWILIO_API_KEY_SID: z.string().min(1, "TWILIO_API_KEY_SID is required"),
  TWILIO_API_KEY_SECRET: z.string().min(1, "TWILIO_API_KEY_SECRET is required"),
  TWILIO_CHAT_ENABLED: z.string().default("true").transform(val => val === "true"),
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;
