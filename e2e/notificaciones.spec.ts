import type { Page } from "@playwright/test";
import {
  addSession,
  expect,
  expectAccessible,
  field,
  openAs,
  test,
} from "./support/test";

/** Texto del enlace cuando no hay contador. */
const NOTHING_UNREAD = /^(Notificaciones|Avisos)$/;

/** Enlace de la navegación, con el contador. */
function menuLink(page: Page) {
  return page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: /^(Notificaciones|Avisos)/ });
}

function items(page: Page) {
  return page
    .getByRole("list", { name: "Notificaciones" })
    .getByRole("listitem");
}

test("cada persona consulta sus notificaciones y las marca como leídas", async ({
  page,
  browser,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta con avisos"]);
  const own = await accounts.reply(ana, post, "Relleno\n\n".repeat(60));
  const answer = await accounts.reply(beto, post, "Una respuesta que avisa");
  await accounts.reply(beto, post, "Un comentario que avisa", own);
  const regretted = await accounts.reply(beto, post, "Me voy a arrepentir");

  await openAs(page, accounts, ana, "/");
  await expect(menuLink(page)).toContainText("3 sin leer");
  await menuLink(page).click();
  await expect(page).toHaveURL("/notifications");
  await expect(items(page)).toHaveCount(3);
  await expect(items(page).nth(1)).toContainText(
    "Prueba Beto comentó tu mensaje en “Una pregunta con avisos”",
  );
  await expect(items(page).nth(2)).toContainText(
    "Prueba Beto respondió tu publicación “Una pregunta con avisos”",
  );
  await expect(page.getByText("3 sin leer.", { exact: true })).toBeVisible();
  await expectAccessible(page);

  // Una, con su botón.
  const comment = items(page).nth(1);
  await comment.getByRole("button", { name: "Marcar como leída" }).click();
  await expect(comment.getByRole("button")).toHaveCount(0);
  await expect(comment.getByText("Sin leer")).toHaveCount(0);
  await expect(comment.getByRole("link")).toBeFocused();
  await expect(menuLink(page)).toContainText("2 sin leer");

  // Otra, al abrirla: lleva hasta el mensaje.
  await items(page).nth(2).getByRole("link").click();
  await expect(page).toHaveURL(`/posts/${post}#reply-${answer}`);
  await expect(
    page
      .getByRole("article", { name: "Mensaje de Prueba Beto" })
      .filter({ hasText: "Una respuesta que avisa" }),
  ).toBeInViewport();
  await expect(menuLink(page)).toContainText("1 sin leer");

  // La de un mensaje eliminado desaparece.
  const { client } = await accounts.sessionFor(beto);
  expect(
    (await client.rpc("delete_reply", { reply_id: regretted })).error,
  ).toBeNull();
  await accounts.reply(beto, post, "Otra respuesta");
  await accounts.reply(beto, post, "Y otra más");
  await page.goto("/notifications");
  await expect(items(page)).toHaveCount(4);

  // Todas a la vez.
  await page.getByRole("button", { name: "Marcar todas como leídas" }).click();
  await expect(page.getByText("No tienes nada sin leer.")).toBeFocused();
  await expect(
    page.getByRole("button", { name: /Marcar (todas|como)/ }),
  ).toHaveCount(0);
  await expect(menuLink(page)).toHaveText(NOTHING_UNREAD);
  await expectAccessible(page);
  await page.reload();
  await expect(items(page)).toHaveCount(4);
  await expect(page.getByText("No tienes nada sin leer.")).toBeVisible();

  // Beto no recibe avisos de lo que él mismo escribió.
  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, beto, "/notifications");
  await expect(
    other.getByText(/Todavía no tienes notificaciones/),
  ).toBeVisible();
  await expect(menuLink(other)).toHaveText(NOTHING_UNREAD);
});

