import { randomUUID } from "node:crypto";
import type { Locator, Page } from "@playwright/test";
import {
  chooseAction,
  expect,
  expectAccessible,
  field,
  openAs,
  openDetails,
  openSection,
  postStatus,
  test,
} from "./support/test";

function answer(page: Page, text: string) {
  return page
    .getByRole("article", { name: /^Mensaje de/ })
    .filter({ hasText: text });
}

/** Las respuestas, sin contar los comentarios, en el orden en que se leen. */
function answers(page: Page) {
  return page.getByRole("list", { name: "Respuestas" }).locator("> li");
}

/** La marca de la solución, sin contar las de una página que quedó oculta. */
function solutionLabel(scope: Page | Locator) {
  return scope
    .getByText("Solución", { exact: true })
    .filter({ visible: true });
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
  await expect(postStatus(page)).toHaveText(/Sin respuesta hace/);

  // La autorrespuesta no la saca de pendiente.
  await field(page, "Escribe una respuesta").fill("Sigo buscando");
  await page.getByRole("button", { name: "Responder" }).click();
  await expect(answer(page, "Sigo buscando")).toBeFocused();
  await expect(postStatus(page)).toHaveText(/Sin respuesta hace/);

  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, beto, path);
  await field(other, "Escribe una respuesta").fill("Prueba con Newman");
  await other.getByRole("button", { name: "Responder" }).click();
  await expect(postStatus(other)).toHaveText("En conversación");
  // Solo quien preguntó elige la solución.
  await expect(other.getByRole("button", { name: /solución/ })).toHaveCount(0);

  await page.reload();
  const solution = answer(page, "Prueba con Newman");
  await solution.getByRole("button", { name: "Marcar como solución" }).click();
  // Pasa a ser la primera, y el foco va con ella.
  await expect(answers(page).first()).toContainText("Prueba con Newman");
  await expect(answers(page).last()).toContainText("Sigo buscando");
  await expect(solutionLabel(solution)).toBeVisible();
  await expect(solution).toBeFocused();
  await expect(postStatus(page)).toHaveText("Solucionada");
  await expectAccessible(page);
  await openDetails(page);
  await page.getByRole("link", { name: "Ver la solución" }).click();
  await expect(solution).toBeInViewport();

  // Las listas también lo muestran. En el perfil no estorban otras pruebas.
  await openSection(page, "Mi perfil");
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
  await expect(answers(page).first()).toContainText("Sigo buscando");
  await expect(solutionLabel(answer(page, "Sigo buscando"))).toBeVisible();
  await expect(solutionLabel(page)).toHaveCount(1);

  await page.getByRole("button", { name: "Quitar solución" }).click();
  await expect(postStatus(page)).toHaveText("En conversación");
  await expect(solutionLabel(page)).toHaveCount(0);

  // Al eliminar la única respuesta ajena vuelve a estar pendiente.
  await chooseAction(answer(other, "Prueba con Newman"), "Eliminar");
  await other
    .getByRole("alertdialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(postStatus(other)).toHaveText(/Sin respuesta hace/);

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
  await expect(postStatus(page)).toHaveText("Aporte");
  await expect(page.getByRole("button", { name: /solución/ })).toHaveCount(0);
});
