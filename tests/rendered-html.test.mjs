import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { register } from "node:module";
import { defaultContent } from "../lib/site-content.ts";

// Exercise the built Worker on Node with the same fixture in D1 and on the
// public GET. The headline is deliberately different from the build defaults.
const fixture = { ...defaultContent, heroTitle: "Live headline", heroNote: "Published fees", hours: "Thursday afternoon" };
const loader = `
  export async function resolve(id, context, next) {
    if (id === "cloudflare:workers") return { url: "data:text/javascript,export const env=globalThis.testBindings", shortCircuit: true };
    return next(id, context);
  }`;
register("data:text/javascript," + encodeURIComponent(loader));
globalThis.testBindings = {
  DB: { prepare: () => ({ bind: () => ({ first: async () => ({ value: JSON.stringify(fixture), revision: 7 }) }) }) },
};
const nativeFetch = globalThis.fetch;
globalThis.fetch = (url, ...args) => String(url).endsWith("/api/content")
  ? Promise.resolve(Response.json(fixture, { headers: { "X-Content-Revision": "7" } }))
  : nativeFetch(url, ...args);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Dynamic Gains homepage", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Dynamic Gains Physical Therapy \| Denville, NJ<\/title>/i);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.match(html, /Live headline/);
  assert.match(html, /Thursday afternoon/);
  assert.match(html, /Feel like yourself\./);
  assert.match(html, /Orthopedic physical therapy/);
  assert.match(html, /TMJ therapy/);
  assert.match(html, /Vestibular rehabilitation/);
  assert.match(html, /Schroth &amp; scoliosis care/);
  assert.match(html, /Dry needling/);
  assert.match(html, /href="#dry-needling-details"/);
  assert.match(html, /What is dry needling/);
  assert.match(html, /No medication is injected/);
  assert.match(html, /Published fees/);
  assert.doesNotMatch(html, /In-network with Blue Cross Blue Shield|Hours: \[coming soon\]/);
  assert.doesNotMatch(html, /Medicare and OON insurance will be accepted/i);
});

test("does not publish the unfinished footer placeholder", async () => {
  const response = await render();
  const html = await response.text();
  assert.doesNotMatch(html, /Logo, email, hours &(?:amp;)? patient links coming soon\./i);

  const [contentSource, adminSource] = await Promise.all([
    readFile(new URL("../lib/site-content.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(contentSource, /Logo, email, hours/);
  assert.doesNotMatch(adminSource, /footerNote|Footer note/);
});
