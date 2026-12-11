import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_ORIGIN: z.string().default("http://localhost:5173"),
  JWT_SECRET: z
    .string()
    .min(16)
    .default("safenest-dev-only-change-this-secret-key-before-prod"),
  SESSION_TTL_MINUTES: z.coerce.number().int().positive().default(60),
  DATA_PROVIDER: z.enum(["local", "supabase"]).default("local"),
  LOCAL_DB_PATH: z.string().default("./data/safenest-dev.sqlite"),
  ESCALATION_UNASSIGNED_HOURS: z.coerce.number().positive().default(4),
  ESCALATION_REFERRAL_RESPONSE_HOURS: z.coerce.number().positive().default(12),
  SUPABASE_URL: z.string().optional().default(""),
  SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  SUPABASE_STORAGE_BUCKET: z.string().default("case-attachments"),
  EMAIL_PROVIDER: z.enum(["none", "resend"]).default("none"),
  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().default("SafeNest Support <noreply@safenest.example>"),
  TWILIO_ACCOUNT_SID: z.string().optional().default(""),
  TWILIO_AUTH_TOKEN: z.string().optional().default(""),
  TWILIO_FROM_NUMBER: z.string().optional().default(""),
  AI_PROVIDER: z.enum(["none", "gemini", "openai"]).default("none"),
  GEMINI_API_KEY: z.string().optional().default(""),
  OPENAI_API_KEY: z.string().optional().default(""),
});

export const env = envSchema.parse(process.env);

export const integrationStatus = {
  dataProvider: env.DATA_PROVIDER,
  supabaseConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY),
  supabaseServiceRoleConfigured: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
  supabaseUrl: env.SUPABASE_URL || null,
  emailConfigured: env.EMAIL_PROVIDER === "resend" && Boolean(env.RESEND_API_KEY),
  smsConfigured: Boolean(
    env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER
  ),
  aiConfigured:
    (env.AI_PROVIDER === "gemini" && Boolean(env.GEMINI_API_KEY)) ||
    (env.AI_PROVIDER === "openai" && Boolean(env.OPENAI_API_KEY)),
  aiProvider: env.AI_PROVIDER,
  mapsProvider: "OpenStreetMap + Leaflet (Active, No Key Required)",
};
