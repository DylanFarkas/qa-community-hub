import type { Page } from "@playwright/test";
import {
  chooseRowAction,
  expect,
  expectAccessible,
  field,
  openAs,
  sessionMenu,
  signIn,
  test,
} from "./support/test";
import type { TestAccounts } from "./support/accounts";

async function openAccountsAsAdmin(page: Page, accounts: TestAccounts) {
  const email = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  await openAs(page, accounts, email, "/admin/accounts");
  await expect(
    page.getByRole("heading", { level: 1, name: "Cuentas" }),
  ).toBeVisible();
  return email;
}

/** Una cuenta por aprobar. */
function pendingAccount(page: Page, email: string) {
  return page
    .getByRole("region", { name: "Por aprobar" })
    .getByRole("listitem")
    .filter({ hasText: email });
}

/** Fila de una cuenta en la tabla que se está viendo. */
function accountRow(
  page: Page,
  table: "Activas" | "Desactivadas",
  email: string,
) {
  return page
    .getByRole("table", { name: table })
    .getByRole("row")
    .filter({ hasText: email });
}

test("un administrador aprueba una cuenta y luego la desactiva", async ({
  page,
  browser,
  accounts,
}) => {
  const email = await accounts.create("Prueba Nueva", { status: "pending" });
  const adminEmail = await openAccountsAsAdmin(page, accounts);
  // En el móvil el aviso está en "Más", sin tener que abrirlo.
  const menu = page.getByRole("navigation", { name: "Principal" });
  await expect(menu.getByText(/^\d+ por aprobar$/)).toBeVisible();
  await expectAccessible(page);

  // Nadie administra su propia cuenta.
  const own = accountRow(page, "Activas", adminEmail);
  await expect(own.getByText("Tú", { exact: true })).toBeVisible();
  await expect(own.getByRole("button")).toHaveCount(0);

  const dialog = page.getByRole("alertdialog");
  const pending = pendingAccount(page, email);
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
  const notice = page.getByText("Activaste la cuenta de Prueba Nueva");
  await expect(notice).toBeVisible();
  await expect(pending).toHaveCount(0);
  // El botón que se usó ya no existe: el foco queda en la lista que se ve.
  const shownTab = page.getByRole("button", { name: /^Activas/ });
  await expect(shownTab).toBeFocused();
  // El aviso se puede cerrar antes de que se vaya solo.
  await expectAccessible(page);
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(notice).toHaveCount(0);
  const active = accountRow(page, "Activas", email);
  await expect(active).toBeVisible();

  const person = await (await browser.newContext()).newPage();
  await person.goto("/sign-in");
  await signIn(person, email, accounts.password);
  await expect(sessionMenu(person)).toBeVisible();

  // Cancelar devuelve el foco al menú del que salió.
  await chooseRowAction(active, "Desactivar");
  await page.keyboard.press("Escape");
  await expect(active.getByRole("button")).toBeFocused();

  await chooseRowAction(active, "Desactivar");
  await dialog.getByRole("button", { name: "Desactivar" }).click();
  await expect(
    page.getByText("Desactivaste la cuenta de Prueba Nueva"),
  ).toBeVisible();
  await expect(shownTab).toBeFocused();
  await expect(active).toHaveCount(0);
  await page.getByRole("button", { name: /^Desactivadas/ }).click();
  await expect(accountRow(page, "Desactivadas", email)).toBeVisible();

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
  await oldSession.goto("/sign-in");
  await signIn(oldSession, email, accounts.password);
  await expect(sessionMenu(oldSession)).toBeVisible();

  await openAccountsAsAdmin(page, accounts);
  const row = accountRow(page, "Activas", email);
  await chooseRowAction(row, "Contraseña temporal");
  await page.getByRole("button", { name: "Generar" }).click();
  const temporary = await field(page, "Contraseña temporal").inputValue();
  await expect(field(page, "Contraseña temporal")).toBeFocused();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(row.getByText("Debe cambiar la contraseña")).toBeVisible();

  // La sesión anterior no ve contenido ni puede elegir la contraseña nueva.
  await oldSession.reload();
  await expect(oldSession).toHaveURL("/change-password");
  await field(oldSession, "Contraseña nueva").fill("Intrusa#2026");
  await oldSession.getByRole("button", { name: /Guardar/ }).click();
  await expect(oldSession.getByText(/Tu sesión terminó/)).toBeVisible();

  const person = await (await browser.newContext()).newPage();
  await person.goto("/sign-in");
  await signIn(person, email, accounts.password);
  await expect(person.getByText(/no son correctos/)).toBeVisible();
  await signIn(person, email, temporary);
  await expect(person).toHaveURL("/change-password");
  await expect(
    person.getByRole("heading", { name: "Crea tu contraseña" }),
  ).toBeVisible();
  await expectAccessible(person);
  await person.goto("/");
  await expect(person).toHaveURL("/change-password");

  const password = field(person, "Contraseña nueva");
  const save = person.getByRole("button", { name: /Guardar/ });
  await password.fill(temporary);
  await save.click();
  await expect(password).toHaveAccessibleDescription(/distinta de la actual/);

  await password.fill("Definitiva#2026");
  await save.click();
  await expect(sessionMenu(person)).toBeVisible();

  await page.reload();
  await expect(row).toBeVisible();
  await expect(row.getByText("Debe cambiar la contraseña")).toBeHidden();
});

