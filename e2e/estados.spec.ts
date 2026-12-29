import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  field,
  openAs,
  test,
} from "./support/test";

function answer(page: Page, text: string) {
  return page
    .getByRole("article", { name: /^Mensaje de/ })
    .filter({ hasText: text });
}

/** Encabezado de la publicación, donde aparece su estado. */
function header(page: Page, title: string) {
  return page.getByRole("article").filter({
    has: page.getByRole("heading", { level: 1, name: title }),
  });
}

test("una pregunta pasa por sus tres estados", async ({
  page,
  browser,
  accounts,
}) => {
  const title = `Pregunta con estados ${randomUUID().slice(0, 8)}`;
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, [title]);
  const path = `/posts/${post}`;
  await openAs(page, accounts, ana, path);
  await expect(header(page, title)).toContainText("Pendiente");

  // La autorrespuesta no la saca de pendiente.
  await field(page, "Tu respuesta").fill("Sigo buscando");
  await page.getByRole("button", { name: "Responder" }).click();
  await expect(answer(page, "Sigo buscando")).toBeFocused();
  await expect(header(page, title)).toContainText("Pendiente");

  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, beto, path);
  await field(other, "Tu respuesta").fill("Prueba con Newman");
  await other.getByRole("button", { name: "Responder" }).click();
  await expect(header(other, title)).toContainText("En conversación");
  // Solo quien preguntó elige la solución.
  await expect(other.getByRole("button", { name: /solución/ })).toHaveCount(0);

  await page.reload();
  const solution = answer(page, "Prueba con Newman");
  await solution.getByRole("button", { name: "Marcar como solución" }).click();
  await expect(solution).toContainText("Solución aceptada");
  await expect(header(page, title)).toContainText("Solucionada");
  await expect(
    solution.getByRole("button", { name: "Quitar solución" }),
  ).toBeFocused();
  await expectAccessible(page);
  await page.getByRole("link", { name: "Ver la solución" }).click();
  await expect(solution).toBeInViewport();

  // Las listas también lo muestran. En el perfil no estorban otras pruebas.
  await page.getByRole("link", { name: "Mi perfil" }).click();
  const item = page
    .getByRole("list", { name: "Publicaciones" })
    .getByRole("listitem")
    .filter({ hasText: title });
  await expect(item).toContainText("Solucionada");
  await expectAccessible(page);
  await item.getByRole("link", { name: title }).click();

  // Cambiar de solución reemplaza la anterior.
  await answer(page, "Sigo buscando")
    .getByRole("button", { name: "Marcar como solución" })
    .click();
  await expect(answer(page, "Sigo buscando")).toContainText(
    "Solución aceptada",
  );
  await expect(page.getByText("Solución aceptada")).toHaveCount(1);

  await page.getByRole("button", { name: "Quitar solución" }).click();
  await expect(header(page, title)).toContainText("En conversación");
  await expect(page.getByText("Solución aceptada")).toHaveCount(0);

  // Al eliminar la única respuesta ajena vuelve a estar pendiente.
  await answer(other, "Prueba con Newman")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await other
    .getByRole("alertdialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(header(other, title)).toContainText("Pendiente");

  // Ana todavía la ve; marcarla ya no es posible y se le explica.
  await answer(page, "Prueba con Newman")
    .getByRole("button", { name: "Marcar como solución" })
    .click();
  await expect(page.getByText(/ya no existe\. Recarga/)).toBeVisible();
});

test("los comentarios no pueden ser solución y los aportes no tienen estado", async ({
  page,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [question] = await accounts.publish(ana, ["Pregunta con comentario"]);
  const reply = await accounts.reply(beto, question, "Una respuesta");
  await accounts.reply(beto, question, "Un comentario", reply);
  await openAs(page, accounts, ana, `/posts/${question}`);
  await expect(
    page.getByRole("button", { name: "Marcar como solución" }),
  ).toHaveCount(1);
  await expect(
    answer(page, "Un comentario").getByRole("button", { name: /solución/ }),
  ).toHaveCount(0);

  const [tip] = await accounts.publish(
    ana,
    ["Aporte sin estado"],
    "contribution",
  );
  await accounts.reply(beto, tip, "Gracias");
  await page.goto(`/posts/${tip}`);
  await expect(answer(page, "Gracias")).toBeVisible();
  await expect(header(page, "Aporte sin estado")).not.toContainText(
    /Pendiente|En conversación/,
  );
  await expect(page.getByRole("button", { name: /solución/ })).toHaveCount(0);
});
