// Genera los tipos de TypeScript a partir de la base de datos.
// Ejecutar después de aplicar una migración: npm run db:types
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { getProjectRef } from "./project-ref.mjs";

const types = execFileSync(
  "supabase",
  ["gen", "types", "typescript", `--remote=${getProjectRef()}`, "--schema", "public"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);
writeFileSync("src/lib/supabase/database.types.ts", types);
