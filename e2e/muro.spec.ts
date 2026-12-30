import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  field,
  goHome,
  openAs,
  openDetails,
  sessionMenu,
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
  await openAs(page, accounts, email, "/");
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
  expect(new URL(page.url()).searchParams.get("cursor")).toMatch(/Z_\d+$/);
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
  await openAs(page, accounts, email, "/");
  await expect(sessionMenu(page)).toBeVisible();

  await page.getByRole("link", { name: "Nueva publicación" }).click();
  await field(page, "Título").fill(`Original ${marker}`);
  await field(page, "Contenido").fill("Contenido.");
  await page
    .getByRole("combobox", { name: "Categoría" })
    .selectOption({ label: "Buenas prácticas" });
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page).toHaveURL(/\/posts\/\d+$/);
  await goHome(page);
  await expect(posts(page, marker)).toHaveText(`Original ${marker}`);

  await posts(page, marker).click();
  await openDetails(page);
  await page.getByRole("link", { name: "Editar" }).click();
  await field(page, "Título").fill(`Corregida ${marker}`);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(/\/posts\/\d+$/);
  await goHome(page);
  await expect(posts(page, marker)).toHaveText(`Corregida ${marker}`);

  await posts(page, marker).click();
  await openDetails(page);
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
  await openAs(page, accounts, email, "/");
  await expect(sessionMenu(page)).toBeVisible();
  await accounts.publish(email, ["Una publicación cualquiera"]);

  for (const cursor of ["x", "2026-12-29T00:00:00Z,id.gt.0_1", "_"]) {
    await page.goto(`/?cursor=${encodeURIComponent(cursor)}`);
    await expect(
      page.getByRole("link", { name: "Una publicación cualquiera" }).first(),
    ).toBeVisible();
  }
  await page.goto("/?cursor=2001-01-01T00:00:00Z_1");
  await expect(page.getByText("No hay más publicaciones")).toBeVisible();
});

test("cada tarjeta muestra la mejor respuesta, se guarda y lleva a responder", async ({
  page,
  accounts,
}) => {
  const marker = randomUUID().slice(0, 8);
  const ana = await accounts.create("Prueba Ana Muro", { status: "active" });
  const beto = await accounts.create("Prueba Beto Muro", { status: "active" });
  const [waiting, talking, solved] = await accounts.publish(ana, [
    `Sin nadie ${marker}`,
    `Conversada ${marker}`,
    `Resuelta ${marker}`,
  ]);
  await accounts.createPost(beto, {
    title: `Con código ${marker}`,
    kind: "contribution",
    body: "Así **quedó**:\n\n```ts\nawait page.click();\n```",
  });
  await accounts.reply(ana, waiting, "Sigo buscando");
  const first = await accounts.reply(beto, talking, "Una primera idea");
  await accounts.reply(ana, talking, "Un comentario no cuenta", first);
  await accounts.reply(beto, talking, "Prueba con *Newman*");
  await accounts.reply(ana, talking, "Gracias, lo intento");
  const solution = await accounts.reply(beto, solved, "Era la zona horaria");
  await accounts.reply(beto, solved, "Me alegra");
  const { client } = await accounts.sessionFor(ana);
  const marked = await client.rpc("set_solution", {
    post_id: solved,
    reply_id: solution,
  });
  expect(marked.error).toBeNull();

  await openAs(page, accounts, beto, `/`);
  const card = (title: string) =>
    page
      .getByRole("list", { name: "Publicaciones" })
      .getByRole("listitem")
      .filter({ hasText: `${title} ${marker}` });

  await expect(card("Conversada")).toContainText("En conversación");
  await expect(card("Conversada")).toContainText("Prueba con Newman");
  await expect(card("Conversada")).not.toContainText("Gracias, lo intento");
  await expect(
    card("Conversada").getByRole("link", { name: "Ver las otras 2 respuestas" }),
  ).toBeVisible();
  await expect(card("Resuelta")).toContainText("Solución");
  await expect(card("Resuelta")).toContainText("Era la zona horaria");
  await expect(card("Con código")).toContainText("Así quedó:");
  await expect(card("Con código")).toContainText("await page.click();");
  await expect(card("Con código")).toContainText("Aporte");
  await expectAccessible(page);

  // Se guarda sin salir del muro, y sigue guardada al volver.
  const save = card("Resuelta").getByRole("button");
  await expect(save).toHaveAccessibleName("Guardar en favoritos");
  await save.click();
  await expect(save).toHaveAccessibleName("Quitar de favoritos");
  await expect(save).toBeFocused();
  await expect(save).toHaveAttribute("aria-disabled", "false");
  await page.reload();
  await expect(save).toHaveAccessibleName("Quitar de favoritos");

  // Lo que agregó quien pregunta no es una respuesta.
  await expect(card("Sin nadie")).toContainText(/Sin respuesta hace/);
  await expect(card("Sin nadie")).not.toContainText("Sigo buscando");
  await card("Sin nadie").getByRole("link", { name: "Responder" }).click();
  await expect(page).toHaveURL(`/posts/${waiting}#answer`);
  await expect(field(page, "Escribe una respuesta")).toBeFocused();
});
