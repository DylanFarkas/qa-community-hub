import {
  expect,
  expectAccessible,
  field,
  openAs,
  openDetails,
  openSection,
  postDetails,
  test,
} from "./support/test";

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
  await openSection(page, "Mi perfil");
  const jobTitle = field(page, "Tu cargo (opcional)");
  // También está en el menú, junto al nombre, y en páginas que quedan ocultas.
  const shownTitle = page
    .getByRole("main")
    .getByText("Analista QA", { exact: true })
    .filter({ visible: true });
  const save = page.getByRole("button", { name: "Guardar", exact: true });

  await jobTitle.fill("a");
  await save.click();
  await expect(jobTitle).toHaveAccessibleDescription(/al menos 2 caracteres/);
  await jobTitle.fill("  Analista   QA ");
  await save.click();
  await expect(page.getByText("Cargo guardado.")).toBeVisible();
  await expect(shownTitle).toBeVisible();
  await expectAccessible(page);

  await page.goto(`/posts/${post}`);
  await openDetails(page);
  await expect(
    postDetails(page).getByText("Analista QA", { exact: true }),
  ).toBeVisible();

  await openSection(page, "Mi perfil");
  await expect(jobTitle).toHaveValue("Analista QA");
  await jobTitle.fill("");
  await save.click();
  await expect(page.getByText("Cargo guardado.")).toBeVisible();
  await expect(shownTitle).toHaveCount(0);
});

test("cada persona pone, cambia y quita su fotografía", async ({
  page,
  browser,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana Foto", { status: "active" });
  const beto = await accounts.create("Prueba Beto Foto", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta con fotografía"]);
  const profile = `/members/${await accounts.usernameOf(ana)}`;
  await openAs(page, accounts, ana, profile);
  const initials = page.locator("header").getByText("PA", { exact: true });
  await expect(initials).toBeVisible();

  const input = page.getByRole("button", { name: "Tu fotografía (opcional)" });
  await input.setInputFiles({
    name: "falsa.png",
    mimeType: "image/png",
    buffer: Buffer.from("esto no es una imagen"),
  });
  await expect(page.getByText(/No se pudo usar esa imagen/)).toBeVisible();

  const photo = {
    name: "foto.png",
    mimeType: "image/png",
    buffer: await page.screenshot(),
  };
  const saved = page.getByText("Fotografía guardada.");
  const avatar = page.locator("header img:visible");
  await input.setInputFiles(photo);
  await expect(saved).toBeVisible({ timeout: 20_000 });
  await expect
    .poll(() =>
      avatar.evaluate((img: HTMLImageElement) => [
        img.naturalWidth,
        img.naturalHeight,
      ]),
    )
    .toEqual([256, 256]);
  await expectAccessible(page);
  const first = (await avatar.getAttribute("src"))!;

  // Al cambiarla, la anterior se borra.
  await input.setInputFiles(photo);
  await expect(avatar).not.toHaveAttribute("src", first, { timeout: 20_000 });
  await expect(saved).toBeVisible();
  await expect.poll(async () => (await accounts.filesOf(ana)).length).toBe(1);

  // El resto del equipo la ve junto a lo que escribe, pero no la cambia.
  const other = await (await browser.newContext()).newPage();
  await openAs(other, accounts, beto, `/posts/${post}`);
  const shown = postDetails(other).locator("img:visible");
  await expect
    .poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(256);
  await other.goto(profile);
  await expect(other.locator("header img")).toBeVisible();
  await expect(
    other.getByRole("button", { name: "Tu fotografía (opcional)" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Quitar fotografía" }).click();
  await expect(page.getByText("Fotografía quitada.")).toBeVisible();
  await expect(initials).toBeVisible();
  await expect.poll(() => accounts.filesOf(ana)).toEqual([]);
});
