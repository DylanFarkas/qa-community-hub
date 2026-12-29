import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  field,
  sessionMenu,
  signIn,
  test,
} from "./support/test";

/** Enlaces a las publicaciones de esta prueba; otras pueden publicar a la vez. */
function posts(page: Page, marker: string) {
  return page
    .getByRole("list", { name: "Publicaciones" })
    .getByRole("link", { name: new RegExp(marker) });
}

test("el muro va de la más reciente a la más antigua, sin saltos ni repetidas", async ({
  page,
  accounts,
}) => {
  const marker = randomUUID().slice(0, 8);
  const email = await accounts.create("Prueba Muro", { status: "active" });
  const titles = Array.from(
    { length: 25 },
    (_, index) => `Publicación ${index + 1} de ${marker}`,
  );
  await accounts.publish(email, titles);
  await page.goto("/");
  await signIn(page, email, accounts.password);
  await expect(posts(page, marker).first()).toHaveText(titles[24]);
  await expect(page).toHaveTitle("Publicaciones · Calidosos QA Hub");
  await expect(
    page.getByRole("link", { name: "Volver a las más recientes" }),
  ).toHaveCount(0);
  await expectAccessible(page);

  const seen = await posts(page, marker).allTextContents();
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.length).toBeLessThanOrEqual(20);

  // Alguien publica mientras se lee: la página siguiente no se corre.
  await accounts.publish(email, [`Recién llegada ${marker}`]);

  while (seen.length < titles.length) {
    await page.getByRole("link", { name: "Ver más antiguas" }).click();
    const next = titles[titles.length - seen.length - 1];
    await expect(posts(page, marker).first()).toHaveText(next);
    seen.push(...(await posts(page, marker).allTextContents()));
  }
  expect(seen).toEqual(titles.toReversed());
  expect(new URL(page.url()).searchParams.get("before")).toMatch(/Z_\d+$/);
  // Cada página empieza desde arriba.
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeLessThan(200);
  await expectAccessible(page);

  await page.getByRole("link", { name: "Volver a las más recientes" }).click();
  await expect(page).toHaveURL("/");
  await expect(posts(page, marker).first()).toHaveText(
    `Recién llegada ${marker}`,
  );
});

test("el muro refleja lo que se publica, edita y elimina", async ({
  page,
  accounts,
}) => {
  const marker = randomUUID().slice(0, 8);
  const email = await accounts.create("Prueba Cambios", { status: "active" });
  await page.goto("/");
  await signIn(page, email, accounts.password);
  await expect(sessionMenu(page)).toBeVisible();
  const home = page.getByRole("link", { name: "Calidosos QA Hub" });

  await page.getByRole("link", { name: "Nueva publicación" }).click();
  await field(page, "Título").fill(`Original ${marker}`);
  await field(page, "Contenido").fill("Contenido.");
  await page
    .getByRole("combobox", { name: "Categoría" })
    .selectOption({ label: "Buenas prácticas" });
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page).toHaveURL(/\/posts\/\d+$/);
  await home.click();
  await expect(posts(page, marker)).toHaveText(`Original ${marker}`);

  await posts(page, marker).click();
  await page.getByRole("link", { name: "Editar" }).click();
  await field(page, "Título").fill(`Corregida ${marker}`);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(/\/posts\/\d+$/);
  await home.click();
  await expect(posts(page, marker)).toHaveText(`Corregida ${marker}`);

  await posts(page, marker).click();
  await page.getByRole("button", { name: "Eliminar" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Publicaciones" }),
  ).toBeVisible();
  await expect(posts(page, marker)).toHaveCount(0);
});

test("una dirección con un cursor inválido muestra el muro", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Cursor", { status: "active" });
  await page.goto("/");
  await signIn(page, email, accounts.password);
  await expect(sessionMenu(page)).toBeVisible();
  await accounts.publish(email, ["Una publicación cualquiera"]);

  for (const before of ["x", "2026-12-29T00:00:00Z,id.gt.0_1", "_"]) {
    await page.goto(`/?before=${encodeURIComponent(before)}`);
    await expect(
      page.getByRole("link", { name: "Una publicación cualquiera" }).first(),
    ).toBeVisible();
  }
  await page.goto("/?before=2001-01-01T00:00:00Z_1");
  await expect(
    page.getByText("No hay publicaciones más antiguas."),
  ).toBeVisible();
});
