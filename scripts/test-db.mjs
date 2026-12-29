// Ejecuta las pruebas pgTAP de supabase/tests en el proyecto de Supabase de
// .env.local. Cada archivo corre en una transacción que se revierte, así que
// no deja datos. Requiere haber iniciado sesión con `supabase login`.
//
//   npm run test:db
//   npm run test:db -- --draft supabase/migrations/<archivo>.sql
//
// Con --draft se prueba una migración sin aplicarla.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { getProjectRef } from "./project-ref.mjs";

const TESTS_DIR = "supabase/tests";
// Funciones de pgTAP que devuelven una línea de resultado.
const ASSERTION =
  /^select (?=(?:plan|ok|is|isnt|matches|results_eq|set_eq|is_empty|isnt_empty|throws_ok|lives_ok|has_\w+|\* from finish)\()/gm;

// Las pruebas publican en "Otros", que un administrador podría renombrar o
// desactivar.
const CATEGORY = `insert into public.categories (name, position)
values ('Otros', 1000)
on conflict (lower(name)) do update
  set name = excluded.name, position = excluded.position, is_active = true;`;

const { values } = parseArgs({
  options: { draft: { type: "string", multiple: true, default: [] } },
});

const projectRef = getProjectRef();

/** Guarda cada resultado en una tabla temporal y los devuelve juntos. */
function wrap(sql, name) {
  const body = sql.trim();
  if (!/^begin;/.test(body) || !/\nrollback;$/.test(body) || /^\s*commit\b/im.test(body)) {
    throw new Error(`${name} debe empezar con "begin;", terminar con "rollback;" y no hacer commit.`);
  }
  const drafts = values.draft.map((file) => readFileSync(file, "utf8"));
  const setup = `begin;
${drafts.join("\n")}
${CATEGORY}
create temp table tap_output (id bigint generated always as identity, line text);
grant all on tap_output to public;
`;
  return body
    .replace(/^begin;/, () => setup)
    .replace(ASSERTION, "insert into tap_output (line) select ")
    .replace(/\nrollback;$/, "\nselect line from tap_output order by id;\nrollback;");
}

function run(sql) {
  const dir = mkdtempSync(join(tmpdir(), "test-db-"));
  const file = join(dir, "test.sql");
  try {
    writeFileSync(file, sql);
    const output = execFileSync(
      "supabase",
      ["db", "query", `--remote=${projectRef}`, "--file", file, "--output-format", "json", "--yes"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    return JSON.parse(output.slice(output.indexOf("{"), output.lastIndexOf("}") + 1));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Realtime crea las tablas de sus mensajes cuando alguien se conecta. Sin
 * ellas no se puede probar qué se anuncia.
 */
async function wakeRealtime() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } =
    process.env;
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const status = await new Promise((resolve) => {
    supabase.channel("test-db").subscribe(resolve);
  });
  await supabase.removeAllChannels();
  supabase.realtime.disconnect();
  if (status !== "SUBSCRIBED") console.warn(`Realtime no respondió: ${status}`);
}

await wakeRealtime();

let failed = false;
for (const name of readdirSync(TESTS_DIR).filter((f) => f.endsWith(".sql")).sort()) {
  console.log(`\n${name}`);
  try {
    const { rows } = run(wrap(readFileSync(join(TESTS_DIR, name), "utf8"), name));
    const lines = rows.map((row) => row.line);
    const planned = Number(lines[0]?.match(/^1\.\.(\d+)$/)?.[1]);
    const passed = lines.filter((line) => /^ok /.test(line)).length;
    for (const line of lines.slice(1)) {
      console.log(line.replace(/^ok \d+ - /, "  ✓ ").replace(/^not ok \d+ - /, "  ✗ "));
    }
    console.log(`  ${passed} de ${planned} correctas`);
    if (!planned || passed !== planned) failed = true;
  } catch (error) {
    failed = true;
    console.error(`  ✗ ${[error.stdout, error.stderr].filter(Boolean).join("\n").trim() || error.message}`);
  }
}
process.exit(failed ? 1 : 0);
