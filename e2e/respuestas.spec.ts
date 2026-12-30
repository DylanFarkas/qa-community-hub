import type { Page } from "@playwright/test";
import {
  chooseAction,
  expect,
  expectAccessible,
  field,
  openAs,
  openDetails,
  test,
} from "./support/test";

/** El mensaje del hilo que contiene ese texto. */
function message(page: Page, text: string) {
  return page
    .getByRole("article", { name: /^Mensaje de/ })
    .filter({ hasText: text });
}

test("dos personas conversan en una publicación", async ({
  page,
  browser,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta para conversar"]);
  const path = `/posts/${post}`;

  await openAs(page, accounts, beto, path);
  await expect(
    page.getByRole("heading", { name: "Sin respuestas todavía" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Responder" }).click();
  await expect(field(page, "Escribe una respuesta")).toHaveAccessibleDescription(
    /Escribe tu mensaje\.$/,
  );
  await field(page, "Escribe una respuesta").fill("Prueba con **Newman**");
  await page.getByRole("button", { name: "Responder" }).click();

  const answer = message(page, "Prueba con Newman");
  await expect(answer).toBeFocused();
  await expect(answer).toContainText("Prueba Beto");
  await expect(answer.locator("strong")).toHaveText("Newman");
  await expect(field(page, "Escribe una respuesta")).toHaveValue("");
  // Queda en una línea; sus botones aparecen al entrar al campo.
  const submit = page.getByRole("button", { name: "Responder" });
  await expect(submit).toBeHidden();
  await field(page, "Escribe una respuesta").click();
  await expect(submit).toBeInViewport();
  await expect(page.getByRole("heading", { name: "1 respuesta" })).toBeVisible();
  await expectAccessible(page);

  // Ana, en otro navegador, comenta la respuesta.
  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, ana, path);
  const seen = message(other, "Prueba con Newman");
  await expect(
    seen.getByRole("button", { name: "Más acciones" }),
  ).toHaveCount(0);
  await seen.getByRole("button", { name: "Comentar" }).click();
  await expect(field(other, "Tu comentario para Prueba Beto")).toBeFocused();
  await expectAccessible(other);
  await field(other, "Tu comentario para Prueba Beto").fill("¿Qué versión?");
  await seen.getByRole("button", { name: "Comentar" }).click();
  await expect(message(other, "¿Qué versión?")).toBeFocused();
  await expect(message(other, "¿Qué versión?")).not.toContainText(
    "En respuesta a",
  );

  // Beto contesta el comentario: queda debajo y dice a quién contesta.
  await page.reload();
  await message(page, "¿Qué versión?")
    .getByRole("button", { name: "Comentar" })
    .click();
  await field(page, "Tu comentario para Prueba Ana").fill("La 6");
  await message(page, "¿Qué versión?")
    .getByRole("button", { name: "Comentar" })
    .click();
  await expect(message(page, "La 6")).toBeFocused();
  await expect(message(page, "La 6")).toContainText(
    "En respuesta a Prueba Ana",
  );
  await expect(
    page
      .getByRole("list", { name: "Comentarios a la respuesta de Prueba Beto" })
      .getByRole("listitem"),
  ).toHaveCount(2);
  // Los comentarios no cuentan como respuestas.
  await expect(page.getByRole("heading", { name: "1 respuesta" })).toBeVisible();
  await expectAccessible(page);
});

test("cada persona edita y elimina lo suyo, y el hilo se conserva", async ({
  page,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta con hilo"]);
  const answerId = await accounts.reply(beto, post, "Texto con una herrata");
  await accounts.reply(ana, post, "Un comentario que se queda", answerId);
  await openAs(page, accounts, beto, `/posts/${post}`);

  // Con el teclado: el menú, y el foco en el campo al elegir "Editar".
  const own = message(page, "Texto con una herrata");
  const more = own.getByRole("button", { name: "Más acciones" });
  await more.press("Enter");
  await expect(own.getByRole("menuitem", { name: "Editar" })).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(field(page, "Editar mensaje")).toBeFocused();
  await field(page, "Editar mensaje").fill("No se guarda");
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(own).toBeFocused();
  await expect(own).not.toContainText("Editado");

  await chooseAction(own, "Editar");
  await expect(field(page, "Editar mensaje")).toHaveValue(
    "Texto con una herrata",
  );
  await field(page, "Editar mensaje").fill("Texto sin erratas");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  const edited = message(page, "Texto sin erratas");
  await expect(edited).toBeFocused();
  await expect(edited).toContainText("Editado");

  const dialog = page.getByRole("alertdialog");
  await chooseAction(edited, "Eliminar");
  await expect(dialog).toContainText("quedará un aviso");
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(
    edited.getByRole("button", { name: "Más acciones" }),
  ).toBeFocused();
  await chooseAction(edited, "Eliminar");
  await dialog.getByRole("button", { name: "Eliminar" }).click();
  const notice = message(page, "Respuesta eliminada.");
  await expect(notice).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(notice).toBeFocused();
  await expect(notice.getByRole("button")).toHaveCount(0);
  await expect(page.getByText("Texto sin erratas")).toHaveCount(0);
  await expect(message(page, "Un comentario que se queda")).toBeVisible();
  await expectAccessible(page);

  // El texto eliminado tampoco viaja escondido al navegador.
  const response = await page.request.get(`/posts/${post}`);
  expect(await response.text()).not.toContain("Texto sin erratas");
});

test("una publicación con respuestas no se puede eliminar", async ({
  page,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta que se conserva"]);
  await openAs(page, accounts, ana, `/posts/${post}`);

  // Alguien responde mientras Ana tiene la página abierta.
  await openDetails(page);
  await page.getByRole("button", { name: "Eliminar" }).click();
  await accounts.reply(beto, post, "Llegué justo a tiempo");
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("button", { name: "Eliminar" }).click();
  await expect(dialog).toContainText("Ya tiene respuestas");
  await dialog.getByRole("button", { name: "Cancelar" }).click();

  await page.reload();
  await expect(message(page, "Llegué justo a tiempo")).toBeVisible();
  await openDetails(page);
  await expect(
    page.getByText("No puedes eliminarla porque ya tiene respuestas"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
});

test("comentar algo que ya se eliminó avisa y conserva el texto", async ({
  page,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta con cambios"]);
  const answerId = await accounts.reply(beto, post, "Me voy a arrepentir");
  await openAs(page, accounts, ana, `/posts/${post}`);

  const answer = message(page, "Me voy a arrepentir");
  await answer.getByRole("button", { name: "Comentar" }).click();
  await field(page, "Tu comentario para Prueba Beto").fill("Muy útil");
  const { client } = await accounts.sessionFor(beto);
  const { error } = await client.rpc("delete_reply", { reply_id: answerId });
  expect(error).toBeNull();
  await answer.getByRole("button", { name: "Comentar" }).click();

  await expect(page.getByText(/ya no existe\. Recarga/)).toBeVisible();
  await expect(field(page, "Tu comentario para Prueba Beto")).toHaveValue(
    "Muy útil",
  );
});
