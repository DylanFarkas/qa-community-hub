import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import {
  addSession,
  chooseAction,
  expect,
  expectAccessible,
  field,
  openAs,
  openDetails,
  test,
} from "./support/test";

function textFile(name: string, content = "Contenido del registro") {
  return { name, mimeType: "text/plain", buffer: Buffer.from(content) };
}

/** Por su rol, para no encontrar el de una página que quedó oculta. */
function fileInput(page: Page) {
  return page.getByRole("button", {
    name: /^(Archivos \(opcional\)|Adjuntar archivos)$/,
  });
}

test.slow();

test("se publica con archivos, se abren, se cambian y se borran", async ({
  page,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana Archivos", {
    status: "active",
  });
  await openAs(page, accounts, ana, "/posts/new");
  await page.getByLabel("Título").fill("Publicación con archivos");
  await page.getByRole("textbox", { name: "Contenido" }).fill("Mira esto");
  await page
    .getByRole("combobox", { name: "Categoría" })
    .selectOption({ label: "Otros" });

  const input = fileInput(page);
  const chosen = page
    .getByRole("list", { name: "Archivos elegidos" })
    .getByRole("listitem");
  await input.setInputFiles(textFile("página.html"));
  await expect(page.getByText(/no es de un tipo permitido/)).toBeVisible();
  await expect(chosen).toHaveCount(0);

  // Una captura más ancha que el máximo, para comprobar que se reduce.
  const capture = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 3200;
    canvas.height = 800;
    const context = canvas.getContext("2d")!;
    for (let x = 0; x < 3200; x += 8) {
      context.fillStyle = `hsl(${x % 360} 80% ${30 + (x % 50)}%)`;
      context.fillRect(x, 0, 8, 800);
    }
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await input.setInputFiles([
    {
      name: "captura.png",
      mimeType: "image/png",
      buffer: Buffer.from(capture, "base64"),
    },
    textFile("año 2026.log"),
    textFile("sobra.txt"),
  ]);
  await expect(chosen).toHaveCount(3);
  await input.setInputFiles(
    ["a.txt", "b.txt", "c.txt"].map((name) => textFile(name)),
  );
  await expect(
    page.getByText("Adjunta 5 archivos como máximo."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Quitar sobra.txt" }).click();
  await expect(chosen).toHaveCount(2);
  // La captura se ve antes de subirla.
  await expect
    .poll(() =>
      chosen
        .locator("img")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBe(3200);
  await expectAccessible(page);

  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Publicación con archivos" }),
    // Primero se suben los archivos.
  ).toBeVisible({ timeout: 20_000 });
  const files = page
    .getByRole("list", { name: "Archivos adjuntos" })
    .getByRole("link");
  await expect(files).toHaveCount(2);
  const image = files.first().locator("img");
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(1600);
  await expectAccessible(page);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    files.filter({ hasText: "año 2026.log" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("año 2026.log");
  expect(await readFile(await download.path(), "utf8")).toBe(
    "Contenido del registro",
  );

  // Al editar se conserva uno y se cambia el otro; el quitado se borra.
  expect(await accounts.filesOf(ana)).toHaveLength(2);
  await openDetails(page);
  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByRole("button", { name: "Quitar año 2026.log" }).click();
  await fileInput(page).setInputFiles(textFile("b.txt"));
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(files.last()).toContainText("b.txt", { timeout: 20_000 });
  await expect(files).toHaveCount(2);
  await expect.poll(async () => (await accounts.filesOf(ana)).length).toBe(2);

  await openDetails(page);
  await page.getByRole("button", { name: "Eliminar" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(page).toHaveURL("/");
  await expect.poll(() => accounts.filesOf(ana)).toEqual([]);
});

test("se responde con archivos y solo los abre quien tiene acceso", async ({
  page,
  browser,
  accounts,
}) => {
  const ana = await accounts.create("Prueba Ana Lee", { status: "active" });
  const beto = await accounts.create("Prueba Beto Sube", { status: "active" });
  const [post] = await accounts.publish(ana, ["Pregunta con respuesta"]);

  await openAs(page, accounts, beto, `/posts/${post}`);
  await field(page, "Escribe una respuesta").fill("Va el registro");
  await fileInput(page).setInputFiles(textFile("salida.txt", "uno\ndos"));
  await page.getByRole("button", { name: "Responder" }).click();
  const answer = page.getByRole("article", {
    name: "Mensaje de Prueba Beto Sube",
  });
  const link = answer.getByRole("link", { name: /salida\.txt/ });
  await expect(link).toBeVisible({ timeout: 20_000 });
  // El formulario queda listo para otra respuesta.
  await expect(
    page.getByRole("list", { name: "Archivos elegidos" }),
  ).toHaveCount(0);
  const url = (await link.getAttribute("href"))!;

  // Editar solo el texto conserva el archivo.
  await chooseAction(answer, "Editar");
  await answer.getByLabel("Editar mensaje").fill("Va el registro completo");
  await answer.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(answer).toContainText("Va el registro completo");
  await expect(link).toBeVisible();

  const reader = await browser.newContext();
  await addSession(reader, accounts, ana);
  const opened = await reader.request.get(url);
  expect(opened.status()).toBe(200);
  expect(await opened.text()).toBe("uno\ndos");

  // Al desactivar la cuenta deja de abrirlo; sin sesión, pide ingresar.
  await accounts.setStatus(ana, "inactive");
  expect((await reader.request.get(url)).status()).toBe(404);
  const stranger = await browser.newContext();
  const response = await stranger.request.get(url, { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toContain("/sign-in");

  await chooseAction(answer, "Eliminar");
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(answer).toContainText("Respuesta eliminada.");
  await expect(link).toHaveCount(0);
  await expect.poll(() => accounts.filesOf(beto)).toEqual([]);
  expect((await page.request.get(url)).status()).toBe(404);
});
