const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd(), true);

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

module.exports = {
  schema: "./utils/schema.js",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL },
};
