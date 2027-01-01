import { expect, field, openAs, test } from "./support/test";

test.use({ viewport: { width: 390, height: 700 } });

test("las pestañas del muro que no caben se ven al elegirlas o con el teclado", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Pestañas", { status: "active" });
  await openAs(page, accounts, email, "/?kind=contribution");
  const tabs = page.getByRole("navigation", { name: "Mostrar" });
  const tab = (name: string) => tabs.getByRole("link", { name });

  await expect(tab("Aportes")).toHaveAttribute("aria-current", "true");
  await expect(tab("Aportes")).toBeInViewport({ ratio: 1 });

  await tab("Todo").focus();
  await page.keyboard.press("Tab");
  await expect(tab("Pendientes")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(tab("Solucionadas")).toBeFocused();
  await expect(tab("Solucionadas")).toBeInViewport({ ratio: 1 });
});

test("la barra de publicar no tapa el campo donde se escribe", async ({
  page,
  accounts,
}) => {
  const email = await accounts.create("Prueba Barra", { status: "active" });
  await openAs(page, accounts, email, "/posts/new");
  const tags = field(page, "Etiquetas (opcional)");
  await field(page, "Título").focus();
  await tags.focus();

  const bar = page.getByText(/^Sin datos de clientes/);
  await expect
    .poll(async () => {
      const [input, text] = [await tags.boundingBox(), await bar.boundingBox()];
      return text!.y - (input!.y + input!.height);
    })
    .toBeGreaterThan(0);
});
