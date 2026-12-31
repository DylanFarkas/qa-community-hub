import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  field,
  goHome,
  openAs,
  openDetails,
  test,
} from "./support/test";
import type { TestAccounts } from "./support/accounts";

async function openAsNew(
  page: Page,
  accounts: TestAccounts,
  fullName: string,
  path: string,
) {
  const email = await accounts.create(fullName, { status: "active" });
  await openAs(page, accounts, email, path);
  return email;
}

function category(page: Page) {
  return page.getByRole("combobox", { name: "Categoría" });
}

async function fillPost(page: Page, title: string, body: string) {
  await field(page, "Título").fill(title);
  await field(page, "Contenido").fill(body);
  await category(page).selectOption({ label: "Automatización" });
}

/** En el móvil, la vista previa reemplaza al formulario. */
async function showPreview(page: Page) {
  const button = page.getByRole("button", { name: "Vista previa" });
  if (await button.isVisible()) await button.click();
}

async function showForm(page: Page) {
  const button = page.getByRole("button", { name: "Escribir" });
  if (await button.isVisible()) await button.click();
}

/** Publica y devuelve la dirección de la publicación. */
async function publish(page: Page, title: string, body = "Contenido.") {
  await fillPost(page, title, body);
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: title }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/posts\/\d+$/);
  return new URL(page.url()).pathname;
}

test("una persona publica una pregunta, la edita y la elimina", async ({
  page,
  accounts,
}) => {
  const tag = accounts.newTag();
  await openAsNew(page, accounts, "Prueba Autora", "/");
  await page.getByRole("link", { name: "Nueva publicación" }).click();
  await expect(page).toHaveURL("/posts/new");
  await expect(page.getByText(/^Sin datos de clientes/)).toBeVisible();
  await expect(page.getByRole("radio", { name: /Pregunta/ })).toBeChecked();
  await expectAccessible(page);

  await fillPost(
    page,
    "¿Cómo automatizo  este flujo?",
    '# Contexto\n\nUso **Postman**. <img src=x onerror="document.title=1">\n\n| a | b |\n|---|---|\n| 1 | 2 |',
  );
  await field(page, "Etiquetas (opcional)").fill(`#${tag.toUpperCase()}`);
  await field(page, "Etiquetas (opcional)").press("Enter");
  await expect(field(page, "Contenido")).toHaveValue(/^# Contexto/);

  // La vista previa interpreta lo mismo que la publicación.
  const preview = page.getByRole("region", { name: "Vista previa" });
  await showPreview(page);
  await expect(
    preview.getByRole("heading", { name: "¿Cómo automatizo este flujo?" }),
  ).toBeVisible();
  await expect(preview.locator("strong")).toHaveText("Postman");
  await expect(preview.getByRole("table")).toBeVisible();
  await expect(preview).toContainText("Prueba Autora");
  await expect(preview).toContainText("Automatización");
  await expect(preview).toContainText(`#${tag}`);
  await expect(preview).toContainText("<img src=x");
  await expect(preview.locator("img")).toHaveCount(0);
  await expectAccessible(page);
  await showForm(page);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();

  const article = page.getByRole("article");
  await expect(
    article.getByRole("heading", {
      level: 1,
      name: "¿Cómo automatizo este flujo?",
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/posts\/\d+$/);
  await expect(page).toHaveTitle(/^¿Cómo automatizo este flujo\?/);
  await openDetails(page);
  await expect(article).toContainText("Pregunta");
  await expect(article).toContainText("Automatización");
  await expect(article).toContainText("Prueba Autora");
  await expect(article).not.toContainText("Editada");
  await expect(
    article.getByRole("list", { name: "Etiquetas" }).getByText(tag),
  ).toBeVisible();
  await expect(
    article.getByRole("heading", { level: 2, name: "Contexto" }),
  ).toBeVisible();
  await expect(article.locator("strong")).toHaveText("Postman");
  await expect(article.getByRole("table")).toBeVisible();
  // El HTML se muestra escrito, no se interpreta.
  await expect(article).toContainText("<img src=x");
  await expect(article.locator("img")).toHaveCount(0);
  await expectAccessible(page);
  const postUrl = new URL(page.url()).pathname;

  await article.getByRole("link", { name: "Editar" }).click();
  await expect(page).toHaveURL(`${postUrl}/edit`);
  await expect(field(page, "Título")).toHaveValue(
    "¿Cómo automatizo este flujo?",
  );
  await expect(category(page).locator("option:checked")).toHaveText(
    "Automatización",
  );
  const chosenTags = page.getByRole("list", { name: "Etiquetas elegidas" });
  await expect(chosenTags.getByRole("listitem")).toHaveText([tag]);
  // El tipo no se puede cambiar.
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expectAccessible(page);

  await field(page, "Título").fill("¿Cómo automatizo el flujo de pagos?");
  await page.getByRole("button", { name: `Quitar ${tag}` }).click();
  await expect(chosenTags).toHaveCount(0);
  await expect(field(page, "Etiquetas (opcional)")).toBeFocused();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(postUrl);
  await expect(
    article.getByRole("heading", {
      level: 1,
      name: "¿Cómo automatizo el flujo de pagos?",
    }),
  ).toBeVisible();
  await expect(article).toContainText("Editada");
  await openDetails(page);
  await expect(article.getByRole("list", { name: "Etiquetas" })).toHaveCount(0);

  await article.getByRole("button", { name: "Eliminar" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("no se puede deshacer");
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await article.getByRole("button", { name: "Eliminar" }).click();
  await dialog.getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL("/");
  await expect(dialog).toBeHidden();

  await page.goto(postUrl);
  await expect(
    page.getByRole("heading", { level: 1, name: "No encontramos esta página" }),
  ).toBeVisible();
});

test("el formulario explica qué falta y conserva lo escrito", async ({
  page,
  accounts,
}) => {
  await openAsNew(page, accounts, "Prueba Errores", "/posts/new");
  await field(page, "Título").fill("Hola");
  await field(page, "Etiquetas (opcional)").fill("a, b, c, d, e, f");
  await page.getByRole("button", { name: "Publicar" }).click();

  await expect(field(page, "Título")).toHaveAccessibleDescription(
    "Escribe un título de al menos 5 caracteres.",
  );
  await expect(field(page, "Título")).toBeFocused();
  await expect(field(page, "Contenido")).toHaveAccessibleDescription(
    /Escribe el contenido\.$/,
  );
  await expect(category(page)).toHaveAccessibleDescription(
    "Elige una categoría.",
  );
  await expect(
    field(page, "Etiquetas (opcional)"),
  ).toHaveAccessibleDescription(/Usa 5 etiquetas como máximo\.$/);
  await expect(field(page, "Título")).toHaveValue("Hola");
  await expect(page).toHaveURL("/posts/new");
  await expectAccessible(page);
});

test("una segunda publicación empieza en blanco", async ({
  page,
  accounts,
}) => {
  await openAsNew(page, accounts, "Prueba Aportes", "/posts/new");
  await page.getByRole("radio", { name: /Aporte/ }).check();
  await publish(page, "Primer aporte de prueba");
  await expect(page.getByRole("article")).toContainText("Aporte");

  await goHome(page);
  await expect(page).toHaveURL("/");
  await page.getByRole("link", { name: "Nueva publicación" }).click();
  await expect(page).toHaveURL("/posts/new");
  await expect(field(page, "Título")).toHaveValue("");
  await expect(field(page, "Contenido")).toHaveValue("");
  await expect(page.getByRole("radio", { name: /Pregunta/ })).toBeChecked();
});

test("los botones dan formato y las teclas no pierden el texto", async ({
  page,
  accounts,
}) => {
  await openAsNew(page, accounts, "Prueba Formato", "/posts/new");
  const text = field(page, "Contenido");
  await field(page, "Título").fill("Título de una línea");
  await field(page, "Título").press("Enter");
  await expect(text).toBeFocused();
  await expect(field(page, "Título")).toHaveValue("Título de una línea");

  await text.fill("un texto");
  await text.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "Negrita" }).click();
  await expect(text).toHaveValue("**un texto**");
  await expect(text).toBeFocused();
  await page.keyboard.type("otro");
  await expect(text).toHaveValue("**otro**");

  // La barra es una sola parada del tabulador; dentro se usan las flechas.
  await page.getByRole("button", { name: "Negrita" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("button", { name: "Código", exact: true }),
  ).toBeFocused();

  // En las etiquetas, Enter agrega en vez de publicar.
  const tags = field(page, "Etiquetas (opcional)");
  await tags.fill("Móvil");
  await tags.press("Enter");
  await expect(
    page.getByRole("list", { name: "Etiquetas elegidas" }),
  ).toHaveText("móvil");
  await expect(tags).toHaveValue("");
  await expect(page).toHaveURL("/posts/new");

  // Un enlace de la vista previa no se lleva el formulario.
  await text.fill("Mira [el inicio](/)");
  await showPreview(page);
  const [tab] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: "el inicio" }).click(),
  ]);
  await tab.close();
  await showForm(page);
  await expect(text).toHaveValue("Mira [el inicio](/)");
});

