import {
  expect,
  expectAccessible,
  openAdminSection,
  openAs,
  test,
} from "./support/test";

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
  await openAdminSection(page, "Actividad");
  await expect(
    page.getByRole("heading", { level: 1, name: "Actividad" }),
  ).toBeVisible();

  await expect(
    page.getByText(/^\d+ de \d+ preguntas ya tienen respuesta\. La primera/),
  ).toBeVisible();

  // La gráfica se recorre con el teclado y dice lo mismo que se ve.
  const chart = page.getByRole("figure", {
    name: "En qué quedaron las preguntas",
  });
  const weeks = chart.getByRole("button");
  await expect(weeks).toHaveCount(12);
  const thisWeek = chart.getByRole("button", {
    name: /^Esta semana: .*\d+ en conversación/,
  });
  await thisWeek.focus();
  const detail = chart.getByText("Esta semana", { exact: true });
  await expect(detail.filter({ visible: true })).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("ArrowLeft");
  await expect(weeks.nth(10)).toBeFocused();
  await expect(weeks.nth(10)).toHaveAccessibleName(/^Semana del \d+ \w+: /);
  await page.keyboard.press("Escape");
  await expect(chart.getByText(/^Semana del/).filter({ visible: true }))
    .toHaveCount(0);
  await chart.getByText("Ver como tabla").click();
  await expect(chart.getByRole("rowheader")).toHaveCount(12);

  await expect(page.getByRole("region", { name: "Cifras" })).toContainText(
    /Solucionadas\s*\d+%\s*\d+ de \d+ preguntas/,
  );
  for (const name of [
    "Quienes más participan",
    "Categorías con más actividad",
  ]) {
    const rows = page.getByRole("region", { name }).getByRole("listitem");
    await expect(rows.first()).toContainText(/\d+ publicaci/);
    expect(await rows.count()).toBeLessThanOrEqual(5);
  }
  await expect(
    page.getByRole("region", { name: "Almacenamiento" }),
  ).toContainText(/ de 800 MB\s*\d+ archivos?/);
  await expectAccessible(page);
});
