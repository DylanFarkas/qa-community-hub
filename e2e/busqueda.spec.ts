import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, expectAccessible, openAs, test } from "./support/test";

function results(page: Page) {
  return page
    .getByRole("list", { name: "Publicaciones" })
    .getByRole("listitem")
    .getByRole("heading");
}

/** Palabra que solo usa esta prueba: empieza con letra y no tiene raíz común. */
function uniqueWord() {
  return `zq${randomUUID().replaceAll("-", "").slice(0, 10)}x`;
}

test("se busca sin tildes, se combinan filtros y todo queda en la dirección", async ({
  page,
  accounts,
}) => {
  const word = uniqueWord();
  const ana = await accounts.create("Prueba Ana Busca", { status: "active" });
  const beto = await accounts.create("Prueba Beto Busca", {
    status: "active",
  });
  const automation = await accounts.createPost(ana, {
    title: `Automatización de regresión ${word}`,
    category: "Automatización",
  });
  await accounts.createPost(ana, {
    title: `Un aporte ${word}`,
    kind: "contribution",
    category: "Automatización",
  });
  await accounts.createPost(beto, {
    title: "Título sin la palabra",
    body: `En el contenido: ${word} y Newman.`,
  });
  await accounts.reply(beto, automation, "Usa Playwright");

  await openAs(page, accounts, ana, "/");
  const search = page.getByRole("searchbox", { name: "Buscar" });
  const submit = page.getByRole("button", { name: "Buscar" });
  await search.fill(word);
  await submit.click();
  await expect(page).toHaveURL(`/?q=${word}`);
  await expect(results(page)).toHaveText([
    "Título sin la palabra",
    `Un aporte ${word}`,
    `Automatización de regresión ${word}`,
  ]);

  await search.fill(`${word} automatizaciones regresion`);
  await search.press("Enter");
  await expect(results(page)).toHaveText([
    `Automatización de regresión ${word}`,
  ]);

  await search.fill(word);
  await page.getByText("Filtros", { exact: true }).click();
  await page.getByLabel("Categoría").selectOption({ label: "Automatización" });
  await page.getByLabel("Autor").selectOption({ label: "Prueba Ana Busca" });
  await expectAccessible(page);
  await submit.click();
  await expect(results(page)).toHaveCount(2);
  await expect(page.getByText("Filtros (2)")).toBeVisible();

  await page.getByLabel("Tipo").selectOption({ label: "Pregunta" });
  await page.getByLabel("Estado").selectOption({ label: "En conversación" });
  await submit.click();
  await expect(results(page)).toHaveText([
    `Automatización de regresión ${word}`,
  ]);

  // Al compartir la dirección o recargar se conserva todo.
  await page.reload();
  await expect(results(page)).toHaveCount(1);
  await expect(search).toHaveValue(word);
  await expect(page.getByLabel("Estado")).toHaveValue("in_conversation");
  await page.goBack();
  await expect(results(page)).toHaveCount(2);
  await expect(page.getByLabel("Estado")).toHaveValue("");

  // Fechas: hoy, en hora de Colombia, entra; mañana ya no.
  const day = (offset: number) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(
      Date.now() + offset * 86_400_000,
    );
  await page.goto(`/?q=${word}&from=${day(0)}&to=${day(0)}`);
  await expect(results(page)).toHaveCount(3);
  await page.goto(`/?q=${word}&from=${day(1)}`);
  await expect(
    page.getByText("No encontramos publicaciones con esos criterios."),
  ).toBeVisible();

  await page
    .getByRole("link", { name: "Quitar la búsqueda y los filtros" })
    .click();
  await expect(page).toHaveURL("/");
  await expect(search).toHaveValue("");
});

test("los resultados también se paginan y una dirección rara no falla", async ({
  page,
  accounts,
}) => {
  // Crea 22 publicaciones: con la red lenta no caben en el tiempo normal.
  test.slow();
  const word = uniqueWord();
  const ana = await accounts.create("Prueba Páginas", { status: "active" });
  await accounts.publish(
    ana,
    Array.from({ length: 22 }, (_, index) => `Resultado ${index + 1} ${word}`),
  );
  await openAs(page, accounts, ana, `/?q=${word}`);
  await expect(results(page)).toHaveCount(20);
  await page.getByRole("link", { name: "Ver más antiguas" }).click();
  await expect(results(page)).toHaveText([
    `Resultado 2 ${word}`,
    `Resultado 1 ${word}`,
  ]);

  for (const query of [
    `q=${encodeURIComponent(`"${word}`)}&category=x&from=ayer&kind=`,
    `q=${word}&status=resuelta&author=${encodeURIComponent("a,b)")}`,
  ]) {
    await page.goto(`/?${query}`);
    await expect(results(page)).toHaveCount(20);
  }
  await page.goto(`/?q=${word}&author=nadie.con.este.nombre`);
  await expect(page.getByText(/No encontramos publicaciones/)).toBeVisible();
});

test("una publicación muestra las relacionadas, primero por etiqueta", async ({
  page,
  accounts,
}) => {
  const tag = accounts.newTag();
  const ana = await accounts.create("Prueba Afines", { status: "active" });
  await accounts.createPost(ana, {
    title: "Afín por etiqueta",
    category: "Procesos bancarios",
    tags: [tag],
  });
  await accounts.createPost(ana, {
    title: "Afín por categoría",
    category: "Lecciones aprendidas",
  });
  const post = await accounts.createPost(ana, {
    title: "Publicación de partida",
    category: "Lecciones aprendidas",
    tags: [tag],
  });
  await openAs(page, accounts, ana, `/posts/${post}`);

  const related = page
    .getByRole("list", { name: "Publicaciones relacionadas" })
    .getByRole("link");
  await expect(related.first()).toHaveText("Afín por etiqueta");
  await expect(related.filter({ hasText: "por categoría" }).first()).toBeVisible();
  await expect(related.filter({ hasText: "de partida" })).toHaveCount(0);
  await expectAccessible(page);
  await related.first().click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Afín por etiqueta" }),
  ).toBeVisible();
});
