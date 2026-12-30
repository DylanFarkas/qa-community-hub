import {
  expect,
  expectAccessible,
  openAs,
  openSection,
  test,
} from "./support/test";

test("cada persona guarda, consulta y retira sus favoritos", async ({
  page,
  browser,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta para guardar"]);
  // Bastante antes, para que haya que desplazarse hasta la guardada.
  await accounts.reply(ana, post, "Relleno\n\n".repeat(60));
  const reply = await accounts.reply(ana, post, "Una respuesta para guardar");
  await accounts.reply(ana, post, "Un comentario", reply);

  await openAs(page, accounts, beto, `/posts/${post}`);
  const answer = page
    .getByRole("article", { name: "Mensaje de Prueba Ana" })
    .filter({ hasText: "Una respuesta para guardar" });
  const comment = page
    .getByRole("article", { name: "Mensaje de Prueba Ana" })
    .filter({ hasText: "Un comentario" });
  await expect(comment.getByRole("button", { name: /favoritos/ })).toHaveCount(
    0,
  );
  const save = page.getByRole("button", { name: "Guardar en favoritos" });
  await save.first().click();
  const saved = page.getByRole("button", { name: "Quitar de favoritos" });
  await expect(saved).toBeFocused();
  // Cambia antes de guardarse; las dos a la vez podrían quedar en otro orden.
  await expect(saved).toHaveAttribute("aria-disabled", "false");
  await answer.getByRole("button", { name: "Guardar en favoritos" }).click();
  await expect(
    answer.getByRole("button", { name: "Quitar de favoritos" }),
  ).toBeVisible();

  await openSection(page, "Favoritos");
  await expect(page).toHaveURL("/favorites");
  const items = page
    .getByRole("list", { name: "Favoritos" })
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading") });
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText("Una respuesta para guardar");
  await expectAccessible(page);

  // El enlace lleva hasta la respuesta, aunque esté más abajo.
  await items
    .first()
    .getByRole("link", { name: "Una pregunta para guardar" })
    .click();
  await expect(page).toHaveURL(`/posts/${post}#reply-${reply}`);
  await expect(answer).toBeInViewport();

  // Son privados: Ana no ve lo que guardó Beto.
  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, ana, "/favorites");
  await expect(other.getByText(/Todavía no has guardado nada/)).toBeVisible();

  // Si la respuesta se elimina, queda el aviso; nunca el texto.
  const { client } = await accounts.sessionFor(ana);
  expect(
    (await client.rpc("delete_reply", { reply_id: reply })).error,
  ).toBeNull();
  await page.goto("/favorites");
  await expect(items.first()).toContainText("Respuesta eliminada.");
  await items
    .first()
    .getByRole("button", { name: "Quitar de favoritos" })
    .click();
  await expect(items).toHaveCount(1);
  await items
    .first()
    .getByRole("button", { name: "Quitar de favoritos" })
    .click();
  await expect(page.getByText(/Todavía no has guardado nada/)).toBeVisible();

  await page.goto(`/posts/${post}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Una pregunta para guardar" }),
  ).toBeVisible();
});
