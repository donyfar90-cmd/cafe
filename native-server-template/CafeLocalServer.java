package com.kasirku.cafe.admin;

import android.content.Context;
import android.content.SharedPreferences;
import fi.iki.elonen.NanoHTTPD;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.common.BitMatrix;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

public class CafeLocalServer extends NanoHTTPD {
    private final Context context;
    private final SharedPreferences prefs;

    public CafeLocalServer(Context context, int port) {
        super("0.0.0.0", port);
        this.context = context.getApplicationContext();
        this.prefs = this.context.getSharedPreferences("KasirKuCafeLocalDB", Context.MODE_PRIVATE);
    }

    private Response json(Response.Status status, Object value) {
        Response res = newFixedLengthResponse(status, "application/json; charset=utf-8", String.valueOf(value));
        res.addHeader("Access-Control-Allow-Origin", "*");
        res.addHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.addHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
        res.addHeader("Access-Control-Allow-Private-Network", "true");
        res.addHeader("Cache-Control", "no-store");
        return res;
    }

    private String lanIp() {
        // Ambil IPv4 privat dari interface Wi-Fi/hotspot, bukan IP data seluler/VPN.
        try {
            java.util.List<NetworkInterface> interfaces = Collections.list(NetworkInterface.getNetworkInterfaces());
            java.util.Collections.sort(interfaces, (a, b) -> Integer.compare(interfacePriority(a), interfacePriority(b)));
            for (NetworkInterface ni : interfaces) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                String name = ni.getName().toLowerCase(java.util.Locale.ROOT);
                // Hindari interface seluler, VPN, dan virtual yang bukan jalur Wi-Fi pelanggan.
                if (name.startsWith("rmnet") || name.startsWith("ccmni") || name.startsWith("pdp") || name.startsWith("tun") || name.startsWith("ppp")) continue;
                for (Inet4Address address : Collections.list(ni.getInetAddresses())) {
                    String ip = address.getHostAddress();
                    if (address.isLoopbackAddress() || ip.startsWith("169.254.")) continue;
                    if (isPrivateIpv4(ip)) return ip;
                }
            }
        } catch (Exception ignored) {}
        return "127.0.0.1";
    }

    private int interfacePriority(NetworkInterface ni) {
        String name = ni.getName().toLowerCase(java.util.Locale.ROOT);
        if (name.startsWith("wlan") || name.contains("wifi")) return 0;
        if (name.startsWith("ap") || name.contains("softap") || name.contains("wlan")) return 1;
        if (name.startsWith("eth")) return 2;
        return 10;
    }

    private boolean isPrivateIpv4(String ip) {
        return ip.startsWith("10.") || ip.startsWith("192.168.") ||
            ip.matches("172\\.(1[6-9]|2[0-9]|3[0-1])\\.[0-9]{1,3}\\.[0-9]{1,3}");
    }

    private boolean isWifiInterface(NetworkInterface ni) {
        String name = ni.getName().toLowerCase(java.util.Locale.ROOT);
        return name.startsWith("wlan") || name.startsWith("wifi") || name.startsWith("ap") || name.contains("wlan");
    }

    private Response asset(String path, String mime) throws IOException {
        try (InputStream in = context.getAssets().open("customer_web/" + path);
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192]; int count;
            while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
            Response res = newFixedLengthResponse(Response.Status.OK, mime, new String(out.toByteArray(), "UTF-8"));
            res.addHeader("Cache-Control", "no-store");
            return res;
        }
    }

    private JSONObject readState() throws Exception {
        return new JSONObject(prefs.getString("cafe_state", "{}"));
    }

    private JSONArray readOrders() throws Exception {
        return new JSONArray(prefs.getString("cafe_orders", "[]"));
    }

    private void writeOrders(JSONArray orders) {
        prefs.edit().putString("cafe_orders", orders.toString()).apply();
    }

    private JSONObject parseBody(IHTTPSession session) throws Exception {
        Map<String, String> files = new HashMap<>();
        session.parseBody(files);
        String body = files.get("postData");
        return new JSONObject(body == null || body.trim().isEmpty() ? "{}" : body);
    }

    private JSONObject normalizeOrder(JSONObject order) throws Exception {
        if (!order.has("customer") && order.has("customerName")) order.put("customer", order.optString("customerName"));
        if (!order.has("status")) order.put("status", "Baru Masuk");
        if (!order.has("createdAt")) order.put("createdAt", System.currentTimeMillis());
        return order;
    }

    private Response qr(String value) {
        try {
            BitMatrix matrix = new MultiFormatWriter().encode(value, BarcodeFormat.QR_CODE, 420, 420);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            // Encode PNG without a network service; ZXing core writer is converted below.
            int width = matrix.getWidth(), height = matrix.getHeight();
            android.graphics.Bitmap bitmap = android.graphics.Bitmap.createBitmap(width, height, android.graphics.Bitmap.Config.ARGB_8888);
            for (int y = 0; y < height; y++) for (int x = 0; x < width; x++) bitmap.setPixel(x, y, matrix.get(x, y) ? 0xFF000000 : 0xFFFFFFFF);
            bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, out);
            Response res = newFixedLengthResponse(Response.Status.OK, "image/png", new java.io.ByteArrayInputStream(out.toByteArray()), out.size());
            res.addHeader("Cache-Control", "no-store");
            return res;
        } catch (Exception e) {
            return newFixedLengthResponse(Response.Status.BAD_REQUEST, "text/plain", "QR tidak dapat dibuat");
        }
    }

    @Override public Response serve(IHTTPSession session) {
        String uri = session.getUri();
        Method method = session.getMethod();
        try {
            if (method == Method.OPTIONS) return json(Response.Status.OK, "{\"ok\":true}");

            if (method == Method.GET && (uri.equals("/") || uri.equals("/index.html") || uri.equals("/customer.html") || uri.startsWith("/meja/")))
                return asset("index.html", "text/html; charset=utf-8");
            if (method == Method.GET && uri.equals("/style.css")) return asset("style.css", "text/css; charset=utf-8");
            if (method == Method.GET && uri.equals("/app.js")) return asset("app.js", "application/javascript; charset=utf-8");

            if (method == Method.GET && uri.equals("/api/ping"))
                return json(Response.Status.OK, new JSONObject().put("ok", true).put("online", true).put("ip", lanIp()).put("port", 8080));
            if (method == Method.GET && uri.equals("/api/network"))
                return json(Response.Status.OK, new JSONObject().put("ip", lanIp()).put("port", 8080).put("url", "http://" + lanIp() + ":8080"));
            if (method == Method.GET && uri.equals("/api/qr")) {
                String value = session.getParms().get("text");
                return value == null ? newFixedLengthResponse(Response.Status.BAD_REQUEST, "text/plain", "Parameter text wajib diisi") : qr(value);
            }
            if (method == Method.GET && uri.equals("/api/menu")) {
                JSONObject state = readState();
                JSONObject result = new JSONObject();
                JSONObject shop = state.optJSONObject("brand");
                if (shop == null) shop = state.optJSONObject("shop");
                if (shop == null) shop = new JSONObject().put("name", "Kafe Nusantara");
                JSONObject customerShop = new JSONObject(shop.toString());
                if (!customerShop.has("tagline")) customerShop.put("tagline", customerShop.optString("sub", ""));
                if (!customerShop.has("logo")) customerShop.put("logo", customerShop.optString("logoData", ""));
                result.put("shop", customerShop);
                JSONArray menus = state.optJSONArray("menuList");
                if (menus == null) menus = state.optJSONArray("menus");
                if (menus == null) menus = new JSONArray();
                JSONArray normalized = new JSONArray();
                for (int i = 0; i < menus.length(); i++) {
                    JSONObject m = new JSONObject(menus.getJSONObject(i).toString());
                    if (!m.has("category")) m.put("category", m.optString("cat", "Menu"));
                    if (!m.has("badge")) m.put("badge", m.optString("tag", ""));
                    normalized.put(m);
                }
                result.put("menus", normalized);
                return json(Response.Status.OK, result);
            }
            if (method == Method.GET && uri.equals("/api/orders")) return json(Response.Status.OK, readOrders());
            if (method == Method.GET && uri.equals("/api/status")) {
                JSONObject status = new JSONObject().put("status", "online").put("ip", lanIp()).put("activeCustomers", 0).put("orders", readOrders());
                return json(Response.Status.OK, status);
            }

            if (method == Method.POST && (uri.equals("/api/sync") || uri.equals("/api/sync-state"))) {
                JSONObject body = parseBody(session);
                JSONObject state = readState();
                if (body.has("brand")) state.put("brand", body.get("brand"));
                if (body.has("menuList")) state.put("menuList", body.get("menuList"));
                if (body.has("shop")) state.put("brand", body.get("shop"));
                if (body.has("menus")) state.put("menuList", body.get("menus"));
                if (body.has("orders")) {
                    JSONArray incoming = body.getJSONArray("orders");
                    JSONArray existing = readOrders();
                    Map<String, JSONObject> merged = new java.util.LinkedHashMap<>();
                    for (int i = 0; i < incoming.length(); i++) { JSONObject o = normalizeOrder(incoming.getJSONObject(i)); merged.put(o.optString("id"), o); }
                    for (int i = 0; i < existing.length(); i++) { JSONObject o = existing.getJSONObject(i); if (!merged.containsKey(o.optString("id"))) merged.put(o.optString("id"), o); }
                    JSONArray result = new JSONArray(); for (JSONObject o : merged.values()) result.put(o); writeOrders(result);
                }
                prefs.edit().putString("cafe_state", state.toString()).apply();
                return json(Response.Status.OK, "{\"ok\":true}");
            }
            if (method == Method.POST && (uri.equals("/api/order") || uri.equals("/api/orders"))) {
                JSONObject order = normalizeOrder(parseBody(session));
                if (order.optString("id").isEmpty()) order.put("id", "ORD-" + System.currentTimeMillis());
                JSONArray current = readOrders();
                boolean exists = false;
                for (int i = 0; i < current.length(); i++) if (current.getJSONObject(i).optString("id").equals(order.optString("id"))) exists = true;
                if (!exists) { JSONArray updated = new JSONArray().put(order); for (int i = 0; i < current.length(); i++) updated.put(current.get(i)); writeOrders(updated); }
                return json(Response.Status.OK, new JSONObject().put("ok", true).put("orderId", order.optString("id")));
            }
            if (method == Method.POST && uri.equals("/api/order-status")) {
                JSONObject req = parseBody(session); JSONArray arr = readOrders();
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.getJSONObject(i);
                    if (req.optString("id").equals(o.optString("id"))) {
                        if (req.has("status")) o.put("status", req.get("status"));
                        if (req.has("paid")) o.put("paid", req.get("paid"));
                    }
                }
                writeOrders(arr);
                return json(Response.Status.OK, "{\"ok\":true}");
            }
            return newFixedLengthResponse(Response.Status.NOT_FOUND, "text/plain", "404 Not Found");
        } catch (Exception e) {
            try { return json(Response.Status.INTERNAL_ERROR, new JSONObject().put("ok", false).put("error", e.getMessage())); }
            catch (Exception ignored) { return newFixedLengthResponse(Response.Status.INTERNAL_ERROR, "text/plain", "Internal server error"); }
        }
    }
}
