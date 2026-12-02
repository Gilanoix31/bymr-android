package com.antigem.bymr;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Android host for Backyard Monsters Revamped (play.bymrevamped.com).
 *
 * The game itself is a PixiJS SPA whose shell and art are mirrored into the APK, so it boots
 * instantly and still renders its menus without a connection. Login, yards and battles stay
 * on the real backend (api.bymrevamped.com + wss), which is why this is a WebView host and
 * not a rewrite.
 */
public class MainActivity extends Activity {

    private static final String TAG = "Bymr";
    private static final String START_URL = "https://play.bymrevamped.com/";
    private static final Pattern INDEX_SCRIPT =
            Pattern.compile("static/index-[A-Za-z0-9_-]+\\.js");

    private FrameLayout root;
    private WebView web;
    private View offlineView;
    private Mirror mirror;

    private boolean reloadedForUpdate;
    private boolean bypassMirror;
    private boolean networkRetried;
    private boolean pageFailed;
    private long lastBackAt;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        mirror = new Mirror(this);

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        setContentView(root);

        buildWebView();
        buildOfflineView();
        load(START_URL);
        checkForGameUpdate();
    }

    // ------------------------------------------------------------------- setup

    @SuppressLint("SetJavaScriptEnabled")
    private void buildWebView() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHorizontalScrollBarEnabled(false);
        web.setVerticalScrollBarEnabled(false);
        web.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= 26) {
            s.setSafeBrowsingEnabled(true);
        }
        // Present as plain Chrome for Android: the "wv" token makes some sites (and
        // Cloudflare's human check on the login form) treat the client as a bot.
        String ua = s.getUserAgentString();
        if (ua != null) {
            s.setUserAgentString(ua.replace("; wv)", ")").replaceAll("Version/\\d+(\\.\\d+)* ", ""));
        }

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (bypassMirror) return null;
                try {
                    return mirror.serve(request);
                } catch (RuntimeException e) {
                    Log.w(TAG, "mirror failed for " + request.getUrl(), e);
                    return null;
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.US);
                if (host.equals(Mirror.SITE) || host.equals(Mirror.CDN)
                        || host.equals("api.bymrevamped.com")
                        || host.equals("challenges.cloudflare.com")) {
                    return false;
                }
                openOutside(uri);
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageFailed = false;
                hideOffline();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (!request.isForMainFrame()) return;
                // The mirrored copy failed to start (odd WebView, damaged asset): try the real
                // network once before giving up, so the app can never be bricked by the mirror.
                if (!bypassMirror && !networkRetried) {
                    networkRetried = true;
                    bypassMirror = true;
                    Log.w(TAG, "mirrored start failed, retrying over the network");
                    view.loadUrl(request.getUrl().toString());
                    return;
                }
                pageFailed = true;
                showOffline();
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                Log.w(TAG, "render process gone, crashed=" + detail.didCrash());
                rebuildWebView();
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.d(TAG, "js: " + message.message() + " @" + message.lineNumber());
                return true;
            }
        });

        root.addView(web);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        goImmersive();
    }

    private void rebuildWebView() {
        root.removeAllViews();
        buildWebView();
        root.addView(offlineView);
        load(START_URL);
    }

    private void buildOfflineView() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.parseColor("#0e0f12"));
        int pad = dp(28);
        box.setPadding(pad, pad, pad, pad);
        box.setVisibility(View.GONE);

        TextView title = new TextView(this);
        title.setText("Can't reach the yard");
        title.setTextColor(Color.parseColor("#f0a12e"));
        title.setTextSize(22);
        title.setGravity(Gravity.CENTER);

        TextView body = new TextView(this);
        body.setText("The game needs a connection for the first load and to play.\n"
                + "Check your network and try again.");
        body.setTextColor(Color.parseColor("#c7c9d1"));
        body.setTextSize(15);
        body.setGravity(Gravity.CENTER);
        body.setPadding(0, dp(12), 0, dp(24));

        Button retry = new Button(this);
        retry.setText("Retry");
        retry.setOnClickListener(v -> {
            hideOffline();
            bypassMirror = false;
            networkRetried = false;
            load(START_URL);
        });

        Button browser = new Button(this);
        browser.setText("Open in browser");
        browser.setOnClickListener(v -> openOutside(Uri.parse(START_URL)));
        LinearLayout.LayoutParams browserLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        browserLp.topMargin = dp(8);
        browser.setLayoutParams(browserLp);

        box.addView(title);
        box.addView(body);
        box.addView(retry);
        box.addView(browser);
        box.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        offlineView = box;
        root.addView(offlineView);
    }

    // ------------------------------------------------------------------ flows

    private void load(String url) {
        web.loadUrl(url);
    }

    private void openOutside(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception e) {
            Toast.makeText(this, "No app opens " + uri.getHost(), Toast.LENGTH_SHORT).show();
        }
    }

    /**
     * The shell is pinned at build time. If the site shipped a new bundle, serve the live
     * HTML for this launch so the app never runs stale JS against a newer API.
     */
    private void checkForGameUpdate() {
        new Thread(() -> {
            byte[] remote = httpGet(START_URL, 6000);
            if (remote == null) return;
            String live = new String(remote);
            String liveScript = firstGroup(INDEX_SCRIPT, live);
            String localScript = firstGroup(INDEX_SCRIPT, readBundledIndex());
            if (liveScript == null || localScript == null || liveScript.equals(localScript)) return;

            Log.i(TAG, "new build on the site: " + liveScript + " (bundled " + localScript + ")");
            mirror.store(Mirror.SITE, "/index.html", null, remote);
            runOnUiThread(() -> {
                if (reloadedForUpdate || isFinishing()) return;
                reloadedForUpdate = true;
                web.stopLoading();
                load(START_URL);
            });
        }, "update-check").start();
    }

    private String readBundledIndex() {
        InputStream in = null;
        try {
            in = getAssets().open("mirror/index.html");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString("UTF-8");
        } catch (IOException e) {
            return "";
        } finally {
            if (in != null) try { in.close(); } catch (IOException ignored) { }
        }
    }

    private static byte[] httpGet(String url, int timeoutMs) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(timeoutMs);
            c.setReadTimeout(timeoutMs);
            c.setRequestProperty("User-Agent", "BymrAndroid/1.0");
            c.setInstanceFollowRedirects(true);
            if (c.getResponseCode() != 200) return null;
            InputStream in = c.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16 * 1024];
            int n;
            int total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > 2 * 1024 * 1024) break;
                out.write(buf, 0, n);
            }
            in.close();
            return out.toByteArray();
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static String firstGroup(Pattern p, String text) {
        if (text == null) return null;
        Matcher m = p.matcher(text);
        return m.find() ? m.group() : null;
    }

    // ------------------------------------------------------------------- chrome

    private void goImmersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    private void showOffline() {
        if (offlineView != null) offlineView.setVisibility(View.VISIBLE);
    }

    private void hideOffline() {
        if (offlineView != null) offlineView.setVisibility(View.GONE);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    // ---------------------------------------------------------------- lifecycle

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) goImmersive();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.resumeTimers();
        }
        goImmersive();
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
        if (web != null) {
            web.onPause();
            web.pauseTimers();
        }
    }

    @Override
    public void onBackPressed() {
        long now = System.currentTimeMillis();
        if (now - lastBackAt < 2000) {
            super.onBackPressed();
            return;
        }
        lastBackAt = now;
        Toast.makeText(this, "Back again to leave the yard", Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
