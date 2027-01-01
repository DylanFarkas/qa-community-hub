import AxeBuilder from "@axe-core/playwright";
import {
  test as base,
  expect,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test";
import { TestAccounts } from "./accounts";

export const test = base.extend<{ accounts: TestAccounts }>({
  // Playwright exige desestructurar el primer argumento.
  accounts: async ({}, provide) => {
    const accounts = new TestAccounts();
    try {
      await provide(accounts);
    } finally {
      // Un corte de red no debe dejar datos de prueba: se puede repetir.
      await accounts.deleteAll().catch(() => accounts.deleteAll());
    }
  },
});

/** Campo visible con ese nombre; Next.js conserva oculta la página anterior. */
export function field(page: Page, name: string) {
  return page.getByRole("textbox", { name, exact: true });
}

export async function signIn(page: Page, email: string, password: string) {
  await field(page, "Correo").fill(email);
  await field(page, "Contraseña").fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

/** Da a un navegador la sesión de esa persona, sin pasar por el ingreso. */
export async function addSession(
  context: BrowserContext,
  accounts: TestAccounts,
  email: string,
) {
  const { cookies } = await accounts.sessionFor(email);
  await context.addCookies(
    Array.from(cookies, ([name, value]) => ({
      name,
      value,
      domain: "localhost",
      path: "/",
    })),
  );
}

/** Abre una página con la sesión de esa persona. */
export async function openAs(
  page: Page,
  accounts: TestAccounts,
  email: string,
  path: string,
) {
  await addSession(page.context(), accounts, email);
  await page.goto(path);
  // La bandeja agrega a la dirección lo que abre.
  const { pathname } = new URL(path, "http://localhost");
  await expect(page).toHaveURL((url) => url.pathname === pathname);
}

/** Notificaciones de la bandeja; con espacio, la primera se abre sola. */
export function inboxItems(page: Page) {
  return page
    .getByRole("list", { name: "Notificaciones" })
    .getByRole("listitem");
}

/** La notificación que se está leyendo, con ese título. */
export function reading(page: Page, title: string | RegExp) {
  return page.getByRole("region", { name: title });
}

/**
 * Botón del menú de la cuenta; en el móvil, "Más". Solo aparece cuando la
 * cuenta está activa y ya se comprobó en el servidor.
 */
export function sessionMenu(page: Page) {
  return page.getByRole("button", {
    name: /^(Tu cuenta|Más(?! acciones))/,
  });
}

/** Enlace del menú a una sección. En el móvil, algunos están en "Más". */
export async function openSection(
  page: Page,
  name: "Pendientes" | "Favoritos" | "Mi perfil" | "Administración",
) {
  await expect(sessionMenu(page)).toBeVisible();
  const link = page
    .getByRole("navigation", { name: "Principal" })
    .or(page.getByRole("dialog"))
    .getByRole("link", { name: new RegExp(`^${name}`) });
  if (!(await link.isVisible())) await sessionMenu(page).click();
  await link.click();
}

/** Sección de la administración: en el menú lateral o, en el móvil, arriba. */
export async function openAdminSection(
  page: Page,
  name: "Cuentas" | "Categorías" | "Moderación" | "Actividad",
) {
  const link = adminSection(page, name);
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "page");
}

export function adminSection(page: Page, name: string) {
  return page
    .getByRole("list", { name: "Secciones de administración" })
    .or(page.getByRole("navigation", { name: "Administración" }))
    .getByRole("link", { name: new RegExp(`^${name}`) });
}

export async function goHome(page: Page) {
  await page.getByRole("link", { name: /^(Publicaciones|Inicio)$/ }).click();
}

/** Datos y acciones de una publicación, a un lado o bajo el título. */
export function postDetails(page: Page) {
  return page.getByRole("complementary", {
    name: "Detalles de la publicación",
  });
}

/** En qué va una publicación, en su página. */
export function postStatus(page: Page) {
  return postDetails(page)
    .getByText(/^(Sin respuesta hace .+|En conversación|Solucionada|Aporte)$/)
    .filter({ visible: true })
    .first();
}

/** Despliega los datos y las acciones, que en el móvil están plegados. */
export async function openDetails(page: Page) {
  await unfold(postDetails(page), /Detalles y acciones$/);
}

/** Datos de una persona y, en el perfil propio, lo de su cuenta. */
export function memberDetails(page: Page) {
  return page.getByRole("complementary", { name: "Datos de la persona" });
}

export async function openMemberDetails(page: Page) {
  await unfold(memberDetails(page), /^(Datos|Tus datos y tu cuenta)$/);
}

async function unfold(details: Locator, name: RegExp) {
  await expect(details).toBeVisible();
  const toggle = details.getByRole("button", { name });
  if (!(await toggle.isVisible())) return;
  if ((await toggle.getAttribute("aria-expanded")) === "false") {
    await toggle.click();
  }
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

/** Elige una imagen como fotografía propia, en el perfil. */
export async function choosePhoto(
  page: Page,
  photo: { name: string; mimeType: string; buffer: Buffer },
) {
  await page.getByRole("button", { name: /^Tu fotografía/ }).click();
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("menuitem", { name: /^(Subir|Cambiar) fotografía$/ })
    .click();
  await (await chooser).setFiles(photo);
}

/** Elige en el menú de tres puntos de una cuenta o una categoría. */
export async function chooseRowAction(row: Locator, name: string) {
  await row.getByRole("button", { name: /^Acciones de / }).click();
  await row.getByRole("menuitem", { name }).click();
}

/** Elige en el menú "Más acciones" de un mensaje. */
export async function chooseAction(
  message: Locator,
  name: "Editar" | "Eliminar" | "Retirar",
) {
  await message.getByRole("button", { name: "Más acciones" }).click();
  await message.getByRole("menuitem", { name }).click();
}

export async function signOut(page: Page) {
  await sessionMenu(page).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
}

export async function expectAccessible(page: Page) {
  // Mientras llegan los resultados, la lista está atenuada.
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
  // A mitad de una animación los colores todavía son semitransparentes. Las de
  // lo que no se ve, como los filtros cerrados, no avisan cuando terminan.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(({ effect }) =>
          (effect as KeyframeEffect).target?.checkVisibility(),
        )
        .map(({ finished }) => finished),
    ),
  );
  const { violations } = await new AxeBuilder({ page })
    // Viene apagada: que lo que se pulsa mida al menos 24 píxeles.
    .options({ rules: { "target-size": { enabled: true } } })
    .analyze();
  expect(violations).toEqual([]);
}

export { expect };
