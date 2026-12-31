import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  field,
  inboxItems,
  openAs,
  test,
} from "./support/test";

/** Apellido que nadie más tiene, para no depender de quién esté registrado. */
function uniqueSurname(): string {
  return `Zq${randomUUID().slice(0, 8)}`;
}

function suggestions(page: Page) {
  return page
    .getByRole("listbox", { name: "Personas para mencionar" })
    .getByRole("option");
}

test("al escribir @ se elige a la persona con el teclado", async ({
  page,
  browser,
  accounts,
}) => {
  const surname = uniqueSurname();
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const beto = await accounts.create(`Beto ${surname}`, { status: "active" });
  const caro = await accounts.create(`Caro ${surname}`, { status: "active" });
  const username = await accounts.usernameOf(caro);
  const [post] = await accounts.publish(ana, ["Una pregunta con sugerencias"]);

  await openAs(page, accounts, ana, `/posts/${post}`);
  const text = field(page, "Escribe una respuesta");
  await text.click();
  await text.pressSequentially(`Hola\n@${surname.slice(0, 7)}`);
  await expect(suggestions(page)).toHaveCount(2);
  await expect(suggestions(page).first()).toContainText(`Beto ${surname}`);
  await expect(suggestions(page).first()).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expectAccessible(page);

  await text.press("ArrowDown");
  await expect(suggestions(page).last()).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await text.press("Enter");
  await expect(text).toHaveValue(`Hola\n@${username} `);
  await expect(text).toBeFocused();
  await expect(suggestions(page)).toHaveCount(0);

  // Sin sugerencias, Enter vuelve a ser un salto de línea.
  await text.pressSequentially("¿lo sabes?");
  await text.press("Enter");
  await text.pressSequentially("Gracias");
  await expect(text).toHaveValue(`Hola\n@${username} ¿lo sabes?\nGracias`);

  await page.getByRole("button", { name: "Responder" }).click();
  await expect(
    page.getByRole("link", { name: `@${username}` }),
  ).toHaveAttribute("href", `/members/${username}`);

  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, caro, "/notifications");
  await expect(inboxItems(other)).toContainText("Prueba Ana te mencionó");
  await openAs(other, accounts, beto, "/notifications");
  await expect(
    other.getByText(/Todavía no tienes notificaciones/),
  ).toBeVisible();
});

test("también se elige con un clic, y Escape cierra la lista", async ({
  page,
  accounts,
}) => {
  const surname = uniqueSurname();
  const ana = await accounts.create(`Ana ${surname}`, { status: "active" });
  const beto = await accounts.create(`Beto ${surname}`, { status: "active" });
  await accounts.create(`Pendiente ${surname}`, { status: "pending" });
  await accounts.create(`Inactiva ${surname}`, { status: "inactive" });
  const username = await accounts.usernameOf(beto);

  await openAs(page, accounts, ana, "/posts/new");
  const text = field(page, "Contenido");
  await text.click();
  await text.pressSequentially(`@${surname}`);
  // Ni ella misma, ni quien no tiene una cuenta activa.
  await expect(suggestions(page)).toHaveCount(1);
  await expect(suggestions(page)).toContainText(`Beto ${surname}`);

  await text.press("Escape");
  await expect(suggestions(page)).toHaveCount(0);
  await expect(text).toHaveValue(`@${surname}`);
  await text.press("Backspace");
  await expect(suggestions(page)).toHaveCount(0);

  await text.pressSequentially(` y @${surname}`);
  await expect(suggestions(page)).toHaveCount(1);
  await field(page, "Título").click();
  await expect(suggestions(page)).toHaveCount(0);

  await text.fill("");
  await text.pressSequentially(`(@${surname}`);
  await suggestions(page).click();
  await expect(text).toHaveValue(`(@${username} `);
  await expect(text).toBeFocused();
});
