// Shared e2e helper for the builder's equipment step (src/components/StartingEquipmentChoice.tsx and
// WeaponMasteryChoice.tsx): waits for the item catalog, fills every open "nach Wahl" pick with its first
// option (or a preferred catalog id such as "longsword" where offered) and, for 2024 Weapon Mastery classes,
// picks the first free weapon kinds until the count is reached.
export async function completeEquipment(p, prefer = ["longsword"]) {
  await p.locator('[data-testid="equipment-result"], .bld-options h3:has-text("Aktuelles Inventar bleibt")').first().waitFor();
  for (const select of await p.locator(".se-pick select").all()) {
    if (await select.inputValue()) continue;
    const values = await select.locator("option").evaluateAll(options => options.map(o => o.value));
    const wanted = prefer.find(id => values.includes(id));
    await select.selectOption(wanted ?? { index: 1 });
  }
  const mastery = p.locator('[data-testid="weapon-mastery"]');
  if (!(await mastery.count())) return;
  const [, have, need] = /(\d+)\/(\d+)/.exec(await mastery.locator(".bld-count").first().innerText());
  for (let i = Number(have); i < Number(need); i++) await mastery.locator("button.bld-chip:not(.on):enabled").first().click();
}
