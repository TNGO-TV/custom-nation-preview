import assert from "node:assert/strict";
import { describe, it } from "node:test";
describe("accessories and extras question", () => {
  it("None clears the other ticks and any tick clears None", async () => {
    const { toggleExtra, EXTRAS_NONE } = await import("./rifle-builder.ts");
    let picked = toggleExtra([], "extra-optics");
    picked = toggleExtra(picked, "extra-case-bag");
    assert.deepEqual(picked, ["extra-optics", "extra-case-bag"]);
    picked = toggleExtra(picked, EXTRAS_NONE);
    assert.deepEqual(picked, [EXTRAS_NONE]);
    assert.deepEqual(toggleExtra(picked, "extra-optics"), ["extra-optics"]);
  });

  it("puts sourcing requests on the quote and leaves None off", async () => {
    const { accessoryLabels, emptyBuild } = await import("./rifle-builder.ts");
    const b = { ...emptyBuild(), accessories: ["extra-suppressor-brake", "extra-optics"], accessoryOther: "Looking for a 6-24 scope" };
    assert.deepEqual(accessoryLabels(b), ["Please source: Suppressors / Muzzle Brakes", "Please source: Optics", "Looking for a 6-24 scope"]);
    assert.deepEqual(accessoryLabels({ ...emptyBuild(), accessories: ["extra-none"] }), []);
  });
});
