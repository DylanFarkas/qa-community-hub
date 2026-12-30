import { expect, expectAccessible, field, openAs, test } from "./support/test";

test("un administrador crea, renombra y desactiva una categoría", async ({
  page,
  browser,
  accounts,
}) => {
  const first = accounts.newCategory();
  const name = accounts.newCategory();
  const admin = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  const member = await accounts.create("Prueba Activa", { status: "active" });

  await openAs(page, accounts, admin, "/admin/accounts");
  await page
    .getByRole("navigation", { name: "Administración" })
    .getByRole("link", { name: "Categorías" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Categorías" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Administración" })
      .getByRole("link", { name: "Categorías" }),
  ).toHaveAttribute("aria-current", "page");
  await expectAccessible(page);

  const dialog = page.getByRole("alertdialog");
  const save = dialog.getByRole("button", { name: "Guardar" });
  const rows = page
    .getByRole("list", { name: "Categorías" })
    .getByRole("listitem");

  // Crear, y no repetir un nombre.
  const create = page.getByRole("button", { name: "Nueva categoría" });
  await create.click();
  await expect(field(page, "Nombre")).toBeFocused();
  await expectAccessible(page);
  await field(page, "Nombre").fill(first);
  await save.click();
  await expect(page.getByText(`Creaste la categoría “${first}”.`)).toBeVisible();
  await expect(create).toBeFocused();
  await create.click();
  await field(page, "Nombre").fill(first.toUpperCase());
  await save.click();
  await expect(field(page, "Nombre")).toHaveAccessibleDescription(
    /Ya existe una categoría/,
  );
  await dialog.getByRole("button", { name: "Cancelar" }).click();

  // El nombre nuevo llega a lo que ya está publicado.
  const title = `Prueba en ${first}`;
  const post = await accounts.createPost(member, { title, category: first });
  await rows
    .filter({ hasText: first })
    .getByRole("button", { name: "Renombrar" })
    .click();
  await expect(field(page, "Nombre")).toHaveValue(first);
  await field(page, "Nombre").fill(name);
  await save.click();
  await expect(page.getByText(`ahora se llama “${name}”`)).toBeVisible();
  const row = rows.filter({ hasText: name });
  await expect(row).toContainText("1 publicación");

  await row.getByRole("button", { name: "Desactivar" }).click();
  await expect(row.getByText("Desactivada", { exact: true })).toBeVisible();
  await expect(row.getByRole("button", { name: "Activar" })).toBeFocused();
  await expectAccessible(page);

  // Desactivada: no se ofrece al publicar, pero lo publicado la conserva.
  const person = await (await browser.newContext()).newPage();
  await openAs(person, accounts, member, "/posts/new");
  const options = person
    .getByRole("combobox", { name: "Categoría" })
    .getByRole("option");
  await expect(options.filter({ hasText: "Otros" })).toHaveCount(1);
  await expect(options.filter({ hasText: name })).toHaveCount(0);

  await person.goto(`/posts/${post}/edit`);
  await expect(
    person
      .getByRole("combobox", { name: "Categoría" })
      .locator("option:checked"),
  ).toHaveText(name);

  await person.goto("/");
  await person.getByRole("button", { name: "Filtros" }).click();
  await person
    .getByRole("combobox", { name: "Categoría" })
    .selectOption({ label: name });
  await expect(
    person.getByRole("button", { name: `Quitar filtro: ${name}` }),
  ).toBeVisible();
  await expect(person.getByRole("link", { name: title })).toBeVisible();

  await row.getByRole("button", { name: "Activar" }).click();
  await expect(page.getByText(`Activaste “${name}”.`)).toBeVisible();
  await expect(row.getByText("Desactivada", { exact: true })).toHaveCount(0);
});
