package com.arcana.wanzhou;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.DisplayCutout;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JsPromptResult;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.ArrayDeque;
import java.util.Collections;
import org.json.JSONObject;

public final class GameActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/arcana/index.html";
    private static final int DEVICES = 101, IMPORT = 102, EXPORT = 103;
    private WebView game;
    private PermissionRequest permission;
    private final ArrayDeque<PermissionRequest> deviceQueue = new ArrayDeque<>();
    private ValueCallback<Uri[]> fileCallback;
    private String backup;
    private long lastBack = -5000;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams params = getWindow().getAttributes();
            params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(params);
        }
        immersive();
        loadGame();
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) {
            immersive();
            if (game != null) game.post(this::updateCutout);
        }
    }

    private void updateCutout() {
        if (Build.VERSION.SDK_INT < 28 || game == null) return;
        WindowInsets insets = game.getRootWindowInsets();
        DisplayCutout c = insets == null ? null : insets.getDisplayCutout();
        int margin = c == null ? 0 : Math.max(c.getSafeInsetLeft(), c.getSafeInsetRight());
        game.evaluateJavascript("document.documentElement.style.setProperty('--cutout', Math.ceil("
            + margin + "/window.devicePixelRatio)+'px')", null);
    }

    private void loadGame() {
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(14,32,53));
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        game.setWebViewClient(new GameFiles());
        game.setWebChromeClient(new GameChrome());
        setContentView(game);
        game.loadUrl(START);
    }

    private static boolean isGame(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());
    }

    private static String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js") || path.endsWith(".mjs")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".wasm")) return "application/wasm";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".jpg")) return "image/jpeg";
        if (path.endsWith(".glb")) return "model/gltf-binary";
        if (path.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }

    // Local HTTPS origin for WebGL assets, workers and getUserMedia. No network permission.
    private final class GameFiles extends WebViewClient {
        @Override public void onPageFinished(WebView view, String url) {
            if (game == view) updateCutout();
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !isGame(req.getUrl()) || !"/arcana/index.html".equals(req.getUrl().getPath());
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri uri = req.getUrl();
            String path = uri.getPath();
            if (isGame(uri) && "GET".equals(req.getMethod()) && path != null &&
                path.matches("/[a-zA-Z0-9_./-]+") && !path.contains("..")) {
                try {
                    InputStream stream = getAssets().open("www" + path, AssetManager.ACCESS_STREAMING);
                    String type = mime(path);
                    return new WebResourceResponse(type, type.startsWith("text/") ? "UTF-8" : null,
                        200, "OK", Collections.singletonMap("Cache-Control","no-store"), stream);
                } catch (IOException ex) {
                    Log.w("Arcana", "Missing game resource: " + path);
                }
            }
            return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",
                Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (game == view) {
                permission = null;
                deviceQueue.clear();
                fileCallback = null;
                game = null;
                Button retry = new Button(GameActivity.this);
                retry.setText("图形进程已停止，点此重新进入万咒之境");
                retry.setOnClickListener(v -> loadGame());
                setContentView(retry);
            }
            view.destroy();
            return true;
        }
    }

    private static String permissionFor(String resource) {
        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) return Manifest.permission.CAMERA;
        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) return Manifest.permission.RECORD_AUDIO;
        return null;
    }

    private final class GameChrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest request) {
            if (!isGame(request.getOrigin()) || isFinishing()) {
                request.deny();
                return;
            }
            // Wand practice can open both devices in one tap. Android shows one dialog at a time.
            if (permission != null) { deviceQueue.add(request); return; }
            ArrayList<String> missing = new ArrayList<>();
            for (String resource : request.getResources()) {
                String name = permissionFor(resource);
                if (name == null) { request.deny(); return; }
                if (checkSelfPermission(name) != PackageManager.PERMISSION_GRANTED) missing.add(name);
            }
            if (missing.isEmpty()) request.grant(request.getResources());
            else {
                permission = request;
                requestPermissions(missing.toArray(new String[0]), DEVICES);
            }
        }

        @Override public void onPermissionRequestCanceled(PermissionRequest request) {
            if (request == permission) permission = null;
            else deviceQueue.remove(request);
        }

        @Override public boolean onConsoleMessage(ConsoleMessage msg) {
            if (msg.messageLevel() == ConsoleMessage.MessageLevel.ERROR)
                Log.e("Arcana", msg.message() + " at " + msg.sourceId() + ":" + msg.lineNumber());
            return true;
        }

        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                   FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                    "application/json", "text/json", "text/plain", "application/octet-stream"});
            try { startActivityForResult(intent, IMPORT); }
            catch (ActivityNotFoundException e) {
                fileCallback = null;
                callback.onReceiveValue(null);
                hint("未找到系统文件选择器");
            }
            return true;
        }

        // Only accept a bounded game backup from the local page. The user picks the destination.
        @Override public boolean onJsPrompt(WebView view, String url, String message, String value,
                                            JsPromptResult result) {
            if ("arcana.saveLoadout".equals(message) && isGame(Uri.parse(url)) &&
                value != null && value.length() <= 65536 && backup == null) {
                try {
                    if ("arcana.loadouts".equals(new JSONObject(value).getString("format"))) {
                        backup = value;
                        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                            .putExtra(Intent.EXTRA_TITLE, "万咒之境-快捷栏.json");
                        startActivityForResult(intent, EXPORT);
                        result.confirm("ok");
                        return true;
                    }
                } catch (Exception error) {
                    backup = null;
                    hint("未能打开文件保存窗口");
                }
            }
            result.cancel();
            return true;
        }
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code != DEVICES) return;
        PermissionRequest request = permission;
        permission = null;
        if (request != null) {
            boolean granted = true;
            for (String resource : request.getResources())
                if (checkSelfPermission(permissionFor(resource)) != PackageManager.PERMISSION_GRANTED) granted = false;
            if (granted) request.grant(request.getResources()); else request.deny();
        }
        if (game != null) game.post(() -> {
            while (!deviceQueue.isEmpty() && permission == null && game != null)
                game.getWebChromeClient().onPermissionRequest(deviceQueue.remove());
        });
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (code == IMPORT && fileCallback != null) {
            fileCallback.onReceiveValue(uri == null ? null : new Uri[]{uri});
            fileCallback = null;
        }
        if (code == EXPORT && backup != null) {
            final String json = backup;
            backup = null;
            if (uri == null) return;
            final Uri destination = uri;
            new Thread(() -> {
                try (OutputStream file = getContentResolver().openOutputStream(destination,"wt")) {
                    if (file == null) throw new IOException();
                    file.write(json.getBytes(StandardCharsets.UTF_8));
                } catch (Exception error) {
                    runOnUiThread(() -> hint("保存失败，请重试"));
                    return;
                }
                runOnUiThread(() -> hint("已保存快捷栏"));
            }).start();
        }
    }

    private void hint(String text) {
        Toast.makeText(this,text,Toast.LENGTH_SHORT).show();
    }

    @Override public void onBackPressed() {
        if (game == null) { finish(); return; }
        game.evaluateJavascript("window.arcanaBack && window.arcanaBack()", result -> {
            if ("true".equals(result)) { lastBack = -5000; return; }
            long now = SystemClock.elapsedRealtime();
            if (now - lastBack < 2000) finish();
            else { lastBack = now; hint("再按一次返回键退出游戏"); }
        });
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
        immersive();
    }

    @Override protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }

    @Override protected void onStop() {
        if (game != null) game.evaluateJavascript("window.dispatchEvent(new Event('arcana-background'))", null);
        super.onStop();
    }

    @Override protected void onDestroy() {
        while (!deviceQueue.isEmpty()) deviceQueue.remove().deny();
        if (permission != null) { permission.deny(); permission = null; }
        if (fileCallback != null) { fileCallback.onReceiveValue(null); fileCallback = null; }
        if (game != null) {
            ((ViewGroup) game.getParent()).removeView(game);
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
