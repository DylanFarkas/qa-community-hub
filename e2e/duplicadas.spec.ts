import {
  expect,
  expectAccessible,
  field,
  openAs,
  openDetails,
  test,
} from "./support/test";

test("un administrador marca una pregunta como duplicada y quita la marca", async ({
  page,
  browser,
  accounts,
}) => {
  const admin = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const [original, repeated] = await accounts.publish(ana, [
    "La pregunta original",
    "La pregunta repetida",
  ]);
  const [contribution] = await accounts.publish(
    ana,
    ["Un aporte cualquiera"],
    "contribution",
  );

  // Un aporte no se marca.
  await openAs(page, accounts, admin, `/posts/${contribution}`);
  await openDetails(page);
  await expect(
    page.getByRole("button", { name: "Retirar publicación" }),
  ).toBeVisible();
  const mark = page.getByRole("button", { name: "Marcar como duplicada" });
  await expect(mark).toHaveCount(0);

  await page.goto(`/posts/${repeated}`);
  await openDetails(page);
  await mark.click();
  const link = field(page, "Enlace de la pregunta original");
  const confirm = page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Marcar" });
  await expect(link).toBeFocused();
  await expectAccessible(page);
  await link.fill("una pregunta parecida");
  await confirm.click();
  await expect(link).toHaveAccessibleDescription(/Pega el enlace/);
  await link.fill(`/posts/${repeated}`);
  await confirm.click();
  await expect(link).toHaveAccessibleDescription(/Debe ser otra pregunta/);
  await link.fill(new URL(`/posts/${original}`, page.url()).href);
  await confirm.click();
  const unmark = page.getByRole("button", { name: "Ya no es duplicada" });
  await expect(unmark).toBeFocused();

  // El equipo ve el aviso y llega a la original.
  const person = await (await browser.newContext()).newPage();
  await openAs(person, accounts, ana, `/posts/${repeated}`);
  await expect(person.getByText(/Esta pregunta ya se había hecho/)).toBeVisible();
  await openDetails(person);
  await expect(
    person.getByRole("button", { name: "Ya no es duplicada" }),
  ).toHaveCount(0);
  await expectAccessible(person);
  await person
    .getByText(/Esta pregunta ya se había hecho/)
    .getByRole("link", { name: "La pregunta original" })
    .click();
  await expect(person).toHaveURL(`/posts/${original}`);

  await unmark.click();
  await expect(mark).toBeFocused();
  await expect(page.getByText(/Esta pregunta ya se había hecho/)).toHaveCount(0);
});
