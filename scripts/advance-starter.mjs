// Existing single-class regression paths keep their starter when the table allows multiclassing.
export async function keepStartingClass(page) {
  const chooser = page.getByRole("dialog", { name: "Klasse wählen", exact: true });
  const wizard = page.getByRole("dialog", { name: "Stufenaufstieg", exact: true });
  await chooser.or(wizard).first().waitFor();
  if (await chooser.isVisible()) await chooser.locator(".lu-row").first().click();
  await wizard.waitFor();
}
