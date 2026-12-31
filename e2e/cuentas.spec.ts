import {
  expect,
  expectAccessible,
  field,
  sessionMenu,
  signIn,
  signOut,
  test,
} from "./support/test";

test("una persona se registra, espera la aprobación y entra", async ({
  page,
  accounts,
}) => {
  const email = accounts.newEmail();
  const password = field(page, "Contraseña");
  const submit = page.getByRole("button", { name: "Crear cuenta" });

  await page.goto("/");
  await expect(page).toHaveURL("/sign-in");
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
  // La lista de requisitos se marca mientras se escribe.
  const rules = page.getByRole("listitem");
  await password.fill("Ab1");
  await expect(rules.filter({ hasText: "listo" })).toHaveCount(3);
  await expect(rules.filter({ hasText: "falta" })).toHaveText([
    /8 caracteres/,
    /Un símbolo/,
  ]);
  await password.fill(accounts.password);
  await expect(rules.filter({ hasText: "listo" })).toHaveCount(5);
  await submit.click();

  const pending = page.getByRole("heading", {
    name: "Falta que aprueben tu cuenta",
  });
  await expect(page).toHaveURL("/account-status");
  await expect(pending).toBeVisible();
  await expectAccessible(page);

  // Aún no puede entrar, ni desde el botón ni escribiendo la dirección.
  await page.getByRole("button", { name: "Comprobar de nuevo" }).click();
  await expect(page.getByText("Todavía no la han aprobado")).toBeVisible();
  await expect(pending).toBeVisible();
  await page.goto("/");
  await expect(page).toHaveURL("/account-status");

  // Tampoco recibe el contenido escondido en la respuesta del servidor.
  const author = await accounts.create("Prueba Autora", { status: "active" });
  const [post] = await accounts.publish(author, ["Una pregunta reservada"]);
  for (const path of ["/", `/posts/${post}`]) {
    const response = await page.request.get(path);
    expect(await response.text()).not.toContain("Una pregunta reservada");
  }

  await accounts.setStatus(email, "active");
  await page.getByRole("button", { name: "Comprobar de nuevo" }).click();
  await expect(sessionMenu(page)).toBeVisible();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("link", { name: "Una pregunta reservada" }).first(),
  ).toBeVisible();
  await expectAccessible(page);
});

test("no se puede registrar un correo que ya tiene cuenta", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Existente", { status: "active" });

  await page.goto("/sign-up");
  await field(page, "Nombre completo").fill("Otra Persona");
  await field(page, "Correo").fill(email.toUpperCase());
  await field(page, "Contraseña").fill(accounts.password);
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

  await page.goto("/?tag=api");
  await expect(page).toHaveURL(/\/sign-in\?next=/);

  await signIn(page, email, "Equivocada#1");
  await expect(
    page.getByText("El correo o la contraseña no son correctos."),
  ).toBeVisible();

  await signIn(page, email, accounts.password);
  await expect(page).toHaveURL("/?tag=api");
  const menu = sessionMenu(page);
  await expect(menu).toBeVisible();

  // Con la sesión abierta, la página de ingreso lleva al inicio.
  await page.goto("/sign-in");
  await expect(page).toHaveURL("/");
  await expect(menu).toBeVisible();

  await signOut(page);
  await expect(page).toHaveURL("/sign-in");
  await page.goBack();
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(menu).toBeHidden();
});

test("al desactivar una cuenta pierde el acceso sin cerrar sesión", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Retirada", { status: "active" });
  await page.goto("/sign-in");
  await signIn(page, email, accounts.password);
  await expect(sessionMenu(page)).toBeVisible();

  await accounts.setStatus(email, "inactive");
  await page.reload();

  await expect(page).toHaveURL("/account-status");
  await expect(
    page.getByRole("heading", { name: "Tu cuenta está desactivada" }),
  ).toBeVisible();
});

test("si se borra la cuenta, la sesión abierta no entra en un bucle", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Borrada", { status: "active" });
  await page.goto("/sign-in");
  await signIn(page, email, accounts.password);
  await expect(sessionMenu(page)).toBeVisible();

  await accounts.deleteAll();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Tu cuenta ya no existe" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/sign-in");
});
