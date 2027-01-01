import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";

const JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwcJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPDs0NDT/wAALCAABAAEBAREA/8QAFAABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AmAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAD8APwA//9k=",
  "base64"
);

function geminiEnv() {
  return {
    AI_ENABLED: "true",
    CLINICAL_GATE_ENABLED: "true",
    CLINICAL_AI_ALLOW_SENSITIVE_MEDIA: "true",
    ACTIVE_AI_PROVIDERS: "gemini",
    CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS: "gemini",
    CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS: "gemini",
    AI_CLINICAL_GEMINI_APPROVED: "true",
    AI_CLINICAL_GEMINI_MODEL_VALIDATED: "true",
    GEMINI_API_KEY: "stub-key",
    AI_CLINICAL_GEMINI_MODEL: "stub-vision",
    DRAWING_PHOTOS: {
      get: async () => ({ httpMetadata: { contentType: "image/jpeg" }, body: JPEG })
    }
  };
}

const requestCtx = {
  clinicalRoleVerified: true,
  consentVerified: true,
  piiSanitizedBackend: true,
  hmacValid: true,
  checkpointValid: true,
  isClinicalData: true,
  containsSensitiveMedia: true,
  providerApprovalMap: {
    gemini: { providerValidated: true, clinicalScopeAllowed: true, sensitiveMediaScopeAllowed: true }
  }
};

const record = {
  clientName: "Budi Santoso",
  photos: { htp: "drawing/CLI-AUDIT001/sesi/htp.jpg" },
  answers: {
    story: "Saya menggambar rumah di kiri, pohon di tengah, orang di kanan. Budi Santoso menulis cerita ini.",
    household: "Tinggal bersama ibu dan adik, suasana tenang.",
    treeDescription: "Pohon mangga berumur sepuluh tahun.",
    personDescription: "Orang itu saya, sedang berdiri.",
    firstDrawn: "Rumah lebih dulu.",
    feeling: "Lega setelah menggambar.",
    anythingElse: "Tidak ada."
  }
};

function geminiReply(text) {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
}

test("the integrated vision provider receives the HTP photo, the client answers, and the graphology brief", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), body: JSON.parse(String(options.body || "{}")) });
    return geminiReply("9) Analisa grafologi: margin lebar dan garis dasar menurun.");
  };
  try {
    const result = await runDrawingAiParallel({ env: geminiEnv(), record, requestCtx });
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /generativelanguage\.googleapis\.com/);

    const system = calls[0].body.systemInstruction.parts[0].text;
    assert.match(system, /grafologi/i);
    assert.match(system, /silangkan setiap ciri dengan observasi HTP/);

    const parts = calls[0].body.contents[0].parts;
    const textPart = parts.find(part => typeof part.text === "string");
    const imagePart = parts.find(part => part.inlineData);
    assert.match(textPart.text, /JAWABAN TUJUH PERTANYAAN PDI/);
    assert.match(textPart.text, /Saya menggambar rumah di kiri/);
    assert.equal(imagePart.inlineData.mimeType, "image/jpeg");
    assert.ok(imagePart.inlineData.data.length > 100);

    assert.equal(result.draftProvider, "gemini");
    assert.equal(result.providers.gemini.status, "completed");
    assert.equal(result.reportSections, 14);
    assert.equal(result.humanReviewRequired, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("the client name is stripped before the drawing is sent to the provider", async () => {
  const bodies = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    bodies.push(String(options.body || ""));
    return geminiReply("draf");
  };
  try {
    await runDrawingAiParallel({ env: geminiEnv(), record, requestCtx });
    assert.equal(bodies.length, 1);
    assert.doesNotMatch(bodies[0], /Budi Santoso/);
    assert.match(bodies[0], /\[KLIEN\]/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("the drawing AI does not call any provider when the clinical gate is closed", async () => {
  let called = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    called = true;
    return geminiReply("draf");
  };
  try {
    const result = await runDrawingAiParallel({ env: geminiEnv(), record, requestCtx: { ...requestCtx, consentVerified: false } });
    assert.equal(called, false);
    assert.equal(result.status, "blocked_setup");
    assert.equal(result.humanReviewRequired, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
