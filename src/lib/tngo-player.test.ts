import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { activeItemAtTime, formatTimecode, resolveShoppableAction, resolveVideoEmbed } from "./tngo-player.ts";

describe("TNGO TV Shoppable Video Player helpers", () => {
  it("normalizes YouTube URLs to youtube-nocookie, supports MP4/HLS/TNGO/Stream HTTPS, and rejects unsafe schemes", () => {
    assert.deepEqual(resolveVideoEmbed("youtube", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"), {
      mode: "iframe",
      src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
    });
    assert.deepEqual(resolveVideoEmbed("youtube", "https://youtu.be/dQw4w9WgXcQ"), {
      mode: "iframe",
      src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
    });
    assert.deepEqual(resolveVideoEmbed("mp4", "https://cdn.tngo.tv/films/karoo.mp4"), {
      mode: "video",
      src: "https://cdn.tngo.tv/films/karoo.mp4",
    });
    assert.deepEqual(resolveVideoEmbed("tngo", "https://tngo.tv/embed/custom-nation-mdt"), {
      mode: "iframe",
      src: "https://tngo.tv/embed/custom-nation-mdt",
    });
    assert.equal(resolveVideoEmbed("tngo", "javascript:alert(1)"), null);
    assert.equal(resolveVideoEmbed("mp4", "http://insecure.example.com/a.mp4"), null);
  });

  it("never emits /store links when storeVisible is false, falling back cleanly to Get Quote or brandHref", () => {
    const item = {
      id: "1",
      title: "MDT ACC Elite Chassis",
      brand: "MDT",
      storeProductSlug: "mdt-acc-elite",
      storeShelf: "chassis-stocks",
      brandHref: "/brands/mdt",
      priceCents: 3850000,
    };
    const pub = resolveShoppableAction(item, { storeVisible: false });
    assert.equal(pub.kind, "quote");
    assert.equal(pub.href.includes("/store"), false);
    assert.equal(pub.brandHref, "/brands/mdt");

    const staffView = resolveShoppableAction(item, { storeVisible: true });
    assert.equal(staffView.kind, "store");
    assert.equal(staffView.href, "/store/chassis-stocks/mdt-acc-elite");

    const unpricedStaff = resolveShoppableAction({ ...item, priceCents: null }, { storeVisible: true });
    assert.equal(unpricedStaff.kind, "quote");
  });

  it("picks the active timestamped shoppable product for native video playback and formats mm:ss", () => {
    const items = [
      { id: "a", title: "Chassis", brand: "MDT", timecodeSeconds: 10 },
      { id: "b", title: "Barrel", brand: "IBI", timecodeSeconds: 45 },
      { id: "c", title: "Action", brand: "ARC", timecodeSeconds: 90 },
    ];
    assert.equal(activeItemAtTime(items, 5), null);
    assert.equal(activeItemAtTime(items, 12)?.id, "a");
    assert.equal(activeItemAtTime(items, 60)?.id, "b");
    assert.equal(activeItemAtTime(items, 120)?.id, "c");
    assert.equal(formatTimecode(65), "1:05");
  });
});
