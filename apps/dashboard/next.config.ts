import type { NextConfig } from "next";
import path from "path";
import dotenv from "dotenv";

// Load root .env from monorepo root first, then .env.local
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;

