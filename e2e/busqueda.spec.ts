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

  // Las pestañas y los filtros se aplican al elegirlos, y se suman al texto.
  await search.fill(word);
  await search.press("Enter");
  await expect(results(page)).toHaveCount(3);
  const filters = page.getByRole("button", { name: "Filtros" });
  await filters.click();
  await page
    .getByRole("combobox", { name: "Categoría" })
    .selectOption({ label: "Automatización" });
  await expect(results(page)).toHaveCount(2);
  await page
    .getByRole("combobox", { name: "Autor" })
    .selectOption({ label: "Prueba Ana Busca" });
  await expect(
    page.getByRole("button", { name: "Quitar filtro: Prueba Ana Busca" }),
  ).toBeVisible();
  await expect(results(page)).toHaveCount(2);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(filters).toBeFocused();

  const tabs = page.getByRole("navigation", { name: "Mostrar" });
  const talking = tabs.getByRole("link", { name: "En conversación" });
  await talking.click();
  await expect(talking).toHaveAttribute("aria-current", "true");
  await expect(results(page)).toHaveText([
    `Automatización de regresión ${word}`,
  ]);

  // Al compartir la dirección o recargar se conserva todo.
  await page.reload();
  await expect(results(page)).toHaveCount(1);
  await expect(search).toHaveValue(word);
  await expect(talking).toHaveAttribute("aria-current", "true");
  await page.goBack();
  await expect(results(page)).toHaveCount(2);
  await expect(tabs.getByRole("link", { name: "Todo" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await tabs.getByRole("link", { name: "Aportes" }).click();
  await expect(results(page)).toHaveText([`Un aporte ${word}`]);
  await tabs.getByRole("link", { name: "Todo" }).click();

  // Al quitar un filtro, el foco no se pierde.
  await page
    .getByRole("button", { name: "Quitar filtro: Automatización" })
    .click();
  await expect(filters).toBeFocused();
  await expect(results(page)).toHaveCount(2);
  await page
    .getByRole("button", { name: "Quitar filtro: Prueba Ana Busca" })
    .click();
  await expect(results(page)).toHaveCount(3);
  await expect(page).toHaveURL(`/?q=${word}`);

  // Fechas: hoy, en hora de Colombia, entra; mañana ya no.
  const day = (offset: number) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(
      Date.now() + offset * 86_400_000,
    );
  await page.goto(`/?q=${word}&from=${day(0)}&to=${day(0)}`);
  await expect(results(page)).toHaveCount(3);
  await page.goto(`/?q=${word}&from=${day(1)}`);
  await expect(page.getByText("Nada con esos criterios")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("link", { name: "Ver todo" }).click();
  await expect(page).toHaveURL("/");
  await expect(search).toHaveValue("");

  // Borrar el texto quita la búsqueda, y volver atrás lo recupera.
  await page.goto(`/?q=${word}`);
  await expect(results(page)).toHaveCount(3);
  await page.getByRole("button", { name: "Borrar el texto" }).click();
  await expect(page).toHaveURL("/");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await page.goBack();
  await expect(page).toHaveURL(`/?q=${word}`);
  await expect(search).toHaveValue(word);
});

test("los resultados también se paginan y una dirección rara no falla", async ({
  page,
  accounts,
}) => {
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
  await expect(page.getByText("Nada con esos criterios")).toBeVisible();
});

test("una etiqueta filtra el muro y se combina con lo demás", async ({
  page,
  accounts,
}) => {
  const [tag, other] = [accounts.newTag(), accounts.newTag()];
  const ana = await accounts.create("Prueba Temas", { status: "active" });
  await accounts.createPost(ana, { title: "Con el tema", tags: [tag, other] });
  await accounts.createPost(ana, {
    title: "Un aporte con el tema",
    kind: "contribution",
    tags: [tag],
  });
  await accounts.createPost(ana, { title: "De otro tema", tags: [other] });

  await openAs(page, accounts, ana, `/?tag=${tag}`);
  await expect(results(page)).toHaveText([
    "Un aporte con el tema",
    "Con el tema",
  ]);
  await expectAccessible(page);
  await page
    .getByRole("navigation", { name: "Mostrar" })
    .getByRole("link", { name: "Aportes" })
    .click();
  await expect(results(page)).toHaveText(["Un aporte con el tema"]);
  await expect(page).toHaveURL(`/?kind=contribution&tag=${tag}`);

  // También junto con una búsqueda, que pasa por otra consulta.
  await page.goto(`/?q=tema&tag=${tag}`);
  await expect(results(page)).toHaveCount(2);
  await page.getByRole("button", { name: `Quitar filtro: #${tag}` }).click();
  await expect(page).toHaveURL("/?q=tema");

  await page.goto("/?tag=no-existe-esta-etiqueta");
  await expect(page.getByText("Nada con esos criterios")).toBeVisible();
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
