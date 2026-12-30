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

function notifications(page: Page) {
  return page
    .getByRole("list", { name: "Notificaciones" })
    .getByRole("listitem");
}

function log(page: Page) {
  return page
    .getByRole("list", { name: "Contenido retirado" })
    .getByRole("listitem");
}

test("un administrador retira mensajes y publicaciones, y su autor lee el motivo", async ({
  page,
  browser,
  accounts,
}) => {
  const admin = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create("Prueba Beto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta por moderar"]);
  await accounts.reply(beto, post, "Con datos que no debían estar");

  const dialog = page.getByRole("alertdialog");
  const confirm = dialog.getByRole("button", { name: "Retirar" });
  const reason = field(page, "Motivo");
  const message = page.getByRole("article", { name: "Mensaje de Prueba Beto" });

  // Sin motivo no se retira.
  await openAs(page, accounts, admin, `/posts/${post}`);
  await chooseAction(message, "Retirar");
  await expectAccessible(page);
  await confirm.click();
  await expect(reason).toBeFocused();
  await expect(reason).toHaveAccessibleDescription(/Explica el motivo/);

  await reason.fill("Tiene datos de un cliente.");
  await confirm.click();
  await expect(
    message.getByText("Respuesta retirada por un administrador."),
  ).toBeVisible();
  await expect(message).toBeFocused();
  await expect(message.getByRole("button")).toHaveCount(0);

  // Un integrante no tiene cómo retirar; Beto lee por qué le retiraron la suya.
  const person = await (await browser.newContext()).newPage();
  await openAs(person, accounts, beto, "/notifications");
  await expect(notifications(person)).toContainText(
    "Un administrador retiró tu respuesta",
  );
  await expect(notifications(person)).toContainText(
    "Motivo: Tiene datos de un cliente.",
  );
  await expectAccessible(person);
  await notifications(person).getByRole("link").click();
  await expect(
    person.getByRole("heading", { name: "Una pregunta por moderar" }),
  ).toBeVisible();
  await openDetails(person);
  await expect(person.getByRole("button", { name: /Retirar/ })).toHaveCount(0);

  // La publicación se va con su hilo, y queda en el historial.
  await openDetails(page);
  await page.getByRole("button", { name: "Retirar publicación" }).click();
  await reason.fill("Incumple las reglas de uso.");
  await confirm.click();
  await expect(page).toHaveURL("/admin/moderation");
  const ownLog = log(page).filter({ hasText: "Incumple las reglas de uso." });
  await expect(ownLog.first()).toContainText("Publicación de Prueba Ana");
  await expect(ownLog.first()).toContainText("Prueba Admin");
  await expect(log(page).filter({ hasText: "datos de un cliente" }).first())
    .toContainText("Respuesta de Prueba Beto");
  await expectAccessible(page);
  await page.goto(`/posts/${post}`);
  await expect(
    page.getByRole("heading", { name: /No encontramos/ }),
  ).toBeVisible();

  // Sin publicación que abrir, el aviso no es un enlace, pero se marca.
  const author = await (await browser.newContext()).newPage();
  await openAs(author, accounts, ana, "/notifications");
  await expect(notifications(author)).toHaveCount(1);
  await expect(notifications(author)).toContainText(
    /Un administrador retiró tu publicación del \d+ de/,
  );
  await expect(notifications(author).getByRole("link")).toHaveCount(0);
  await notifications(author)
    .getByRole("button", { name: "Marcar como leída" })
    .click();
  await expect(author.getByText("No tienes nada sin leer.")).toBeVisible();
  await expect(
    author.getByText(/Un administrador retiró tu publicación/),
  ).toBeFocused();
});

test("un administrador retira la fotografía de otra persona", async ({
  page,
  browser,
  accounts,
}) => {
  const admin = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  const ana = await accounts.create("Prueba Ana Foto", { status: "active" });
  const profile = `/members/${await accounts.usernameOf(ana)}`;

  const person = await (await browser.newContext()).newPage();
  await openAs(person, accounts, ana, profile);
  await person
    .getByRole("button", { name: "Tu fotografía (opcional)" })
    .setInputFiles({
      name: "foto.png",
      mimeType: "image/png",
      buffer: await person.screenshot(),
    });
  await expect(person.getByText("Fotografía guardada.")).toBeVisible({
    timeout: 20_000,
  });

  await openAs(page, accounts, admin, profile);
  await page.getByRole("button", { name: "Retirar fotografía" }).click();
  await field(page, "Motivo").fill("No es una fotografía suya.");
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Retirar" })
    .click();
  const done = page.getByText("Retiraste la fotografía.");
  await expect(done).toBeVisible();
  await expect(done).toBeFocused();
  await expect(page.locator("header img:visible")).toHaveCount(0);
  await expect.poll(() => accounts.filesOf(ana)).toEqual([]);

  await person.goto("/notifications");
  await expect(notifications(person)).toContainText(
    "Un administrador retiró tu fotografía de perfil",
  );
});
