package com.kasirku.cafe.admin;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import fi.iki.elonen.NanoHTTPD;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.List;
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

    public static String getLocalIpv4Address() {
        try {
            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            if (interfaces != null) {
                for (NetworkInterface ni : Collections.list(interfaces)) {
                    if (ni.isLoopback() || !ni.isUp()) continue;
                    for (InetAddress addr : Collections.list(ni.getInetAddresses())) {
                        if (!addr.isLoopbackAddress() && addr instanceof Inet4Address) {
                            String host = addr.getHostAddress();
                            if (host != null && !host.isEmpty()) {
                                return host;
                            }
                        }
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return "127.0.0.1";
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

    private String readRequestBody(IHTTPSession session) throws IOException {
        Map<String, String> files = new HashMap<>();
        try {
            session.parseBody(files);
        } catch (Exception ignored) {
        }
        if (files.containsKey("postData") && files.get("postData") != null && !files.get("postData").isEmpty()) {
            return files.get("postData");
        }
        InputStream in = session.getInputStream();
        if (in == null) return "";
        String lenHeader = session.getHeaders().get("content-length");
        int contentLength = 0;
        if (lenHeader != null) {
            try {
                contentLength = Integer.parseInt(lenHeader.trim());
            } catch (NumberFormatException ignored) {
            }
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        if (contentLength > 0) {
            int remaining = contentLength;
            while (remaining > 0) {
                int read = in.read(buf, 0, Math.min(buf.length, remaining));
                if (read == -1) break;
                out.write(buf, 0, read);
                remaining -= read;
            }
        } else {
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
            }
        }
        return out.toString("UTF-8").trim();
    }

    private String saveNewOrderJson(String body) throws Exception {
        JSONObject newOrder = new JSONObject(body);
        if (!newOrder.has("id") || newOrder.optString("id").isEmpty()) {
            newOrder.put("id", "ORD-" + System.currentTimeMillis());
        }
        if (!newOrder.has("status") || newOrder.optString("status").isEmpty()) {
            newOrder.put("status", "Baru Masuk");
        }
        newOrder.put("synced", true);

        String existingStr = prefs.getString("cafe_orders", "[]");
        JSONArray arr = new JSONArray(existingStr);
        JSONArray updated = new JSONArray();
        updated.put(newOrder);
        for (int i = 0; i < arr.length(); i++) {
            updated.put(arr.get(i));
        }
        prefs.edit().putString("cafe_orders", updated.toString()).apply();
        return newOrder.optString("id");
    }

    private String extractTableParam(IHTTPSession session) {
        Map<String, List<String>> decoded = session.getParameters();
        if (decoded != null) {
            for (String key : new String[]{"table", "meja"}) {
                List<String> vals = decoded.get(key);
                if (vals != null && !vals.isEmpty() && vals.get(0) != null && !vals.get(0).trim().isEmpty()) {
                    return vals.get(0).trim();
                }
            }
        }
        Map<String, String> parms = session.getParms();
        if (parms != null) {
            for (String key : new String[]{"table", "meja"}) {
                String v = parms.get(key);
                if (v != null && !v.trim().isEmpty()) {
                    return v.trim();
                }
            }
        }
        return "";
    }

    @Override
    public Response serve(IHTTPSession session) {
        String uri = session.getUri();
        Method method = session.getMethod();

        if (method == Method.OPTIONS) {
            return corsJson(Response.Status.OK, "{\"ok\":true}");
        }

        try {
            if (method == Method.GET && (uri.equals("/") || uri.equals("/index.html") || uri.equals("/customer.html") || uri.startsWith("/meja"))) {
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

            if (method == Method.GET && (uri.equals("/api/ping") || uri.equals("/api/heartbeat") || uri.equals("/api/network") || uri.equals("/api/status"))) {
                String ip = getLocalIpv4Address();
                String tableParam = extractTableParam(session);
                long now = System.currentTimeMillis();

                JSONObject tablesObj;
                try {
                    tablesObj = new JSONObject(prefs.getString("active_tables_map", "{}"));
                } catch (Exception ignored) {
                    tablesObj = new JSONObject();
                }

                if (!tableParam.isEmpty()) {
                    tablesObj.put(tableParam, now);
                    prefs.edit()
                        .putString("last_customer_table", tableParam)
                        .putLong("last_customer_seen", now)
                        .putString("active_tables_map", tablesObj.toString())
                        .apply();
                }

                int activeCount = 0;
                JSONArray activeTableNames = new JSONArray();
                JSONArray keys = tablesObj.names();
                if (keys != null) {
                    for (int i = 0; i < keys.length(); i++) {
                        String k = keys.optString(i);
                        long seenAt = tablesObj.optLong(k, 0L);
                        if (now - seenAt < 20000L) {
                            activeCount++;
                            activeTableNames.put(k);
                        }
                    }
                }

                String lastTable = prefs.getString("last_customer_table", "");
                long lastSeen = prefs.getLong("last_customer_seen", 0L);
                if (activeCount == 0 && !lastTable.isEmpty() && (now - lastSeen < 20000L)) {
                    activeCount = 1;
                    activeTableNames.put(lastTable);
                }

                JSONObject statusObj = new JSONObject();
                statusObj.put("ok", true);
                statusObj.put("online", true);
                statusObj.put("ip", ip);
                statusObj.put("port", 8080);
                statusObj.put("activeCustomers", activeCount);
                statusObj.put("activeTables", activeTableNames);
                statusObj.put("lastTable", lastTable);
                return corsJson(Response.Status.OK, statusObj.toString());
            }

            if (method == Method.GET && uri.equals("/api/menu")) {
                String defaultState = "{\"shop\":{\"name\":\"Kafe Nusantara\",\"tagline\":\"Kopi & Sajian Hangat\",\"logo\":\"\"},\"menus\":[]}";
                String stateJson = prefs.getString("cafe_state", defaultState);
                return corsJson(Response.Status.OK, stateJson);
            }

            if (method == Method.POST && uri.equals("/api/sync-state")) {
                String body = readRequestBody(session);
                if (body != null && !body.isEmpty()) {
                    prefs.edit().putString("cafe_state", body).apply();
                }
                return corsJson(Response.Status.OK, "{\"ok\":true}");
            }

            if (method == Method.POST && (uri.equals("/api/order") || uri.equals("/api/orders"))) {
                String body = readRequestBody(session);
                if (body != null && !body.isEmpty()) {
                    String orderId = saveNewOrderJson(body);
                    return corsJson(Response.Status.OK, "{\"ok\":true,\"orderId\":\"" + orderId + "\"}");
                }
                return corsJson(Response.Status.BAD_REQUEST, "{\"ok\":false,\"error\":\"Empty body\"}");
            }

            if (method == Method.GET && uri.equals("/api/orders")) {
                String ordersStr = prefs.getString("cafe_orders", "[]");
                return corsJson(Response.Status.OK, ordersStr);
            }

            if (method == Method.POST && uri.equals("/api/orders/clear")) {
                prefs.edit().putString("cafe_orders", "[]").apply();
                return corsJson(Response.Status.OK, "{\"ok\":true}");
            }

            if (method == Method.POST && uri.equals("/api/order-status")) {
                String body = readRequestBody(session);
                if (body != null && !body.isEmpty()) {
                    JSONObject req = new JSONObject(body);
                    String targetId = req.optString("id");
                    String newStatus = req.optString("status");
                    boolean paid = req.optBoolean("paid", false);
                    boolean deleteOrder = req.optBoolean("delete", false);

                    JSONArray arr = new JSONArray(prefs.getString("cafe_orders", "[]"));
                    JSONArray nextArr = new JSONArray();
                    boolean found = false;

                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject o = arr.getJSONObject(i);
                        if (targetId.equals(o.optString("id"))) {
                            found = true;
                            if (deleteOrder) {
                                continue;
                            }
                            if (!newStatus.isEmpty()) o.put("status", newStatus);
                            if (req.has("paid")) o.put("paid", paid);
                        }
                        nextArr.put(o);
                    }
                    prefs.edit().putString("cafe_orders", nextArr.toString()).apply();
                    return corsJson(Response.Status.OK, "{\"ok\":true,\"found\":" + found + "}");
                }
                return corsJson(Response.Status.BAD_REQUEST, "{\"ok\":false,\"error\":\"Empty body\"}");
            }

            return newFixedLengthResponse(Response.Status.NOT_FOUND, "text/plain", "404 Not Found");
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage().replace("\"", "\\\"") : "error";
            return corsJson(Response.Status.INTERNAL_ERROR, "{\"ok\":false,\"error\":\"" + msg + "\"}");
        }
    }
}
