const $ = (id) => document.getElementById(id),
  money = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
let menus = [];
const SERVER_KEY = "cafeku_server_url";
let SERVER = (localStorage.getItem(SERVER_KEY) || "").replace(/\/$/, "");
async function api(url, opts = {}) {
  let r = await fetch((SERVER || "") + url, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  let d = await r.json();
  if (!r.ok) throw Error(d.error || "Permintaan gagal");
  return d;
}
async function init() {
  SERVER = (localStorage.getItem(SERVER_KEY) || "").replace(/\/$/, "");
  let p = await api("/api/config");
  ["name", "address", "phone", "logo"].forEach(
    (k) => ($(k).value = p[k] || "")
  );
  menus = await api("/api/menus");
  renderMenus();
  await refreshOrders();
}
$("saveProfile").onclick = async () => {
  try {
    await api("/api/config", {
      method: "PUT",
      body: JSON.stringify({
        name: $("name").value,
        address: $("address").value,
        phone: $("phone").value,
        logo: $("logo").value,
      }),
    });
    alert("Identitas cafe tersimpan");
  } catch (e) {
    alert(e.message);
  }
};
$("saveMenu").onclick = async () => {
  let id = $("editId").value || "m" + Date.now(),
    m = {
      id,
      name: $("menuName").value.trim(),
      category: $("category").value || "Menu",
      price: Number($("price").value) || 0,
      description: $("description").value,
      emoji: $("emoji").value || "🍽️",
      available: true,
    };
  if (!m.name) return alert("Nama menu wajib diisi");
  let i = menus.findIndex((x) => x.id === id);
  if (i >= 0) menus[i] = m;
  else menus.push(m);
  await api("/api/menus", { method: "PUT", body: JSON.stringify(menus) });
  clearForm();
  renderMenus();
};
function clearForm() {
  $("editId").value = "";
  ["menuName", "category", "price", "description"].forEach(
    (k) => ($(k).value = "")
  );
  $("emoji").value = "🍽️";
}
function renderMenus() {
  $("menuList").innerHTML = menus
    .map(
      (m) =>
        `<div class="listrow"><span>${m.emoji || "🍽️"} <b>${esc( m.name )}</b> · ${money(m.price)}</span><span><button onclick="editMenu('${ m.id }')">Edit</button> <button onclick="deleteMenu('${ m.id }')">Hapus</button></span></div>`
    )
    .join("");
}
function esc(s) {
  return String(s || "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        c
      ])
  );
}
window.editMenu = (id) => {
  let m = menus.find((x) => x.id === id);
  if (!m) return;
  $("editId").value = m.id;
  $("menuName").value = m.name;
  $("category").value = m.category;
  $("price").value = m.price;
  $("description").value = m.description;
  $("emoji").value = m.emoji;
};
window.deleteMenu = async (id) => {
  if (!confirm("Hapus menu ini?")) return;
  menus = menus.filter((x) => x.id !== id);
  await api("/api/menus", { method: "PUT", body: JSON.stringify(menus) });
  renderMenus();
};
async function refreshOrders() {
  try {
    let os = await api("/api/orders");
    $("orders").innerHTML = os.length
      ? os
          .map(
            (o) =>
              `<article class="order"><div class="between"><b>${esc( o.id )} · Meja ${esc(o.table)}</b><b>${esc( o.status )}</b></div><small>${new Date(o.createdAt).toLocaleString( "id-ID" )} · ${esc(o.customer || "Pelanggan")}</small><p>${o.items .map((i) => `${esc(i.name)} × ${i.qty}`) .join("<br>")}</p><b>${money(o.total)}</b><p>Catatan: ${esc( o.note || "-" )}</p><div class="actions">${[ "Diproses", "Siap Diantar", "Selesai", "Dibatalkan", ] .map( (s) => `<button onclick="statusOrder('${o.id}','${s}')">${s}</button>` ) .join("")}</div></article>`
          )
          .join("")
      : "Belum ada pesanan.";
  } catch (e) {
    $("orders").textContent = e.message;
  }
}
window.statusOrder = async (id, status) => {
  await api("/api/orders/" + encodeURIComponent(id), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  refreshOrders();
};
$("refresh").onclick = refreshOrders;
$("makeQr").onclick = () => {
  let base =
    (SERVER || location.origin) +
    "/?meja=" +
    encodeURIComponent($("table").value || "1");
  $("qrbox").innerHTML = `<img class="qr" src="${ SERVER || "" }/api/qr?text=${encodeURIComponent( base )}"><p><a href="${base}">${base}</a></p><button onclick="window.print()">Cetak QR</button>`;
};
if ($("serverUrl")) $("serverUrl").value = SERVER;
if ($("connectServer"))
  $("connectServer").onclick = () => {
    localStorage.setItem(SERVER_KEY, $("serverUrl").value.trim());
    location.reload();
  };
setInterval(refreshOrders, 3000);
init().catch((e) => alert("Server belum siap: " + e.message));