test("solo su autor puede cambiar una publicación", async ({
  page,
  browser,
  accounts,
}) => {
  await openAsNew(page, accounts, "Prueba Autora", "/posts/new");
  const postUrl = await publish(page, "Publicación de otra persona");

  const reader = await (await browser.newContext()).newPage();
  await openAsNew(reader, accounts, "Prueba Lectora", postUrl);
  await expect(
    reader.getByRole("heading", { name: "Publicación de otra persona" }),
  ).toBeVisible();
  await openDetails(reader);
  await expect(reader.getByRole("link", { name: "Editar" })).toHaveCount(0);
  await expect(reader.getByRole("button", { name: "Eliminar" })).toHaveCount(0);

  await reader.goto(`${postUrl}/edit`);
  await expect(field(reader, "Título")).toHaveCount(0);
  await expect(
    reader.getByRole("heading", { level: 1, name: "No encontramos esta página" }),
  ).toBeVisible();
});

test("una cuenta desactivada no publica y conserva su texto", async ({
  page,
  accounts,
}) => {
  const email = await openAsNew(page, accounts, "Prueba Pausa", "/posts/new");
  await fillPost(page, "Texto que no quiero perder", "Mucho trabajo.");
  await accounts.setStatus(email, "inactive");
  await page.getByRole("button", { name: "Publicar" }).click();

  await expect(page.getByText(/tu cuenta no está activa/)).toBeVisible();
  await expect(field(page, "Contenido")).toHaveValue("Mucho trabajo.");
});

test("una dirección que no es de una publicación no rompe la página", async ({
  page,
  accounts,
}) => {
  await openAsNew(page, accounts, "Prueba Enlaces", "/posts/999999999");
  const notFound = page.getByRole("heading", {
    level: 1,
    name: "No encontramos esta página",
  });
  await expect(notFound).toBeVisible();
  for (const path of ["/posts/abc", "/posts/0", `/posts/${"9".repeat(30)}`]) {
    await page.goto(path);
    await expect(notFound).toBeVisible();
  }
});
