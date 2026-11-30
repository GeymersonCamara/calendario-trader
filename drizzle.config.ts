import { config as loadEnv } from "dotenv";
import { defineConfig } from "drizzle-kit";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

const url = process.env.DATABASE_URL;
if (!url || url === "pglite") {
  throw new Error(
    "db:push vale para o Neon. No teste local, DATABASE_URL=pglite cria o banco sozinho. Troque pela connection string só quando for publicar.",
  );
}

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
});
