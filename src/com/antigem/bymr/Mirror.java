package com.antigem.bymr;

import android.content.Context;
import android.net.Uri;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Serves the bundled copy of the game shell (html/css/js/fonts/art) straight out of the APK,
 * and keeps a disk copy of anything fetched from the site so later launches stay fast.
 * Only public static files are touched: the api host, sockets and anything without a file
 * extension always fall through to the real network stack.
 */
final class Mirror {
    private static final String TAG = "BymrMirror";
    static final String SITE = "play.bymrevamped.com";
    static final String CDN = "cdn.bymrevamped.com";

    private static final Set<String> ASSET_ROOTS = new HashSet<>(Arrays.asList(
            "static", "assets", "fonts", "ui", "whats-new", "maproom",
            "avatars", "events", "quests", "friends", "siegeimages", "sounds"));

    /** Paths that belong to the backend, never served from disk. */
    private static final Set<String> API_ROOTS = new HashSet<>(Arrays.asList(
            "player", "players", "auth", "login", "logout", "register", "reset-password",
            "account", "session", "match", "matches", "chat", "leaderboard", "alliance",
            "alliances", "mail", "friend", "friends-request", "report", "admin", "v1"));

    private final Context ctx;
    private final File cacheRoot;

    Mirror(Context ctx) {
        this.ctx = ctx.getApplicationContext();
        this.cacheRoot = new File(this.ctx.getCacheDir(), "web");
    }

    /** Returns a response when we can answer locally, otherwise null so the WebView uses the network. */
    WebResourceResponse serve(WebResourceRequest request) {
        Uri uri = request.getUrl();
        String host = uri.getHost();
        if (host == null) return null;
        if (!SITE.equals(host) && !CDN.equals(host)) return null;

        String method = request.getMethod();
        if (method == null || !("GET".equals(method) || "HEAD".equals(method))) return null;

        String path = uri.getPath();
        if (path == null || path.isEmpty()) path = "/";
        if (path.endsWith("/")) path += "index.html";

        if (!isStatic(path)) return null;

        String range = header(request, "Range");
        byte[] body = readCached(host, path, uri.getQuery());
        if (body == null) body = readBundled(path);
        if (body == null) return null;

        return respond(body, mimeFor(path), range);
    }

    // ---------------------------------------------------------------- lookups

    private boolean isStatic(String path) {
        String clean = path.startsWith("/") ? path.substring(1) : path;
        if (clean.equals("index.html")) return true;
        int slash = clean.indexOf('/');
        String root = slash < 0 ? clean : clean.substring(0, slash);
        if (API_ROOTS.contains(root)) return false;
        if (ASSET_ROOTS.contains(root)) return true;
        return extension(clean) != null;
    }

    private byte[] readBundled(String path) {
        InputStream in = null;
        try {
            in = ctx.getAssets().open("mirror/" + path.substring(1));
            return readAll(in, 48 * 1024 * 1024);
        } catch (IOException e) {
            return null;
        } finally {
            closeQuietly(in);
        }
    }

    private byte[] readCached(String host, String path, String query) {
        File f = cacheFile(host, path, query);
        if (!f.isFile() || f.length() <= 0 || f.length() > 48L * 1024 * 1024) return null;
        InputStream in = null;
        try {
            in = new java.io.FileInputStream(f);
            return readAll(in, 48 * 1024 * 1024);
        } catch (IOException e) {
            return null;
        } finally {
            closeQuietly(in);
        }
    }

    /** Best effort write-through for the shell (the api/cdn art is left to the WebView cache). */
    void store(String host, String path, String query, byte[] data) {
        if (data == null || data.length == 0 || data.length > 48 * 1024 * 1024) return;
        File f = cacheFile(host, path, query);
        File dir = f.getParentFile();
        if (dir == null || (!dir.isDirectory() && !dir.mkdirs())) return;
        FileOutputStream out = null;
        try {
            out = new FileOutputStream(f);
            out.write(data);
        } catch (IOException e) {
            Log.w(TAG, "cache write failed for " + path, e);
        } finally {
            closeQuietly(out);
        }
    }

