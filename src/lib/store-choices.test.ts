import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answerFor, asked, cleanPicks, menusProblem, missing, openChoices, settle, standingFor, waitsFor, type StoreMenu, type StorePicks } from "./store-choices.ts";
import { changeMenu, newMenu, pastedOptions, randCents, removeMenu, renameOption } from "./store-options-edit.ts";
import { STORE_READY_LISTS } from "./store-ready.ts";

describe("store options", () => {
  it("every ready-made list can be worked through from top to bottom, and the server agrees with each answer", () => {
    assert.ok(STORE_READY_LISTS.length >= 28);
    for (const list of STORE_READY_LISTS) {
      assert.equal(menusProblem(list.menus), "", list.name);
      for (let round = 0; round < 60; round++) {
        let picks: StorePicks = settle(list.menus, {});
        for (let step = 0; missing(list.menus, picks).length; step++) {
          assert.ok(step < 40, `${list.name} never ends`);
          const menu = missing(list.menus, picks).find((item) => asked(item, picks));
          assert.ok(menu, `${list.name} gets stuck`);
          const open = openChoices(menu, picks);
          picks = settle(list.menus, { ...picks, [menu.id]: menu.kind === "text" ? "300 PRC" : open[(round * 7 + step * 3) % open.length].name });
        }
        assert.equal(answerFor(list.menus, cleanPicks(picks)).problem, "", list.name);
      }
    }
  });

  const menus: StoreMenu[] = [
    { ...newMenu([]), id: "a", name: "Color", choices: pastedOptions("Black\nBlue; 500", []) },
    { ...newMenu([]), id: "b", name: "Bolt", only: { a: ["Blue"] }, choices: pastedOptions("Left\nRight", []) },
  ];
  it("follows the price, asks a follow-up question only when it applies, and drops answers that no longer hold", () => {
    assert.equal(waitsFor(menus[1], menus, {}), null);
    assert.deepEqual(missing(menus, { a: "Black" }), []);
    assert.equal(standingFor({ priceCents: 100, options: { menus, versions: [], heading: "", extras: [] } }, { a: "Blue", b: "Left" }).priceCents, 50100);
    assert.deepEqual(settle(menus, { a: "Black", b: "Left" }), { a: "Black" });
  });
  it("keeps the rules in step when staff rename, remove or change a choice", () => {
    const options = { menus, versions: [{ picks: { a: "Blue" }, productId: "p" }], heading: "", extras: [] };
    const renamed = renameOption(options, "a", "Blue", "Navy");
    assert.deepEqual(renamed.menus[1].only, { a: ["Navy"] });
    assert.deepEqual(renamed.versions[0].picks, { a: "Navy" });
    const removed = removeMenu(options, "a");
    assert.equal(menusProblem(removed.menus), "");
    assert.deepEqual(removed.versions, []);
    assert.equal(changeMenu(options, "b", { required: false }).menus[1].required, false);
  });
  it("reads rand the way people type it", () => {
    assert.deepEqual(["1 500", "R 1,500.50", "", "abc"].map(randCents), [150000, 150050, 0, null]);
  });
});
