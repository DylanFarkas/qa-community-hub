import { expect, expectAccessible, field, openAs, test } from "./support/test";

test("el perfil reúne lo que publicó una persona", async ({
  page,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana Perfil", { status: "active" });
  const beto = await accounts.create("Prueba Beto Perfil", {
    status: "active",
  });
  const [post] = await accounts.publish(ana, ["Una pregunta de Ana"]);
  await accounts.publish(beto, ["Una pregunta de Beto"]);
  await accounts.reply(beto, post, "Una respuesta de Beto");

  await openAs(page, accounts, ana, `/posts/${post}`);
  await page
    .getByRole("article", { name: "Mensaje de Prueba Beto Perfil" })
    .getByRole("link", { name: "Prueba Beto Perfil" })
    .click();
  await expect(page).toHaveURL(/\/members\/prueba\.beto\.perfil\d*$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Prueba Beto Perfil" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Prueba Beto Perfil · Calidosos QA Hub");
  const list = page.getByRole("list", { name: "Publicaciones" });
  await expect(
    list.getByRole("link", { name: "Una pregunta de Beto" }),
  ).toBeVisible();
  await expect(
    list.getByRole("link", { name: "Una pregunta de Ana" }),
  ).toHaveCount(0);
  // El perfil de otra persona no se edita.
  await expect(field(page, "Tu cargo (opcional)")).toHaveCount(0);
  await expectAccessible(page);

  // Lo que compartió sigue ahí aunque su cuenta se desactive.
  await accounts.setStatus(beto, "inactive");
  await page.reload();
  await expect(page.getByText("Cuenta inactiva")).toBeVisible();
  await expect(
    list.getByRole("link", { name: "Una pregunta de Beto" }),
  ).toBeVisible();
});

test("una solicitud sin aprobar no tiene perfil, ni para un administrador", async ({
  page,
  accounts,
}) => {
  const admin = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  const pending = await accounts.create("Prueba Solicitud", {
    status: "pending",
  });
  const username = await accounts.usernameOf(pending);
  await openAs(page, accounts, admin, `/members/${username}`);
  const notFound = page.getByRole("heading", {
    name: "No encontramos esta página",
  });
  await expect(notFound).toBeVisible();
  await page.goto("/members/nadie%20con%2Feste%20nombre");
  await expect(notFound).toBeVisible();

  await page.goto(`/members/${await accounts.usernameOf(admin)}`);
  await expect(page.getByText("Administrador", { exact: true })).toBeVisible();
});

test("cada persona escribe su propio cargo", async ({ page, accounts }) => {
  const email = await accounts.create("Prueba Cargo", { status: "active" });
  const [post] = await accounts.publish(email, ["Una pregunta con cargo"]);
  await openAs(page, accounts, email, "/");
  await page.getByRole("link", { name: "Mi perfil" }).click();
  const jobTitle = field(page, "Tu cargo (opcional)");
  const save = page.getByRole("button", { name: "Guardar" });

  await jobTitle.fill("a");
  await save.click();
  await expect(jobTitle).toHaveAccessibleDescription(/al menos 2 caracteres/);
  await jobTitle.fill("  Analista   QA ");
  await save.click();
  await expect(page.getByText("Cargo guardado.")).toBeVisible();
  await expect(page.getByText("Analista QA", { exact: true })).toBeVisible();
  await expectAccessible(page);

  await page.goto(`/posts/${post}`);
  await expect(page.getByText(/Prueba Cargo, Analista QA/)).toBeVisible();

  await page.getByRole("link", { name: "Mi perfil" }).click();
  await expect(jobTitle).toHaveValue("Analista QA");
  await jobTitle.fill("");
  await save.click();
  await expect(page.getByText("Cargo guardado.")).toBeVisible();
  await expect(page.getByText("Analista QA", { exact: true })).toHaveCount(0);
});