test("una mención enlaza al perfil y avisa a esa persona", async ({
  page,
  browser,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const username = await accounts.usernameOf(beto);
  const [post] = await accounts.publish(ana, ["Una pregunta con mención"]);

  await openAs(page, accounts, ana, `/posts/${post}`);
  await field(page, "Escribe una respuesta").fill(
    `¿Lo sabes, @${username}? No es @nadie.con.este.usuario ni \`@${username}\``,
  );
  await page.getByRole("button", { name: "Responder" }).click();
  const message = page
    .getByRole("article", { name: "Mensaje de Prueba Ana" })
    .filter({ hasText: "¿Lo sabes" });
  const mention = message.getByRole("link", { name: `@${username}` });
  await expect(mention).toHaveCount(1);
  await expect(mention).toHaveAttribute("href", `/members/${username}`);
  await expect(
    message.getByRole("link", { name: "@nadie.con.este.usuario" }),
  ).toHaveCount(0);
  await expectAccessible(page);

  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, beto, "/notifications");
  await expect(items(other)).toHaveCount(1);
  await expect(items(other)).toContainText(
    "Prueba Ana te mencionó en un mensaje de “Una pregunta con mención”",
  );
});

test("el contador cambia solo cuando alguien responde", async ({
  page,
  context,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta en vivo"]);
  await openAs(page, accounts, ana, "/favorites");
  await expect(menuLink(page)).toHaveText(NOTHING_UNREAD);
  // Se perdería si la página se recargara.
  await page.evaluate(() => {
    document.body.dataset.sameDocument = "true";
  });

  // El primero puede llegar mientras se conecta; el segundo, ya conectada.
  await accounts.reply(beto, post, "Primera respuesta");
  await expect(menuLink(page)).toContainText("1 sin leer", { timeout: 20_000 });
  await accounts.reply(beto, post, "Segunda respuesta");
  await expect(menuLink(page)).toContainText("2 sin leer", { timeout: 20_000 });

  // Con la lista abierta, aparece también en ella.
  await menuLink(page).click();
  await expect(items(page)).toHaveCount(2);
  await accounts.reply(beto, post, "Tercera respuesta");
  await expect(items(page)).toHaveCount(3, { timeout: 20_000 });
  await expect(menuLink(page)).toContainText("3 sin leer");

  // Al marcarlas, el contador vuelve a cero y sigue escuchando.
  await page.getByRole("button", { name: "Marcar todas como leídas" }).click();
  await expect(menuLink(page)).toHaveText(NOTHING_UNREAD);
  await accounts.reply(beto, post, "Cuarta respuesta");
  await expect(menuLink(page)).toContainText("1 sin leer", { timeout: 20_000 });
  await expect(page.locator("body")).toHaveAttribute(
    "data-same-document",
    "true",
  );

  // Otra pestaña de la misma persona recibe lo mismo.
  await addSession(context, accounts, ana);
  const tab = await context.newPage();
  await tab.goto("/");
  await expect(menuLink(tab)).toContainText("1 sin leer");
  await accounts.reply(beto, post, "Quinta respuesta");
  await expect(menuLink(tab)).toContainText("2 sin leer", { timeout: 20_000 });
  await expect(menuLink(page)).toContainText("2 sin leer", { timeout: 20_000 });
});

test("nadie escucha el canal de otra persona", async ({ accounts }) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const { client } = await accounts.sessionFor(beto);
  const idOf = async (email: string) => {
    const session = await accounts.sessionFor(email);
    const { data } = await session.client.auth.getSession();
    return data.session?.user.id;
  };
  await client.realtime.setAuth();
  const join = (userId: string | undefined) =>
    new Promise<string>((resolve) => {
      client
        .channel(`notifications:${userId}`, { config: { private: true } })
        .subscribe(resolve);
    });

  try {
    expect(await join(await idOf(beto))).toBe("SUBSCRIBED");
    expect(await join(await idOf(ana))).toBe("CHANNEL_ERROR");
  } finally {
    await client.removeAllChannels();
  }
});

test("las notificaciones se leen por páginas", async ({ page, accounts }) => {
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta muy popular"]);
  await accounts.sessionFor(beto);
  await Promise.all(
    Array.from({ length: 21 }, (_, i) =>
      accounts.reply(beto, post, `Respuesta ${i}`),
    ),
  );

  await openAs(page, accounts, ana, "/notifications");
  await expect(items(page)).toHaveCount(20);
  await page.getByRole("link", { name: "Ver más" }).click();
  await expect(items(page)).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Ver más" })).toHaveCount(0);
  await page.goto("/notifications?before=x");
  await expect(items(page)).toHaveCount(20);
});