    private File cacheFile(String host, String path, String query) {
        String key = path.substring(1);
        if (query != null && !query.isEmpty()) {
            key += "__" + Integer.toHexString(query.hashCode());
        }
        // keep the cache tree shallow and filesystem safe
        StringBuilder safe = new StringBuilder();
        for (int i = 0; i < key.length(); i++) {
            char c = key.charAt(i);
            safe.append(Character.isLetterOrDigit(c) || c == '.' || c == '-' || c == '_' || c == '/'
                    ? c : '_');
        }
        return new File(new File(cacheRoot, host), safe.toString());
    }

    // ---------------------------------------------------------------- responses

    private static WebResourceResponse respond(byte[] data, String mime, String range) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Accept-Ranges", "bytes");

        byte[] body = data;
        int status = 200;
        String reason = "OK";

        long[] span = parseRange(range, data.length);
        if (span != null) {
            int start = (int) span[0];
            int end = (int) span[1];
            body = Arrays.copyOfRange(data, start, end + 1);
            headers.put("Content-Range", "bytes " + start + "-" + end + "/" + data.length);
            status = 206;
            reason = "Partial Content";
        }
        headers.put("Content-Length", String.valueOf(body.length));

        boolean textual = mime.startsWith("text/") || mime.contains("javascript")
                || mime.contains("json") || mime.contains("svg") || mime.endsWith("vertex")
                || mime.endsWith("fragment");
        return new WebResourceResponse(mime, textual ? "utf-8" : null, status, reason, headers,
                new ByteArrayInputStream(body));
    }

    private static long[] parseRange(String header, int len) {
        if (header == null || !header.startsWith("bytes=") || len <= 0) return null;
        String spec = header.substring(6).split(",")[0].trim();
        int dash = spec.indexOf('-');
        if (dash < 0) return null;
        try {
            String a = spec.substring(0, dash).trim();
            String b = spec.substring(dash + 1).trim();
            long start;
            long end;
            if (a.isEmpty()) {
                long tail = Long.parseLong(b);
                start = Math.max(0, len - tail);
                end = len - 1L;
            } else {
                start = Long.parseLong(a);
                end = b.isEmpty() ? len - 1L : Long.parseLong(b);
            }
            if (start < 0 || start >= len) return null;
            if (end >= len) end = len - 1L;
            if (end < start) return null;
            return new long[]{start, end};
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String header(WebResourceRequest request, String name) {
        Map<String, String> headers = request.getRequestHeaders();
        if (headers == null) return null;
        for (Map.Entry<String, String> e : headers.entrySet()) {
            if (name.equalsIgnoreCase(e.getKey())) return e.getValue();
        }
        return null;
    }

    static String mimeFor(String path) {
        String ext = extension(path);
        if (ext == null) return "application/octet-stream";
        switch (ext) {
            case "html": case "htm": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": case "map": return "application/json";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "gif": return "image/gif";
            case "svg": return "image/svg+xml";
            case "ico": return "image/x-icon";
            case "woff": return "font/woff";
            case "woff2": return "font/woff2";
            case "ttf": return "font/ttf";
            case "otf": return "font/otf";
            case "mp3": return "audio/mpeg";
            case "ogg": case "oga": return "audio/ogg";
            case "wav": return "audio/wav";
            case "m4a": return "audio/mp4";
            case "mp4": return "video/mp4";
            case "webm": return "video/webm";
            case "vert": case "frag": return "text/plain";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }

    private static String extension(String path) {
        int dot = path.lastIndexOf('.');
        int slash = path.lastIndexOf('/');
        if (dot < 0 || dot < slash) return null;
        return path.substring(dot + 1).toLowerCase(Locale.US);
    }

    private static byte[] readAll(InputStream in, int cap) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream(Math.max(8192, in.available()));
        byte[] buf = new byte[64 * 1024];
        int n;
        int total = 0;
        while ((n = in.read(buf)) > 0) {
            total += n;
            if (total > cap) throw new IOException("asset larger than cap");
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    private static void closeQuietly(java.io.Closeable c) {
        if (c == null) return;
        try {
            c.close();
        } catch (IOException ignored) {
            // nothing useful to do
        }
    }
}
