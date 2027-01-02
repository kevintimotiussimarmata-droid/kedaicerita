const WHO_TOKEN_ENDPOINT = "https://icdaccessmanagement.who.int/connect/token";
const WHO_API_BASE = "https://id.who.int";
const ICD_RELEASE = "2026-01";
const ICD_LINEARIZATION = "mms";
const ICD_API_VERSION = "v2";
const ICD_LANGUAGE = "en";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function localizedText(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  if (typeof value["@value"] === "string") return value["@value"];
  if (typeof value.label === "string") return value.label;
  if (value.label && typeof value.label["@value"] === "string") return value.label["@value"];
  return "";
}

function normalizeEntity(item) {
  if (!item || typeof item !== "object") return null;
  const title = localizedText(item.title || item.label || item.theTitle);
  const code = String(item.theCode || item.code || "").slice(0, 80);
  const uri = String(item.id || item.uri || item.foundationUri || "").slice(0, 500);
  if (!title && !code) return null;
  const score = Number(item.score);
  return { title: title.slice(0, 500), code, uri, score: Number.isFinite(score) ? score : null };
}

export function createWhoIcdApi({ fetchImpl = fetch, now = () => Date.now() } = {}) {
  let tokenCache = null;
  let tokenPromise = null;

  async function getAccessToken(env, forceRefresh = false) {
    const clientId = String(env.WHO_ICD_CLIENT_ID || "").trim();
    const clientSecret = String(env.WHO_ICD_CLIENT_SECRET || "").trim();
    if (!clientId || !clientSecret) {
      const error = new Error("WHO ICD API credentials are not configured.");
      error.code = "WHO_ICD_CREDENTIALS_MISSING";
      throw error;
    }
    if (!forceRefresh && tokenCache && tokenCache.clientId === clientId && tokenCache.expiresAt > now() + 30000) {
      return tokenCache.value;
    }
    if (tokenPromise) return tokenPromise;

    tokenPromise = (async () => {
      const form = new URLSearchParams({ grant_type: "client_credentials", scope: "icdapi_access" });
      const basic = btoa(clientId + ":" + clientSecret);
      const response = await fetchImpl(WHO_TOKEN_ENDPOINT, {
        method: "POST",
        headers: {
          "Authorization": "Basic " + basic,
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/json"
        },
        body: form.toString(),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        const error = new Error("WHO ICD API authentication failed.");
        error.code = "WHO_ICD_AUTH_FAILED";
        throw error;
      }
      const data = await response.json();
      if (!data || typeof data.access_token !== "string" || !data.access_token) {
        const error = new Error("WHO ICD API returned an invalid access token.");
        error.code = "WHO_ICD_AUTH_INVALID";
        throw error;
      }
      const expiresIn = Math.max(60, Math.min(Number(data.expires_in) || 3600, 3600));
      tokenCache = { clientId, value: data.access_token, expiresAt: now() + expiresIn * 1000 - 30000 };
      return tokenCache.value;
    })();
    try {
      return await tokenPromise;
    } finally {
      tokenPromise = null;
    }
  }

  async function search(request, url, env) {
    if (request.method !== "GET") return jsonResponse({ ok: false, code: "METHOD_NOT_ALLOWED" }, 405);
    const query = String(url.searchParams.get("q") || "").trim();
    const looksLikeIdentifier = /(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})|(?:\b\d{6,}\b)|(?:\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b)/i.test(query);
    if (looksLikeIdentifier) {
      return jsonResponse({ ok: false, code: "POTENTIAL_IDENTIFIER", message: "Masukkan istilah klasifikasi umum saja; email, nomor identitas, nomor telepon, atau tanggal pribadi tidak boleh dikirim." }, 400);
    }
    if (query.length < 2 || query.length > 120) {
      return jsonResponse({ ok: false, code: "INVALID_QUERY", message: "Masukkan istilah umum sepanjang 2–120 karakter." }, 400);
    }
    try {
      let token = await getAccessToken(env);
      const endpoint = new URL("/icd/release/11/" + ICD_RELEASE + "/" + ICD_LINEARIZATION + "/search", WHO_API_BASE);
      endpoint.searchParams.set("q", query);
      endpoint.searchParams.set("highlightingEnabled", "false");
      const requestOptions = () => ({
        method: "GET",
        headers: {
          "Authorization": "Bearer " + token,
          "Accept": "application/json",
          "Accept-Language": ICD_LANGUAGE,
          "API-Version": ICD_API_VERSION
        },
        signal: AbortSignal.timeout(12000)
      });
      let response = await fetchImpl(endpoint.toString(), requestOptions());
      if (response.status === 401) {
        tokenCache = null;
        token = await getAccessToken(env, true);
        response = await fetchImpl(endpoint.toString(), requestOptions());
      }
      if (!response.ok) {
        const error = new Error("WHO ICD API search request failed.");
        error.code = "WHO_ICD_SEARCH_FAILED";
        throw error;
      }
      const data = await response.json();
      const source = Array.isArray(data?.destinationEntities) ? data.destinationEntities : [];
      const results = source.map(normalizeEntity).filter(Boolean).slice(0, 20);
      return jsonResponse({
        ok: true,
        source: "World Health Organization — ICD API",
        apiVersion: ICD_API_VERSION,
        classification: "ICD-11",
        release: ICD_RELEASE,
        linearization: ICD_LINEARIZATION,
        language: ICD_LANGUAGE,
        query,
        resultCount: results.length,
        results,
        disclaimer: "Hasil penelusuran klasifikasi untuk referensi profesional; bukan diagnosis atau keputusan klinis."
      });
    } catch (error) {
      const code = String(error?.code || "WHO_ICD_UNAVAILABLE");
      const missing = code === "WHO_ICD_CREDENTIALS_MISSING";
      return jsonResponse({
        ok: false,
        code,
        message: missing
          ? "WHO ICD API belum dikonfigurasi. Client ID dan Client Secret harus disimpan sebagai Worker Secrets."
          : "Layanan WHO ICD API belum dapat dijangkau. Tidak ada diagnosis atau kode yang ditetapkan."
      }, missing ? 503 : 502);
    }
  }
  return { search };
}
