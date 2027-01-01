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

  // Sin conexión lo dice un aviso, que se queda hasta volver a intentarlo.
  const saveAnswer = answer.getByRole("button", { name: /favoritos/ });
  const failure = page.getByText(/^No se pudo conectar/);
  await page.context().setOffline(true);
  await saveAnswer.click();
  await expect(failure).toBeVisible();
  await expect(saveAnswer).toHaveAccessibleName("Guardar en favoritos");
  await expectAccessible(page);
  await page.context().setOffline(false);
  await saveAnswer.click();
  await expect(failure).toHaveCount(0);
  await expect(saveAnswer).toHaveAccessibleName("Quitar de favoritos");

  await openSection(page, "Favoritos");
  await expect(page).toHaveURL("/favorites");
  const entries = page
    .getByRole("region", { name: "Consultas QA" })
    .getByRole("article", { name: "Una pregunta para guardar" });
  await expect(entries).toHaveCount(2);
  await expect(entries.first()).toContainText("Una respuesta para guardar");
  await expect(entries.last()).toContainText("Contenido de prueba.");
  const theme = page
    .getByRole("navigation", { name: "Temas" })
    .getByRole("link", { name: /^Consultas QA/ });
  await expect(theme).toContainText("2");
  await expectAccessible(page);

  // El enlace lleva hasta la respuesta, aunque esté más abajo.
  await entries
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
  await expect(entries.first()).toContainText("Respuesta eliminada");

  // Lo que se quita se puede deshacer, sin perder el lugar ni el foco.
  const remove = page.getByRole("button", { name: "Quitar de favoritos" });
  const undo = page.getByRole("button", { name: "Deshacer" });
  await remove.last().click();
  await expect(undo).toBeFocused();
  await expect(theme).toContainText("1");
  await expectAccessible(page);
  await undo.click();
  await expect(remove).toHaveCount(2);
  await expect(remove.last()).toBeFocused();
  await expect(theme).toContainText("2");
  await page.reload();
  await expect(entries).toHaveCount(2);

  // Lo que se eliminó, en cambio, ya no se puede volver a guardar.
  await entries
    .filter({ hasText: "Respuesta eliminada" })
    .getByRole("button", { name: "Quitar de favoritos" })
    .click();
  await expect(page.getByText(/^Quitaste/)).toBeFocused();
  await expect(undo).toHaveCount(0);
  await remove.click();
  await expect(undo).toHaveCount(1);
  await page.reload();
  await expect(page.getByText(/Todavía no has guardado nada/)).toBeVisible();

  await page.goto(`/posts/${post}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Una pregunta para guardar" }),
  ).toBeVisible();
});

test("el cuaderno se ordena por tema y lo muy largo se despliega", async ({
  page,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const { client } = await accounts.sessionFor(ana);
  const long = await accounts.createPost(ana, {
    title: "Un aporte muy largo",
    body: "Una línea más\n\n".repeat(40),
    kind: "contribution",
    category: "Automatización",
  });
  const short = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      accounts.createPost(ana, { title: `Una consulta corta ${i}` }),
    ),
  );
  for (const post_id of [long, ...short]) {
    expect((await client.from("favorites").insert({ post_id })).error).toBeNull();
  }

  // El índice cuenta todo, y lleva a otra página si hace falta.
  await openAs(page, accounts, ana, "/favorites");
  await expect(page.getByRole("article")).toHaveCount(20);
  await page
    .getByRole("navigation", { name: "Temas" })
    .getByRole("link", { name: /^Automatización/ })
    .click();
  await expect(page).toHaveURL(/\/favorites\?page=2#theme-\d+$/);
  const entry = page
    .getByRole("region", { name: "Automatización" })
    .getByRole("article", { name: "Un aporte muy largo" });
  await expect(entry).toBeInViewport();

  const last = entry.getByText("Una línea más").last();
  await expect(last).not.toBeInViewport();
  await entry.getByRole("button", { name: "Mostrar todo" }).click();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(
    entry.getByRole("button", { name: "Mostrar menos" }),
  ).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("link", { name: "Volver al principio" }).click();
  await expect(page.getByRole("article")).toHaveCount(20);
});
