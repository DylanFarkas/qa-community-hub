import { expect, expectAccessible, field, signIn, test } from "./support/test";

test("una persona se registra, espera la aprobación y entra", async ({
  page,
  accounts,
}) => {
  const email = accounts.newEmail();
  const password = field(page, "Contraseña");
  const submit = page.getByRole("button", { name: "Crear cuenta" });

  await page.goto("/");
  await expect(page).toHaveURL("/ingresar");
  await expectAccessible(page);
  await page.getByRole("link", { name: "Regístrate" }).click();
  await expect(page).toHaveTitle("Crear cuenta · Calidosos QA Hub");

  // Los errores aparecen junto a cada campo y el primero recibe el foco.
  await submit.click();
  await expect(field(page, "Nombre completo")).toBeFocused();
  await expect(password).toHaveAccessibleDescription(/Falta: mínimo 8/);
  await expectAccessible(page);

  await field(page, "Nombre completo").fill("Prueba Registro");
  await field(page, "Correo").fill(email);
  await password.fill(accounts.password);
  await submit.click();

  const pending = page.getByRole("heading", { name: /pendiente de aprob/ });
  await expect(page).toHaveURL("/cuenta-pendiente");
  await expect(pending).toBeVisible();
  await expectAccessible(page);

  // Aún no puede entrar, ni desde el botón ni escribiendo la dirección.
  await page.getByRole("button", { name: "Comprobar de nuevo" }).click();
  await expect(pending).toBeVisible();
  await page.goto("/");
  await expect(page).toHaveURL("/cuenta-pendiente");
  const home = await page.request.get("/");
  expect(await home.text()).not.toContain("Hola,");

  await accounts.setStatus(email, "active");
  await page.getByRole("button", { name: "Comprobar de nuevo" }).click();
  await expect(
    page.getByRole("heading", { name: "Hola, Prueba Registro" }),
  ).toBeVisible();
  await expect(page).toHaveURL("/");
  await expectAccessible(page);
});

test("no se puede registrar un correo que ya tiene cuenta", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Existente", { status: "active" });

  await page.goto("/registro");
  await field(page, "Nombre completo").fill("Otra Persona");
  await field(page, "Correo").fill(email.toUpperCase());
  await field(page, "Contraseña")
    .fill(accounts.password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(field(page, "Correo")).toHaveAccessibleDescription(
    "Ya existe una cuenta con este correo.",
  );
  await expect(field(page, "Correo")).toBeFocused();
});

test("al ingresar se vuelve a la página solicitada y al salir se cierra", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Activa", { status: "active" });

  await page.goto("/?etiqueta=api");
  await expect(page).toHaveURL(/\/ingresar\?volver=/);

  await signIn(page, email, "Equivocada#1");
  await expect(
    page.getByText("El correo o la contraseña no son correctos."),
  ).toBeVisible();

  await signIn(page, email, accounts.password);
  await expect(page).toHaveURL("/?etiqueta=api");
  const greeting = page.getByRole("heading", { name: "Hola, Prueba Activa" });
  await expect(greeting).toBeVisible();

  // Con la sesión abierta, la página de ingreso lleva al inicio.
  await page.goto("/ingresar");
  await expect(page).toHaveURL("/");
  await expect(greeting).toBeVisible();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/ingresar");
  await page.goBack();
  await expect(page).toHaveURL(/\/ingresar/);
  await expect(greeting).toBeHidden();
});

test("al desactivar una cuenta pierde el acceso sin cerrar sesión", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Retirada", { status: "active" });
  await page.goto("/ingresar");
  await signIn(page, email, accounts.password);
  await expect(page.getByRole("heading", { name: /^Hola/ })).toBeVisible();

  await accounts.setStatus(email, "inactive");
  await page.reload();

  await expect(page).toHaveURL("/cuenta-pendiente");
  await expect(
    page.getByRole("heading", { name: "Tu cuenta está desactivada" }),
  ).toBeVisible();
});

test("si se borra la cuenta, la sesión abierta no entra en un bucle", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Borrada", { status: "active" });
  await page.goto("/ingresar");
  await signIn(page, email, accounts.password);
  await expect(page.getByRole("heading", { name: /^Hola/ })).toBeVisible();

  await accounts.deleteAll();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Tu cuenta ya no existe" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/ingresar");
});
