import type { Page } from "@playwright/test";
import { expect, expectAccessible, field, signIn, test } from "./support/test";
import type { TestAccounts } from "./support/accounts";

async function openAccountsAsAdmin(page: Page, accounts: TestAccounts) {
  const email = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  await page.goto("/admin/cuentas");
  await signIn(page, email, accounts.password);
  await expect(page).toHaveURL("/admin/cuentas");
  await expect(
    page.getByRole("heading", { level: 1, name: "Cuentas" }),
  ).toBeVisible();
  return email;
}

/** Fila de una cuenta dentro de una de las listas. */
function accountIn(page: Page, section: string, email: string) {
  return page
    .getByRole("region", { name: section })
    .getByRole("listitem")
    .filter({ hasText: email });
}

test("un administrador aprueba una cuenta y luego la desactiva", async ({
  page,
  browser,
  accounts,
}) => {
  const email = await accounts.create("Prueba Nueva", { status: "pending" });
  const adminEmail = await openAccountsAsAdmin(page, accounts);
  await expect(page.getByRole("link", { name: /por aprobar/ })).toBeVisible();
  await expectAccessible(page);

  // Nadie administra su propia cuenta.
  const own = accountIn(page, "Activas", adminEmail);
  await expect(own.getByText("Tú", { exact: true })).toBeVisible();
  await expect(own.getByRole("button")).toHaveCount(0);

  const dialog = page.getByRole("alertdialog");
  const pending = accountIn(page, "Pendientes de aprobación", email);
  await pending.getByRole("button", { name: "Activar" }).click();
  await expect(dialog).toContainText(`Confirma antes`);
  await expect(dialog).toContainText(email);
  await expectAccessible(page);

  // Cancelar no cambia nada y devuelve el foco al botón.
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await expect(pending.getByRole("button", { name: "Activar" })).toBeFocused();

  await pending.getByRole("button", { name: "Activar" }).click();
  await dialog.getByRole("button", { name: "Activar" }).click();
  const notice = page.getByText("Activaste la cuenta de Prueba Nueva.");
  await expect(notice).toBeVisible();
  // Sin esperar: el aviso y la lista deben cambiar a la vez.
  expect(await pending.count()).toBe(0);
  await expect(notice).toBeFocused();
  const active = accountIn(page, "Activas", email);
  await expect(active).toBeVisible();

  const person = await (await browser.newContext()).newPage();
  await person.goto("/ingresar");
  await signIn(person, email, accounts.password);
  await expect(person.getByRole("heading", { name: /^Hola/ })).toBeVisible();

  await active.getByRole("button", { name: "Desactivar" }).click();
  await dialog.getByRole("button", { name: "Desactivar" }).click();
  await expect(accountIn(page, "Desactivadas", email)).toBeVisible();

  await person.reload();
  await expect(
    person.getByRole("heading", { name: "Tu cuenta está desactivada" }),
  ).toBeVisible();
});

test("una contraseña temporal cierra las sesiones y obliga a cambiarla", async ({
  page,
  browser,
  accounts,
}) => {
  const email = await accounts.create("Prueba Olvido", { status: "active" });

  // Una sesión que ya estaba abierta, por ejemplo en otro equipo.
  const oldSession = await (await browser.newContext()).newPage();
  await oldSession.goto("/ingresar");
  await signIn(oldSession, email, accounts.password);
  await expect(
    oldSession.getByRole("heading", { name: /^Hola/ }),
  ).toBeVisible();

  await openAccountsAsAdmin(page, accounts);
  const row = accountIn(page, "Activas", email);
  await row.getByRole("button", { name: "Contraseña temporal" }).click();
  await page.getByRole("button", { name: "Generar" }).click();
  const temporary = await field(page, "Contraseña temporal").inputValue();
  await expect(field(page, "Contraseña temporal")).toBeFocused();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(row.getByText("Debe cambiar la contraseña")).toBeVisible();

  // La sesión anterior no ve contenido ni puede elegir la contraseña nueva.
  await oldSession.reload();
  await expect(oldSession).toHaveURL("/cambiar-contrasena");
  await field(oldSession, "Contraseña nueva").fill("Intrusa#2026");
  await oldSession.getByRole("button", { name: /Guardar/ }).click();
  await expect(oldSession.getByText(/Tu sesión terminó/)).toBeVisible();

  const person = await (await browser.newContext()).newPage();
  await person.goto("/ingresar");
  await signIn(person, email, accounts.password);
  await expect(person.getByText(/no son correctos/)).toBeVisible();
  await signIn(person, email, temporary);
  await expect(person).toHaveURL("/cambiar-contrasena");
  await expect(
    person.getByRole("heading", { name: "Crea tu contraseña" }),
  ).toBeVisible();
  await expectAccessible(person);
  await person.goto("/");
  await expect(person).toHaveURL("/cambiar-contrasena");

  const password = field(person, "Contraseña nueva");
  const save = person.getByRole("button", { name: /Guardar/ });
  await password.fill(temporary);
  await save.click();
  await expect(password).toHaveAccessibleDescription(/distinta de la actual/);

  await password.fill("Definitiva#2026");
  await save.click();
  await expect(person.getByRole("heading", { name: /^Hola/ })).toBeVisible();

  await page.reload();
  await expect(row).toBeVisible();
  await expect(row.getByText("Debe cambiar la contraseña")).toBeHidden();
});

test("para un integrante, la administración no existe", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Activa", { status: "active" });
  const other = await accounts.create("Prueba Ajena", { status: "pending" });
  await page.goto("/ingresar");
  await signIn(page, email, accounts.password);
  await expect(page.getByRole("heading", { name: /^Hola/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Cuentas/ })).toHaveCount(0);

  await page.goto("/admin/cuentas");
  await expect(
    page.getByRole("heading", { name: "No encontramos esta página" }),
  ).toBeVisible();
  await expectAccessible(page);
  const response = await page.request.get("/admin/cuentas");
  expect(await response.text()).not.toContain(other);
});