test("un administrador registra una cuenta y esa persona crea su contraseña", async ({
  page,
  browser,
  accounts,
}) => {
  const adminEmail = await openAccountsAsAdmin(page, accounts);
  const email = accounts.newEmail();
  const dialog = page.getByRole("alertdialog");
  const open = page.getByRole("button", { name: "Registrar cuenta" });
  const submit = dialog.getByRole("button", { name: "Registrar" });

  await open.click();
  await expect(field(page, "Nombre completo")).toBeFocused();
  await expectAccessible(page);
  await submit.click();
  await expect(field(page, "Nombre completo")).toHaveAccessibleDescription(
    /Escribe el nombre completo/,
  );

  await field(page, "Nombre completo").fill("  Prueba   Registrada ");
  await field(page, "Correo").fill(adminEmail);
  await submit.click();
  await expect(field(page, "Correo")).toHaveAccessibleDescription(
    /Ya existe una cuenta/,
  );

  await field(page, "Correo").fill(email);
  await submit.click();
  await expect(dialog).toContainText("Contraseña temporal de Prueba Registrada");
  const temporary = await field(page, "Contraseña temporal").inputValue();
  await dialog.getByRole("button", { name: "Listo" }).click();
  await expect(open).toBeFocused();

  const row = accountRow(page, "Activas", email);
  await expect(row).toContainText("Prueba Registrada");
  await expect(row.getByText("Debe cambiar la contraseña")).toBeVisible();

  // Al abrirlo de nuevo no queda nada de la cuenta anterior.
  await open.click();
  await expect(field(page, "Nombre completo")).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  const person = await (await browser.newContext()).newPage();
  await person.goto("/sign-in");
  await signIn(person, email, temporary);
  await expect(person).toHaveURL("/change-password");
  await field(person, "Contraseña nueva").fill("Definitiva#2026");
  await person.getByRole("button", { name: /Guardar/ }).click();
  await expect(sessionMenu(person)).toBeVisible();
});

test("un administrador corrige los datos de otra persona y le da el rol", async ({
  page,
  browser,
  accounts,
}) => {
  const email = await accounts.create("Prueba Equivocada", {
    status: "active",
  });
  const username = await accounts.usernameOf(email);
  await openAccountsAsAdmin(page, accounts);
  const row = accountRow(page, "Activas", email);
  const dialog = page.getByRole("alertdialog");
  const save = dialog.getByRole("button", { name: "Guardar" });

  await chooseRowAction(row, "Editar");
  await expect(field(page, "Nombre completo")).toHaveValue("Prueba Equivocada");
  await expect(dialog).toContainText(`@${username}, no cambia`);
  await expectAccessible(page);
  await field(page, "Nombre completo").fill("a");
  await save.click();
  await expect(field(page, "Nombre completo")).toBeFocused();
  await expect(dialog).toBeVisible();

  await field(page, "Nombre completo").fill("Prueba Corregida");
  await field(page, "Cargo (opcional)").fill("Analista QA");
  await dialog.getByRole("radio", { name: /^Administrador/ }).check();
  await save.click();
  const notice = page.getByText("Guardaste los datos de Prueba Corregida");
  await expect(notice).toBeVisible();
  await expect(row.getByRole("button")).toBeFocused();
  await expect(row).toContainText("Prueba Corregida");
  await expect(row).toContainText("Analista QA");
  await expect(row.getByText("Administrador", { exact: true })).toBeVisible();

  const person = await (await browser.newContext()).newPage();
  await openAs(person, accounts, email, "/admin/accounts");
  await expect(
    person.getByRole("heading", { level: 1, name: "Cuentas" }),
  ).toBeVisible();

  // Quitar el rol surte efecto en la sesión que ya estaba abierta.
  await chooseRowAction(row, "Editar");
  await dialog.getByRole("radio", { name: /^Integrante/ }).check();
  await save.click();
  // Abierto, el diálogo oculta la fila y lo siguiente se cumpliría sin guardar.
  await expect(dialog).toBeHidden();
  await expect(row.getByText("Administrador", { exact: true })).toHaveCount(0);
  await person.reload();
  await expect(
    person.getByRole("heading", { name: "No encontramos esta página" }),
  ).toBeVisible();

  await person.goto(`/members/${username}`);
  await expect(
    person.getByRole("heading", { name: "Prueba Corregida" }),
  ).toBeVisible();
});

test("para un integrante, la administración no existe", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Activa", { status: "active" });
  const other = await accounts.create("Prueba Ajena", { status: "pending" });
  await page.goto("/sign-in");
  await signIn(page, email, accounts.password);
  await sessionMenu(page).click();
  await expect(page.getByRole("link", { name: "Mi perfil" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Administración/ })).toHaveCount(
    0,
  );

  await page.goto("/admin/accounts");
  await expect(
    page.getByRole("heading", { name: "No encontramos esta página" }),
  ).toBeVisible();
  await expectAccessible(page);
  const response = await page.request.get("/admin/accounts");
  expect(await response.text()).not.toContain(other);

  await page.goto("/admin/categories");
  await expect(
    page.getByRole("heading", { name: "No encontramos esta página" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^(Administración|Moderación)/ }),
  ).toHaveCount(0);
});

test("se busca una cuenta por el nombre, sin tildes", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Úrsula", { status: "inactive" });
  await openAccountsAsAdmin(page, accounts);

  await page.getByRole("searchbox", { name: "Buscar una persona" }).fill(
    `ursula ${email.split("@")[0]}`,
  );
  // Los contadores dicen en qué lista está.
  await expect(page.getByText("Nadie coincide con la búsqueda")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Desactivadas 1" }).click();
  const row = accountRow(page, "Desactivadas", email);
  await expect(row).toBeVisible();

  await chooseRowAction(row, "Volver a activar");
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Activar" })
    .click();
  await expect(
    page.getByText("Activaste la cuenta de Prueba Úrsula"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Activas 1" }).click();
  await expect(accountRow(page, "Activas", email)).toBeVisible();
});
