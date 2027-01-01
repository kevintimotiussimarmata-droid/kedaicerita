package id.my.asesmenklinis;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.SafeBrowsingResponse;
import android.webkit.SslErrorHandler;
import android.net.http.SslError;
import android.webkit.WebChromeClient;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.JavascriptInterface;
import android.view.WindowManager;
import android.webkit.WebViewClient;
import android.widget.Toast;

import android.webkit.ValueCallback;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    private static final String APP_URL = "https://kedaicerita.my.id/";
    private static final String APP_HOST = "kedaicerita.my.id";
    private static final String WWW_HOST = "www.kedaicerita.my.id";
    // Alamat lama tetap dipercaya agar tautan yang sudah dikirim ke klien tidak mati.
    private static final String LEGACY_HOST = "kedaicerita.kevintimotiussimarmata.workers.dev";
    private static final int FILE_CHOOSER_REQUEST = 4107;
    private static final int MEDIA_PERMISSION_REQUEST = 4108;

    private WebView webView;
    private ValueCallback<Uri[]> uploadCallback;
    private PermissionRequest pendingMediaPermissionRequest;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // A client invitation opens the native client workspace. A previously
        // enrolled client returning via the app icon resumes the encrypted session.
        if (launchNativeClientIfNeeded(getIntent())) return;
        // Default is unprotected; the trusted web UI enables protection only for client-link views.
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        webView = new WebView(this);
        webView.addJavascriptInterface(new ClientPrivacyBridge(), "AndroidPrivacy");
        setContentView(webView);
        configureWebView();

        if (savedInstanceState == null) {
            webView.loadUrl(resolveLaunchUrl(getIntent()));
        } else {
            webView.restoreState(savedInstanceState);
            if (webView.getUrl() == null) webView.loadUrl(resolveLaunchUrl(getIntent()));
        }
    }

    /**
     * Accept only a valid, HTTPS client journal invitation for this app's own origin.
     * The access token remains in the URL fragment and is never copied into logs or analytics.
     */
    private String resolveLaunchUrl(Intent intent) {
        if (intent == null || intent.getData() == null) return APP_URL;
        Uri uri = intent.getData();
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
        String path = uri.getPath() == null ? "" : uri.getPath();
        String clientId = uri.getQueryParameter("client");
        String fragment = uri.getFragment() == null ? "" : uri.getFragment();
        String accessToken = "";
        for (String pair : fragment.split("&")) {
            int separator = pair.indexOf('=');
            if (separator > 0 && "access".equals(pair.substring(0, separator))) {
                accessToken = Uri.decode(pair.substring(separator + 1));
                break;
            }
        }
        boolean trustedHost = isTrustedHost(host);
        boolean validClient = clientId != null && clientId.matches("[A-Za-z0-9_-]{1,100}");
        boolean validToken = accessToken.matches("[A-Za-z0-9_-]{16,512}");
        if ("https".equalsIgnoreCase(uri.getScheme()) && trustedHost &&
                path.startsWith("/jurnal/") && validClient && validToken) {
            return uri.toString();
        }
        Toast.makeText(this, "Tautan undangan tidak valid atau sudah tidak lengkap.", Toast.LENGTH_LONG).show();
        return APP_URL;
    }

    private boolean launchNativeClientIfNeeded(Intent intent) {
        if (intent != null && intent.getBooleanExtra("nativeClientWeb", false)) return false;
        if (intent != null && intent.getData() != null) {
            Uri uri = intent.getData();
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            String path = uri.getPath() == null ? "" : uri.getPath();
            String clientId = uri.getQueryParameter("client");
            String fragment = uri.getFragment() == null ? "" : uri.getFragment();
            String token = "";
            for (String pair : fragment.split("&")) {
                int separator = pair.indexOf('=');
                if (separator > 0 && "access".equals(pair.substring(0, separator))) {
                    token = Uri.decode(pair.substring(separator + 1));
                    break;
                }
            }
            boolean trusted = "https".equalsIgnoreCase(uri.getScheme()) &&
                (isTrustedHost(host)) &&
                path.startsWith("/jurnal/");
            boolean validClient = clientId != null && clientId.matches("[A-Za-z0-9_-]{1,100}");
            boolean validToken = token.matches("[A-Za-z0-9_-]{40,80}");
            if (trusted && validClient && validToken) {
                Intent nativeIntent = new Intent(this, NativeClientWorkspaceActivity.class);
                nativeIntent.putExtra("clientId", clientId);
                nativeIntent.putExtra("shareToken", token);
                startActivity(nativeIntent);
                finish();
                return true;
            }
        } else {
            org.json.JSONObject saved = NativeClientSessionStore.load(this);
            if (saved != null &&
                saved.optString("clientId", "").matches("[A-Za-z0-9_-]{1,100}") &&
                saved.optString("shareToken", "").matches("[A-Za-z0-9_-]{40,80}") &&
                saved.optString("deviceId", "").matches("[A-Fa-f0-9]{64}")) {
                startActivity(new Intent(this, NativeClientWorkspaceActivity.class));
                finish();
                return true;
            }
        }
        return false;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (launchNativeClientIfNeeded(intent)) return;
        String target = resolveLaunchUrl(intent);
        if (webView != null) webView.loadUrl(target);
    }

    /** JS bridge: applies FLAG_SECURE only while a client questionnaire view is active. */
    private final class ClientPrivacyBridge {
        @JavascriptInterface
        public void setClientScreenProtection(final boolean enabled) {
            runOnUiThread(() -> {
                if (webView == null || webView.getUrl() == null) return;
                Uri current = Uri.parse(webView.getUrl());
                String host = current.getHost() == null ? "" : current.getHost().toLowerCase();
                if (!isTrustedHost(host)) return;
                if (enabled) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            });
        }
    }

    // Camera and microphone prompts are granted only after Android runtime consent and only for meet.jit.si.
    private boolean isAllowedMediaOrigin(Uri origin) {
        if (origin == null) return false;
        return "https".equalsIgnoreCase(origin.getScheme()) &&
            "meet.jit.si".equalsIgnoreCase(origin.getHost()) &&
            (origin.getPort() == -1 || origin.getPort() == 443);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != MEDIA_PERMISSION_REQUEST) return;
        PermissionRequest pending = pendingMediaPermissionRequest;
        pendingMediaPermissionRequest = null;
        if (pending == null) return;
        if (!isAllowedMediaOrigin(pending.getOrigin())) {
            pending.deny();
            return;
        }
        boolean cameraNeeded = false;
        boolean microphoneNeeded = false;
        ArrayList<String> approved = new ArrayList<>();
        for (String resource : pending.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) {
                cameraNeeded = true;
                approved.add(resource);
            } else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                microphoneNeeded = true;
                approved.add(resource);
            } else {
                pending.deny();
                return;
            }
        }
        boolean cameraGranted = !cameraNeeded || checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
        boolean microphoneGranted = !microphoneNeeded || checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        if (!approved.isEmpty() && cameraGranted && microphoneGranted) pending.grant(approved.toArray(new String[0]));
        else pending.deny();
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(false);
        settings.setAllowFileAccess(false);
        // Required by Android's system photo picker for the existing profile-photo upload flow.
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setSafeBrowsingEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
                String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();

                if ("https".equals(scheme) && (isTrustedHost(host))) {
                    return false;
                }

                // Never allow cleartext HTTP or arbitrary schemes inside the trusted WebView.
                if (!"https".equals(scheme)) return true;

                // Open external HTTPS destinations outside the app's trusted origin.
                try {
                    Intent external = new Intent(Intent.ACTION_VIEW, uri);
                    startActivity(external);
                } catch (Exception ignored) {
                    Toast.makeText(MainActivity.this, "Tautan eksternal tidak dapat dibuka.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                // Never bypass certificate errors for clinical data.
                handler.cancel();
                Toast.makeText(MainActivity.this, "Koneksi aman gagal diverifikasi. Akses dibatalkan.", Toast.LENGTH_LONG).show();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    Toast.makeText(MainActivity.this, "Halaman tidak dapat dimuat. Periksa koneksi internet lalu coba lagi.", Toast.LENGTH_LONG).show();
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                webView.post(() -> {
                    if (request == null || !isAllowedMediaOrigin(request.getOrigin())) {
                        if (request != null) request.deny();
                        return;
                    }
                    String[] requested = request.getResources();
                    ArrayList<String> approved = new ArrayList<>();
                    for (String resource : requested) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource) ||
                            PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                            approved.add(resource);
                        } else {
                            request.deny();
                            return;
                        }
                    }
                    if (approved.isEmpty()) {
                        request.deny();
                        return;
                    }
                    boolean needsCamera = approved.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
                    boolean needsMicrophone = approved.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE);
                    boolean cameraGranted = !needsCamera || checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
                    boolean microphoneGranted = !needsMicrophone || checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
                    if (cameraGranted && microphoneGranted) {
                        request.grant(approved.toArray(new String[0]));
                        return;
                    }
                    if (pendingMediaPermissionRequest != null) pendingMediaPermissionRequest.deny();
                    pendingMediaPermissionRequest = request;
                    ArrayList<String> permissions = new ArrayList<>();
                    if (needsCamera && !cameraGranted) permissions.add(android.Manifest.permission.CAMERA);
                    if (needsMicrophone && !microphoneGranted) permissions.add(android.Manifest.permission.RECORD_AUDIO);
                    requestPermissions(permissions.toArray(new String[0]), MEDIA_PERMISSION_REQUEST);
                });
            }
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (uploadCallback != null) uploadCallback.onReceiveValue(null);
                uploadCallback = callback;

                Intent picker = new Intent(Intent.ACTION_GET_CONTENT);
                picker.addCategory(Intent.CATEGORY_OPENABLE);
                picker.setType("image/*");
                try {
                    startActivityForResult(Intent.createChooser(picker, "Pilih foto profil"), FILE_CHOOSER_REQUEST);
                } catch (Exception exception) {
                    uploadCallback = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "Pemilih foto tidak tersedia.", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }
        });

        // Deliberately do not hand clinical downloads to public Downloads or external apps.
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) ->
            Toast.makeText(this, "Unduhan dinonaktifkan untuk menjaga kerahasiaan data klinis.", Toast.LENGTH_LONG).show()
        );
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && uploadCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    List<Uri> selected = new ArrayList<>();
                    for (int i = 0; i < count; i++) {
                        Uri item = data.getClipData().getItemAt(i).getUri();
                        if (item != null && "content".equals(item.getScheme())) selected.add(item);
                    }
                    if (!selected.isEmpty()) results = selected.toArray(new Uri[0]);
                } else if (data.getData() != null && "content".equals(data.getData().getScheme())) {
                    results = new Uri[]{data.getData()};
                }
            }
            uploadCallback.onReceiveValue(results);
            uploadCallback = null;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (uploadCallback != null) {
            uploadCallback.onReceiveValue(null);
            uploadCallback = null;
        }
        if (pendingMediaPermissionRequest != null) {
            pendingMediaPermissionRequest.deny();
            pendingMediaPermissionRequest = null;
        }
        if (webView != null) {
            webView.stopLoading();
            webView.loadUrl("about:blank");
            webView.clearHistory();
            webView.removeAllViews();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private static boolean isTrustedHost(String host) {
        return APP_HOST.equals(host) || WWW_HOST.equals(host) || LEGACY_HOST.equals(host);
    }
}
