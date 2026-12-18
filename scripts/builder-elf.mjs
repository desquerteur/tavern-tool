// Required 2024 species choices for German builder fixtures. Avoid class and background skills.
export async function chooseElf(page, skill = "Survival") {
  await page.getByLabel("Elfische Abstammung", { exact: true }).selectOption("Drow");
  await page.getByLabel("Scharfe Sinne", { exact: true }).selectOption(skill);
  await page.getByLabel("Zauberattribut", { exact: true }).selectOption("wis");
}
