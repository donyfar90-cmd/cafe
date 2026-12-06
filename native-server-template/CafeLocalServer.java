package com.kasirku.cafe.admin;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import fi.iki.elonen.NanoHTTPD;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

public class CafeLocalServer extends NanoHTTPD {
    private final Context context;
    private final SharedPreferences prefs;

    public CafeLocalServer(Context context, int port) {
        super(port);
        this.context = context.getApplicationContext();
        this.prefs = this.context.getSharedPreferences("KasirKuCafeLocalDB", Context.MODE_PRIVATE);
    }

    private Response corsJson(Response.Status status, String json) {
        Response res = newFixedLengthResponse(status, "application/json; charset=utf-8", json);
        res.addHeader("Access-Control-Allow-Origin", "*");
        res.addHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.addHeader("Access-Control-Allow-Headers", "Content-Type");
        res.addHeader("Cache-Control", "no-store");
        return res;
    }

    private String readAssetText(String path) throws IOException {
        AssetManager am = context.getAssets();
        try (InputStream is = am.open(path); ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[4096];
            int n;
            while ((n = is.read(buf)) != -1) {
                bos.write(buf, 0, n);
            }
            return bos.toString("UTF-8");
        }
    }

    @Override
    public Response serve(IHTTPSession session) {
        String uri = session.getUri();
        Method method = session.getMethod();

        if (method == Method.OPTIONS) {
            return corsJson(Response.Status.OK, "{\"ok\":true}");
        }

        try {
            // Serve Customer Web App on root or /meja/XX
            if (method == Method.GET && (uri.equals("/") || uri.equals("/index.html") || uri.startsWith("/meja"))) {
                String html = readAssetText("customer_web/index.html");
                return newFixedLengthResponse(Response.Status.OK, "text/html; charset=utf-8", html);
            }
            if (method == Method.GET && uri.equals("/style.css")) {
                String css = readAssetText("customer_web/style.css");
                return newFixedLengthResponse(Response.Status.OK, "text/css; charset=utf-8", css);
            }
            if (method == Method.GET && uri.equals("/app.js")) {
                String js = readAssetText("customer_web/app.js");
                return newFixedLengthResponse(Response.Status.OK, "application/javascript; charset=utf-8", js);
            }

            // API: Health / Online Check for Customer Auto-Reconnect
            if (method == Method.GET && uri.equals("/api/ping")) {
                return corsJson(Response.Status.OK, "{\"ok\":true,\"online\":true,\"port\":8080}");
            }

            // API: Get Cafe Branding & Menu
            if (method == Method.GET && uri.equals("/api/menu")) {
                String stateJson = prefs.getString("cafe_state", "{\"shop\":{\"name\":\"Kafe Nusantara\",\"tagline\":\"Kopi & Sajian Hangat\",\"logo\":\"\"},\"menus\":[]}");
                return corsJson(Response.Status.OK, stateJson);
            }

            // API: Owner pushes updated Cafe Branding & Menu to Local Server
            if (method == Method.POST && uri.equals("/api/sync-state")) {
                Map<String, String> files = new HashMap<>();
                session.parseBody(files);
                String body = files.get("postData");
                if (body != null && !body.isEmpty()) {
                    prefs.edit().putString("cafe_state", body).apply();
                }
                return corsJson(Response.Status.OK, "{\"ok\":true}");
            }

            // API: Customer submits new Table Order
            if (method == Method.POST && uri.equals("/api/order")) {
                Map<String, String> files = new HashMap<>();
                session.parseBody(files);
                String body = files.get("postData");
                if (body != null && !body.isEmpty()) {
                    JSONObject newOrder = new JSONObject(body);
                    String existingStr = prefs.getString("cafe_orders", "[]");
                    JSONArray arr = new JSONArray(existingStr);
                    JSONArray updated = new JSONArray();
                    updated.put(newOrder);
                    for (int i = 0; i < arr.length(); i++) {
                        updated.put(arr.get(i));
                    }
                    prefs.edit().putString("cafe_orders", updated.toString()).apply();
                    return corsJson(Response.Status.OK, "{\"ok\":true,\"orderId\":\"" + newOrder.optString("id") + "\"}");
                }
                return corsJson(Response.Status.BAD_REQUEST, "{\"ok\":false,\"error\":\"Empty body\"}");
            }

            // API: Owner fetches incoming orders & Customer checks order status
            if (method == Method.GET && uri.equals("/api/orders")) {
                String ordersStr = prefs.getString("cafe_orders", "[]");
                return corsJson(Response.Status.OK, ordersStr);
            }

            // API: Owner updates order status (Baru Masuk -> Diproses -> Diantar -> Selesai)
            if (method == Method.POST && uri.equals("/api/order-status")) {
                Map<String, String> files = new HashMap<>();
                session.parseBody(files);
                String body = files.get("postData");
                if (body != null && !body.isEmpty()) {
                    JSONObject req = new JSONObject(body);
                    String targetId = req.optString("id");
                    String newStatus = req.optString("status");
                    boolean paid = req.optBoolean("paid", false);
                    JSONArray arr = new JSONArray(prefs.getString("cafe_orders", "[]"));
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject o = arr.getJSONObject(i);
                        if (targetId.equals(o.optString("id"))) {
                            if (!newStatus.isEmpty()) o.put("status", newStatus);
                            if (req.has("paid")) o.put("paid", paid);
                        }
                    }
                    prefs.edit().putString("cafe_orders", arr.toString()).apply();
                }
                return corsJson(Response.Status.OK, "{\"ok\":true}");
            }

            return newFixedLengthResponse(Response.Status.NOT_FOUND, "text/plain", "404 Not Found");
        } catch (Exception e) {
            return corsJson(Response.Status.INTERNAL_ERROR, "{\"ok\":false,\"error\":\"" + e.getMessage() + "\"}");
        }
    }
}
