import type { Page } from "@playwright/test";
import {
  expect,
  expectAccessible,
  openAs,
  openSection,
  sessionMenu,
  test,
} from "./support/test";

function menu(page: Page) {
  return page.getByRole("navigation", { name: "Principal" });
}

function menuLink(page: Page, name: string) {
  return menu(page).getByRole("link", { name });
}

test.describe("menú lateral", () => {
  test.skip(({ isMobile }) => isMobile, "En el móvil es una barra inferior.");

  test("marca dónde se está y abre las categorías", async ({
    page,
    accounts,
  }) => {
    const email = await accounts.create("Prueba Menú", { status: "active" });
    const post = await accounts.createPost(email, {
      title: "Una pregunta del menú",
      category: "Procesos bancarios",
    });
    await openAs(page, accounts, email, "/");
    const posts = menuLink(page, "Publicaciones");
    await expect(posts).toHaveAttribute("aria-current", "page");

    // Las categorías cerradas no están al alcance del teclado.
    const category = menuLink(page, "Procesos bancarios");
    await expect(category).toBeHidden();
    const toggle = menu(page).getByRole("button", { name: "Categorías" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await category.click();
    await expect(page).toHaveURL(/\/\?category=\d+$/);
    await expect(category).toHaveAttribute("aria-current", "page");
    await expect(posts).not.toHaveAttribute("aria-current");
    await expectAccessible(page);

    // Al cerrarlas, se marca la sección que las contiene.
    await toggle.click();
    await expect(category).toBeHidden();
    await expect(posts).toHaveAttribute("aria-current", "page");

    await page.goto(`/posts/${post}`);
    await expect(posts).toHaveAttribute("aria-current", "true");
    await openSection(page, "Favoritos");
    await expect(menuLink(page, "Favoritos")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(posts).not.toHaveAttribute("aria-current");
  });

  test("se contrae a iconos con nombre y lo recuerda", async ({
    page,
    accounts,
  }) => {
    const email = await accounts.create("Prueba Menú", { status: "active" });
    await openAs(page, accounts, email, "/pending");
    const sidebar = page.getByRole("complementary", { name: "Menú" });
    await expect(sidebar).toHaveCSS("width", "256px");
    await page.getByRole("button", { name: "Contraer el menú" }).click();
    await expect(sidebar).toHaveCSS("width", "64px");

    await page.reload();
    const expand = page.getByRole("button", { name: "Expandir el menú" });
    await expect(expand).toBeVisible();
    await expect(sidebar).toHaveCSS("width", "64px");
    // Con el cursor o con el teclado, aparece el nombre.
    const favorites = menuLink(page, "Favoritos");
    await favorites.hover();
    // El nombre del enlace está transparente; este es el que se ve al lado.
    await expect(page.getByText("Favoritos", { exact: true })).toHaveCount(2);
    await expectAccessible(page);
    await favorites.click();
    await expect(page).toHaveURL("/favorites");

    await sessionMenu(page).click();
    await expect(page.getByRole("link", { name: "Mi perfil" })).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(sessionMenu(page)).toBeFocused();

    await expand.click();
    await expect(sidebar).toHaveCSS("width", "256px");
  });

  test("Buscar deja el cursor en el buscador, sin perder los filtros", async ({
    page,
    accounts,
  }) => {
    const email = await accounts.create("Prueba Menú", { status: "active" });
    await openAs(page, accounts, email, "/favorites");
    const search = page.getByRole("searchbox", { name: "Buscar" });

    await menuLink(page, "Buscar").click();
    await expect(page).toHaveURL("/#search");
    await expect(search).toBeFocused();

    await page.goto("/?kind=question");
    await expect(search).toBeVisible();
    await menuLink(page, "Buscar").click();
    await expect(search).toBeFocused();
    await expect(page).toHaveURL("/?kind=question");
  });
});

test("cada persona elige el tema, y se conserva", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Tema", {
    status: "active",
    role: "admin",
  });
  const post = await accounts.createPost(email, {
    title: "Una pregunta a oscuras",
    body: "Con [un enlace](https://example.com), `código` y\n\n> una cita",
  });
  const html = page.locator("html");
  await openAs(page, accounts, email, "/");
  await expect(html).toHaveAttribute("data-theme", "light");

  await sessionMenu(page).click();
  await page.getByRole("button", { name: "Oscuro" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expectAccessible(page);
  await page.keyboard.press("Escape");

  for (const path of [
    "/",
    `/posts/${post}`,
    "/posts/new",
    "/pending",
    "/admin/accounts",
    "/admin/categories",
    "/admin/moderation",
    "/admin/activity",
  ]) {
    await page.goto(path);
    await expect(sessionMenu(page)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Cargando…").filter({ visible: true }))
      .toHaveCount(0);
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expectAccessible(page);
  }
});

test("sin elegir, usa el tema del sistema", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/sign-in");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectAccessible(page);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("la administración avisa de las cuentas por aprobar", async ({
  page,
  accounts,
}) => {
  const admin = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  await accounts.create("Prueba Pendiente", { status: "pending" });
  await openAs(page, accounts, admin, "/");
  await openSection(page, "Administración");
  await expect(page).toHaveURL("/admin/accounts");
  await page.goto("/admin/activity");
  await expect(sessionMenu(page)).toBeVisible();
  const link = page.getByRole("link", { name: /^Administración/ });
  if (!(await link.isVisible())) await sessionMenu(page).click();
  await expect(link).toContainText(/\d+ por aprobar/);
  await expect(link).toHaveAttribute("aria-current", "true");
});

test("se puede saltar el menú con el teclado", async ({ page, accounts }) => {
  const email = await accounts.create("Prueba Teclado", { status: "active" });
  await openAs(page, accounts, email, "/pending");
  await expect(sessionMenu(page)).toBeVisible();
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Ir al contenido" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});
