import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const markup = readFileSync(new URL("index.html", root), "utf8");

test("entry page only links to existing local assets and section targets", () => {
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, "Duplicate HTML ID");
  for (const [, target] of markup.matchAll(/\s(?:href|src|srcset|poster)="([^"]+)"/g)) {
    if (target === "#" || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) continue;
    if (target.startsWith("#")) {
      assert.ok(ids.includes(target.slice(1)), "Missing fragment: " + target);
      continue;
    }
    // srcset may contain several candidate filenames and width descriptors.
    for (const entry of target.split(",")) {
      const path = entry.trim().split(/\s/)[0].split(/[?#]/)[0];
      const file = new URL(path, root);
      assert.ok(file.href.startsWith(root.href) && existsSync(file), "Missing local asset: " + path);
    }
  }
});

test("films are user-controlled and do not preload on mobile", () => {
  const videos = [...markup.matchAll(/<video\b[^>]*>/gi)].map((m) => m[0]);
  assert.ok(videos.length > 0, "No films found");
  for (const video of videos) {
    assert.match(video, /\scontrols(?:\s|>|=)/i);
    assert.match(video, /\splaysinline(?:\s|>|=)/i);
    assert.match(video, /\spreload="none"/i);
    assert.doesNotMatch(video, /\sautoplay(?:\s|>|=)/i);
  }
});
