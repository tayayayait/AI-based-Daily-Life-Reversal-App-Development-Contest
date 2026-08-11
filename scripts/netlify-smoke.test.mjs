import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const netlifyHandlerUrl = pathToFileURL(resolve(".netlify/v1/functions/server.mjs")).href;

test("Netlify server handler follows the root redirect and renders HTML", async () => {
  const { default: handler } = await import(netlifyHandlerUrl);
  const redirectResponse = await handler(new Request("http://localhost/"));

  assert.equal(redirectResponse.status, 307);
  assert.equal(redirectResponse.headers.get("location"), "/home");

  const response = await handler(new Request("http://localhost/home"));

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/);
});
