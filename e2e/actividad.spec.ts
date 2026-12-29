import { expect, expectAccessible, openAs, test } from "./support/test";

// Las cifras se comprueban en supabase/tests: aquí hay otras pruebas creando
// contenido a la vez.
test("un administrador consulta la actividad y el almacenamiento", async ({
  page,
  accounts,
}) => {
  const admin = await accounts.create("Prueba Admin", {
    status: "active",
    role: "admin",
  });
  const ana = await accounts.create("Prueba Ana", { status: "active" });
  const [post] = await accounts.publish(ana, ["Una pregunta para el panel"]);
  await accounts.reply(admin, post, "Una respuesta");

  await openAs(page, accounts, admin, "/admin/accounts");
  await page.getByRole("link", { name: "Actividad" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Actividad" }),
  ).toBeVisible();

  const questions = page.getByRole("region", { name: "Preguntas" });
  await expect(questions).toContainText(/Respondidas\s*\d+%\s*\d+ de \d+/);
  await expect(questions).toContainText(/Primera respuesta/);
  await expect(questions).not.toContainText("Sin datos");
  await expect(
    page.getByRole("region", { name: "Contenido" }),
  ).toContainText(/Integrantes que participan\s*\d+%/);
  for (const name of [
    "Quienes más participan",
    "Categorías con más actividad",
  ]) {
    const rows = page
      .getByRole("region", { name })
      .getByRole("rowheader");
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeLessThanOrEqual(5);
  }
  await expect(
    page.getByRole("region", { name: "Almacenamiento" }),
  ).toContainText(/ de 800 MB en \d+ archivos?/);
  await expectAccessible(page);
});
