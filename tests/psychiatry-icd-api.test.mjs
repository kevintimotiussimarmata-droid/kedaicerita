import test from "node:test";
import assert from "node:assert/strict";
import { createWhoIcdApi } from "../psychiatry-icd-api.js";

const credentials = { WHO_ICD_CLIENT_ID: "test-client-id", WHO_ICD_CLIENT_SECRET: "test-client-secret" };

test("WHO ICD search fails closed when OAuth credentials are missing", async () => {
  let called = false;
  const api = createWhoIcdApi({ fetchImpl: async () => { called = true; throw new Error("must not fetch"); } });
  const url = new URL("https://example.test/api/psychiatry/icd/search?q=depression");
  const response = await api.search(new Request(url), url, {});
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "WHO_ICD_CREDENTIALS_MISSING");
  assert.equal(called, false);
});

test("WHO ICD search rejects likely personal identifiers before external requests", async () => {
  let calls = 0;
  const api = createWhoIcdApi({ fetchImpl: async () => { calls += 1; throw new Error("must not fetch"); } });
  for (const query of ["person@example.com", "081234567890", "3201010101900001", "12/03/1990"]) {
    const url = new URL("https://example.test/api/psychiatry/icd/search?q=" + encodeURIComponent(query));
    const response = await api.search(new Request(url), url, credentials);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "POTENTIAL_IDENTIFIER");
  }
  assert.equal(calls, 0);
});

test("WHO ICD search validates query length before calling external services", async () => {
  let calls = 0;
  const api = createWhoIcdApi({ fetchImpl: async () => { calls += 1; throw new Error("must not fetch"); } });
  for (const query of ["x", "a".repeat(121)]) {
    const url = new URL("https://example.test/api/psychiatry/icd/search?q=" + encodeURIComponent(query));
    const response = await api.search(new Request(url), url, credentials);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "INVALID_QUERY");
  }
  assert.equal(calls, 0);
});

test("WHO ICD search uses OAuth2 client credentials and the pinned ICD-11 MMS release", async () => {
  const calls = [];
  const api = createWhoIcdApi({
    now: () => 100000,
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url) === "https://icdaccessmanagement.who.int/connect/token") {
        return new Response(JSON.stringify({ access_token: "synthetic-access-token", expires_in: 3600 }), { status: 200 });
      }
      return new Response(JSON.stringify({ destinationEntities: [
        { title: { "@value": "Depressive episode" }, theCode: "6A70", id: "https://id.who.int/icd/entity/123", score: 0.98 },
        { title: "Other result", code: "6A7Y", uri: "https://id.who.int/icd/entity/456", score: 0.7 }
      ] }), { status: 200 });
    }
  });
  const url = new URL("https://example.test/api/psychiatry/icd/search?q=depressive%20episode");
  const response = await api.search(new Request(url), url, credentials);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.apiVersion, "v2");
  assert.equal(body.classification, "ICD-11");
  assert.equal(body.release, "2026-01");
  assert.equal(body.linearization, "mms");
  assert.equal(body.language, "en");
  assert.equal(body.results[0].title, "Depressive episode");
  assert.equal(body.results[0].code, "6A70");
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.method, "POST");
  assert.match(calls[0].options.headers.Authorization, /^Basic /);
  assert.match(calls[0].options.body, /grant_type=client_credentials/);
  assert.match(calls[0].options.body, /scope=icdapi_access/);
  assert.match(calls[1].url, /\/icd\/release\/11\/2026-01\/mms\/search\?/);
  assert.match(calls[1].url, /q=depressive\+episode|q=depressive%20episode/);
  assert.equal(calls[1].options.headers["API-Version"], "v2");
  assert.equal(calls[1].options.headers["Accept-Language"], "en");
  assert.equal(calls[1].options.headers.Authorization, "Bearer synthetic-access-token");
});

test("WHO ICD access token is reused until it approaches expiry", async () => {
  let tokenCalls = 0;
  const api = createWhoIcdApi({
    now: () => 100000,
    fetchImpl: async (url) => {
      if (String(url).includes("/connect/token")) {
        tokenCalls += 1;
        return new Response(JSON.stringify({ access_token: "cached-token", expires_in: 3600 }), { status: 200 });
      }
      return new Response(JSON.stringify({ destinationEntities: [] }), { status: 200 });
    }
  });
  const url = new URL("https://example.test/api/psychiatry/icd/search?q=anxiety");
  await api.search(new Request(url), url, credentials);
  await api.search(new Request(url), url, credentials);
  assert.equal(tokenCalls, 1);
});

test("WHO ICD API errors never disclose credentials or access tokens", async () => {
  const api = createWhoIcdApi({
    fetchImpl: async (url) => String(url).includes("/connect/token")
      ? new Response(JSON.stringify({ access_token: "secret-token", expires_in: 3600 }), { status: 200 })
      : new Response("upstream secret failure", { status: 503 })
  });
  const url = new URL("https://example.test/api/psychiatry/icd/search?q=psychosis");
  const response = await api.search(new Request(url), url, credentials);
  const bodyText = await response.text();
  assert.equal(response.status, 502);
  assert.doesNotMatch(bodyText, /test-client-secret|secret-token|upstream secret failure/);
});
