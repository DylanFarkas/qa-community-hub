import { expect, field, openAs, test } from "./support/test";

test("al editar, el texto llega con la página y no se pierde lo que se escribe", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Carga", { status: "active" });
  const title = "Un título que ya estaba";
  const id = await accounts.createPost(email, { title, body: "Ya escrito." });
  await openAs(page, accounts, email, "/");

  // El código espera: así se ve lo que llega del servidor.
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  await page.goto(`/posts/${id}/edit`, { waitUntil: "commit" });
  await expect(field(page, "Título")).toHaveValue(title);
  await expect(field(page, "Contenido")).toHaveValue("Ya escrito.");
  await expect(field(page, "Contenido")).not.toBeEditable();

  release();
  await field(page, "Contenido").fill("Ya escrito y corregido.");
  await expect(field(page, "Contenido")).toHaveValue("Ya escrito y corregido.");
  await expect(field(page, "Título")).toHaveValue(title);
});

test("el ingreso no descarga código de más", async ({ page }) => {
  const sizes: Promise<number>[] = [];
  page.on("requestfinished", (request) => {
    if (request.resourceType() !== "script") return;
    sizes.push(request.sizes().then((size) => size.responseBodySize));
  });
  await page.goto("/sign-in", { waitUntil: "networkidle" });

  const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0);
  expect(total).toBeGreaterThan(0);
  // Hoy son unos 250 KB. Con todos los idiomas de zod eran más de 300.
  expect(total / 1024).toBeLessThan(290);
});
