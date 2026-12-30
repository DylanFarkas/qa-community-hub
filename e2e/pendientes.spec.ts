import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  openAs,
  openSection,
  postStatus,
  test,
} from "./support/test";

/**
 * Títulos de esta prueba, en el orden en que aparecen al pasar las páginas:
 * puede haber otras preguntas pendientes de por medio.
 */
async function titlesInOrder(page: Page, marker: string, next: string) {
  const titles: string[] = [];
  for (;;) {
    const list = page.getByRole("list", { name: "Publicaciones" });
    await expect(list).toBeVisible();
    titles.push(
      ...(await list
        .getByRole("link", { name: new RegExp(marker) })
        .allTextContents()),
    );
    const link = page.getByRole("link", { name: next });
    if ((await link.count()) === 0) return titles;
    const url = page.url();
    await link.click();
    await expect(page).not.toHaveURL(url);
  }
}

test("las pendientes se ordenan por antigüedad y dicen cuánto esperan", async ({
  page,
  accounts,
}) => {
  const marker = randomUUID().slice(0, 8);
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [first, answered, last] = [
    `Primera ${marker}`,
    `Respondida ${marker}`,
    `Última ${marker}`,
  ];
  const ids = await accounts.publish(ana, [first, answered, last]);
  await accounts.publish(ana, [`Aporte ${marker}`], "contribution");
  // Solo la respuesta de otra persona la saca de la lista.
  await accounts.reply(ana, ids[0], "Sigo buscando");
  await accounts.reply(beto, ids[1], "Prueba con Newman");

  await openAs(page, accounts, beto, "/");
  await openSection(page, "Pendientes");
  await expect(page).toHaveURL("/pending");
  await expect(
    page.getByRole("heading", { level: 1, name: "Preguntas pendientes" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Más antiguas primero" }),
  ).toHaveAttribute("aria-current", "true");
  await expectAccessible(page);
  expect(await titlesInOrder(page, marker, "Ver más recientes")).toEqual([
    first,
    last,
  ]);

  await page.getByRole("link", { name: "Más recientes primero" }).click();
  await expect(page).toHaveURL("/pending?order=newest");
  await expect(
    page.getByRole("link", { name: "Más recientes primero" }),
  ).toHaveAttribute("aria-current", "true");
  expect(await titlesInOrder(page, marker, "Ver más antiguas")).toEqual([
    last,
    first,
  ]);

  await page.goto(`/posts/${ids[0]}`);
  await expect(postStatus(page)).toHaveText(/Sin respuesta hace/);
  await page.goto(`/posts/${ids[1]}`);
  await expect(
    page.getByRole("heading", { name: "1 respuesta" }),
  ).toBeVisible();
  await expect(postStatus(page)).toHaveText("En conversación");
});
