package id.my.asesmenklinis;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import javax.net.ssl.HttpsURLConnection;

/** Strict HTTPS JSON client for the client-scoped Worker APIs. */
final class NativeClientApi {
    private static final String ORIGIN = "https://kedaicerita.my.id";

    private NativeClientApi() {}

    static JSONObject request(String path, String method, String clientToken, String deviceId, JSONObject body) throws Exception {
        if (path == null || !path.startsWith("/api/") || path.startsWith("//")) {
            throw new IOException("Alamat layanan tidak valid.");
        }
        HttpsURLConnection connection = (HttpsURLConnection) new URL(ORIGIN + path).openConnection();
        connection.setRequestMethod(method);
        connection.setConnectTimeout(12000);
        connection.setReadTimeout(18000);
        connection.setInstanceFollowRedirects(false);
        connection.setUseCaches(false);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("Cache-Control", "no-store");
        connection.setRequestProperty("X-Client-Share-Token", clientToken);
        connection.setRequestProperty("X-Client-Device-ID", deviceId);
        if (body != null) {
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            byte[] payload = body.toString().getBytes(StandardCharsets.UTF_8);
            connection.setFixedLengthStreamingMode(payload.length);
            try (OutputStream output = connection.getOutputStream()) {
                output.write(payload);
            }
        }
        int status = connection.getResponseCode();
        InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
        String responseText = stream == null ? "" : readFully(stream);
        connection.disconnect();
        JSONObject response;
        try {
            response = responseText.isEmpty() ? new JSONObject() : new JSONObject(responseText);
        } catch (Exception error) {
            throw new IOException("Respons server tidak dapat dibaca (HTTP " + status + ").");
        }
        if (status < 200 || status >= 300 || !response.optBoolean("ok", false)) {
            String message = response.optString("message", "Permintaan belum berhasil (HTTP " + status + ").");
            throw new IOException(message);
        }
        return response;
    }

    private static String readFully(InputStream stream) throws IOException {
        try (InputStream input = stream; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            return output.toString(StandardCharsets.UTF_8.name());
        }
    }
}
