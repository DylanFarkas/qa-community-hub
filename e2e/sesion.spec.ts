import type { BrowserContext } from "@playwright/test";
import { expect, field, signIn, test } from "./support/test";

const COOKIE = /^sb-[a-z]+-auth-token(\.\d+)?$/;
const PREFIX = "base64-";

async function readSession(context: BrowserContext) {
  const parts = (await context.cookies())
    .filter(({ name }) => COOKIE.test(name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const value = parts.map((part) => part.value).join("");
  const session = JSON.parse(
    Buffer.from(value.slice(PREFIX.length), "base64url").toString(),
  );
  return { session, parts };
}

/** Reemplaza la sesión del navegador, repartida en las mismas cookies. */
async function writeSession(
  context: BrowserContext,
  { session, parts }: Awaited<ReturnType<typeof readSession>>,
) {
  const value =
    PREFIX + Buffer.from(JSON.stringify(session)).toString("base64url");
  const size = Math.ceil(value.length / parts.length);
  await context.addCookies(
    parts.map((part, index) => ({
      ...part,
      value: value.slice(index * size, (index + 1) * size),
    })),
  );
}

test("una sesión vencida se renueva sin volver a ingresar", async ({
  page,
  context,
  accounts,
}) => {
  const email = await accounts.create("Prueba Vencida", { status: "active" });
  await page.goto("/ingresar");
  await signIn(page, email, accounts.password);
  await expect(page.getByRole("heading", { name: /^Hola/ })).toBeVisible();

  const before = await readSession(context);
  const original = before.session.refresh_token;
  before.session.expires_at = Math.floor(Date.now() / 1000) - 60;
  await writeSession(context, before);

  await page.reload();
  await expect(page.getByRole("heading", { name: /^Hola/ })).toBeVisible();
  const after = await readSession(context);
  expect(after.session.refresh_token).not.toBe(original);
  expect(after.session.expires_at * 1000).toBeGreaterThan(Date.now());
});

test("una sesión con la identidad alterada no se acepta", async ({
  page,
  context,
  accounts,
}) => {
  const email = await accounts.create("Prueba Alterada", { status: "active" });
  await page.goto("/ingresar");
  await signIn(page, email, accounts.password);
  await expect(page.getByRole("heading", { name: /^Hola/ })).toBeVisible();

  // Mismo token, con otro usuario dentro: la firma deja de coincidir.
  const current = await readSession(context);
  const [header, payload, signature] = current.session.access_token.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  claims.sub = "00000000-0000-4000-8000-000000000000";
  const forged = Buffer.from(JSON.stringify(claims)).toString("base64url");
  current.session.access_token = [header, forged, signature].join(".");
  await writeSession(context, current);

  await page.goto("/");
  await expect(page).toHaveURL("/ingresar");
});

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const path of ["/ingresar", "/registro"]) {
    test(`la contraseña no termina en la dirección de ${path}`, async ({
      page,
    }) => {
      await page.goto(path);
      await field(page, "Contraseña")
        .fill("NoDebeVerse#1");
      await page.locator("form button[type=submit]").click();

      expect(page.url()).not.toContain("NoDebeVerse");
    });
  }
});
