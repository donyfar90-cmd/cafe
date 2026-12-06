const $ = id => document.getElementById(id);
const money = n => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const read = (key, def) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; }
};
const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));

const DEFAULT_PRODUCTS = [
  { id: 'km-1', barcode: '8991001001', category: 'Sembako', name: 'Beras Premium 5 kg', unit: 'sak', cost: 64000, price: 72000, stock: 25, desc: 'Beras pulen wangi kemasan 5 kg', available: true },
  { id: 'km-2', barcode: '8991001002', category: 'Sembako', name: 'Minyak Goreng 2 Liter', unit: 'pouch', cost: 31000, price: 35500, stock: 30, desc: 'Minyak goreng kelapa sawit 2L', available: true },
  { id: 'km-3', barcode: '8991001003', category: 'Sembako', name: 'Gula Pasir Putih 1 kg', unit: 'pack', cost: 15500, price: 17500, stock: 40, desc: 'Gula kristal putih kemasan 1 kg', available: true },
  { id: 'km-4', barcode: '8991001004', category: 'Sembako', name: 'Telur Ayam Negeri 1 kg', unit: 'kg', cost: 25000, price: 28500, stock: 18, desc: 'Telur segar pilihan', available: true },
  { id: 'km-5', barcode: '8992001001', category: 'Minuman', name: 'Air Mineral 600 ml', unit: 'botol', cost: 2200, price: 3500, stock: 60, desc: 'Air mineral kemasan botol', available: true },
  { id: 'km-6', barcode: '8992001002', category: 'Minuman', name: 'Teh Melati Botol 350 ml', unit: 'botol', cost: 3000, price: 4500, stock: 48, desc: 'Minuman teh melati siap minum', available: true },
  { id: 'km-7', barcode: '8993001001', category: 'Makanan Ringan', name: 'Mi Instan Goreng Original', unit: 'pcs', cost: 2600, price: 3200, stock: 80, desc: 'Mi goreng instan 85g', available: true },
  { id: 'km-8', barcode: '8994001001', category: 'Kebutuhan Rumah', name: 'Sabun Cuci Piring 750 ml', unit: 'pouch', cost: 11000, price: 14000, stock: 20, desc: 'Ekstrak jeruk nipis', available: true }
];

const getShop = () => read('km_shop', {
  name: 'KasirKu Minimart',
  address: 'Jl. Raya Minimart No. 12 • Telp 0812-3456-7890',
  footer: 'Terima kasih telah berbelanja di KasirKu Minimart!'
});
const setShop = s => write('km_shop', s);

const getMenu = () => {
  const existing = read('km_products', null);
  if (existing === null) {
    const legacy = read('hd_menu', null);
    if (Array.isArray(legacy) && legacy.length) {
      const migrated = legacy.map((m, idx) => ({
        id: m.id || 'km-' + (idx + 1),
        barcode: m.barcode || '',
        category: m.category || 'Sembako',
        name: m.name || 'Produk',
        unit: m.unit || 'pcs',
        cost: Number(m.cost) || 0,
        price: Number(m.price) || 0,
        stock: m.stock ?? null,
        desc: m.desc || '',
        available: m.available !== false
      }));
      write('km_products', migrated);
      return migrated;
    }
    write('km_products', DEFAULT_PRODUCTS);
    return DEFAULT_PRODUCTS;
  }
  return existing;
};
const setMenu = m => write('km_products', m);

const getOrders = () => read('km_orders', read('hd_orders', []));
const setOrders = o => write('km_orders', o);

let cart = [];
let ownerUnlocked = false;
let activeCategory = 'Semua';
let currentReceiptOrder = null;

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { t.style.display = 'none'; }, 2600);
}

function renderShopBranding() {
  const s = getShop();
  $('headerStoreName').textContent = s.name || 'KasirKu Minimart';
  $('headerStoreTagline').textContent = s.address || 'Sistem Kasir POS, Stok & Katalog Minimart';
  $('shopNameInput').value = s.name || 'KasirKu Minimart';
  $('shopAddressInput').value = s.address || '';
  $('receiptFooterInput').value = s.footer || 'Terima kasih telah berbelanja!';
}

function activateTab(name) {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === name));
  if (name === 'kasir') renderPublic();
  if (name === 'riwayat') renderPublicOrders();
  if (name === 'owner') renderOwner();
}

document.querySelectorAll('.tab').forEach(b => b.onclick = () => activateTab(b.dataset.tab));
$('roleBtn').onclick = () => activateTab(ownerUnlocked ? 'kasir' : 'owner');

document.querySelectorAll('#posCategories .cat-pill').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#posCategories .cat-pill').forEach(x => x.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    renderPublic();
  };
});

function addToCartById(id) {
  const m = getMenu().find(x => x.id === id);
  if (!m) return;
  if (m.available === false) return toast('Produk sedang nonaktif');
  const found = cart.find(x => x.id === m.id);
  const nextQty = (found ? found.qty : 0) + 1;
  if (m.stock !== null && m.stock !== undefined && nextQty > m.stock) {
    return toast(`Stok ${m.name} hanya tersisa ${m.stock} ${m.unit || 'pcs'}`);
  }
  if (found) found.qty = nextQty;
  else cart.push({ id: m.id, barcode: m.barcode || '', name: m.name, unit: m.unit || 'pcs', cost: Number(m.cost) || 0, price: Number(m.price) || 0, qty: 1 });
  renderCart();
  toast(`${m.name} masuk keranjang`);
}

$('posSearch').addEventListener('input', renderPublic);
$('posSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const q = $('posSearch').value.trim().toLowerCase();
    if (!q) return;
    const exactBarcode = getMenu().find(m => m.available !== false && (m.barcode || '').toLowerCase() === q);
    if (exactBarcode) {
      addToCartById(exactBarcode.id);
      $('posSearch').value = '';
      renderPublic();
    }
  }
});
$('clearSearchBtn').onclick = () => {
  $('posSearch').value = '';
  activeCategory = 'Semua';
  document.querySelectorAll('#posCategories .cat-pill').forEach((x, i) => x.classList.toggle('active', i === 0));
  renderPublic();
};

function renderPublic() {
  const q = ($('posSearch').value || '').trim().toLowerCase();
  const menu = getMenu().filter(m => {
    if (m.available === false) return false;
    if (m.stock !== null && m.stock !== undefined && m.stock <= 0) return false;
    const matchCat = activeCategory === 'Semua' || (m.category || 'Lainnya') === activeCategory;
    const matchQ = !q || m.name.toLowerCase().includes(q) || (m.barcode || '').toLowerCase().includes(q) || (m.desc || '').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  $('publicMenu').innerHTML = menu.length ? menu.map(m => {
    const hasStock = m.stock !== null && m.stock !== undefined;
    const low = hasStock && m.stock <= 5;
    return `
      <article class="menu-item">
        <div>
          <div class="meta-row">
            <span class="badge-cat">${safe(m.category || 'Umum')}</span>
            <span class="badge-stock ${low ? 'low' : ''}">${hasStock ? `Stok: ${m.stock} ${safe(m.unit || 'pcs')}` : 'Stok Ready'}</span>
          </div>
          <h3 style="margin-top:6px;">${safe(m.name)}</h3>
          ${m.barcode ? `<small style="color:var(--muted);font-family:monospace;">#${safe(m.barcode)}</small>` : ''}
          ${m.desc ? `<p>${safe(m.desc)}</p>` : ''}
        </div>
        <div>
          <div class="price" style="margin-bottom:6px;">${money(m.price)} <small style="font-weight:400;color:var(--muted);">/${safe(m.unit || 'pcs')}</small></div>
          <button class="primary full addCart" type="button" data-id="${safe(m.id)}">+ Tambah</button>
        </div>
      </article>
    `;
  }).join('') : '<div style="grid-column:1/-1;"><p class="hint">Barang tidak ditemukan atau stok habis.</p></div>';

  document.querySelectorAll('.addCart').forEach(b => b.onclick = () => addToCartById(b.dataset.id));
  renderCart();
}

function getNetTotal() {
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const disc = Math.max(0, Number($('discountInput').value) || 0);
  return Math.max(0, subtotal - disc);
}

function updatePaymentCalc() {
  const total = getNetTotal();
  $('cartTotal').textContent = money(total);
  const method = $('payMethod').value;
  $('cashInputWrap').classList.toggle('hidden', method !== 'Tunai');
  $('quickCashBtns').classList.toggle('hidden', method !== 'Tunai');

  if (method !== 'Tunai') {
    $('changeAmount').textContent = 'Rp 0 (Non-Tunai)';
    $('changeAmount').className = 'change-ok';
    return;
  }

  const paid = Number($('cashReceived').value) || 0;
  const diff = paid - total;
  if (paid === 0 && total > 0) {
    $('changeAmount').textContent = 'Belum diisi';
    $('changeAmount').className = 'change-kurang';
  } else if (diff < 0) {
    $('changeAmount').textContent = `Kurang ${money(Math.abs(diff))}`;
    $('changeAmount').className = 'change-kurang';
  } else {
    $('changeAmount').textContent = money(diff);
    $('changeAmount').className = 'change-ok';
  }
}

$('discountInput').addEventListener('input', updatePaymentCalc);
$('cashReceived').addEventListener('input', updatePaymentCalc);
$('payMethod').addEventListener('change', updatePaymentCalc);

document.querySelectorAll('#quickCashBtns button').forEach(btn => {
  btn.onclick = () => {
    const val = btn.dataset.cash;
    $('cashReceived').value = val === 'exact' ? getNetTotal() : Number(val);
    updatePaymentCalc();
  };
});

$('clearCartBtn').onclick = () => {
  cart = [];
  $('discountInput').value = 0;
  $('cashReceived').value = '';
  renderCart();
  toast('Keranjang dikosongkan');
};

function renderCart() {
  const c = $('cartItems');
  c.innerHTML = cart.length ? cart.map(i => `
    <div class="cart-row">
      <div class="grow">
        <b>${safe(i.name)}</b><br>
        <small class="muted">${money(i.price)} × ${i.qty} = <b>${money(i.price * i.qty)}</b></small>
      </div>
      <button class="qty-btn minus" type="button" data-id="${safe(i.id)}">−</button>
      <b>${i.qty}</b>
      <button class="qty-btn plus" type="button" data-id="${safe(i.id)}">+</button>
      <button class="danger remove" type="button" style="padding:4px 8px;" data-id="${safe(i.id)}">×</button>
    </div>
  `).join('') : '<p class="hint">Keranjang kasir masih kosong.</p>';

  c.querySelectorAll('.minus').forEach(b => b.onclick = () => {
    const x = cart.find(i => i.id === b.dataset.id);
    if (!x) return;
    if (x.qty > 1) x.qty--;
    else cart = cart.filter(i => i.id !== x.id);
    renderCart();
  });
  c.querySelectorAll('.plus').forEach(b => b.onclick = () => addToCartById(b.dataset.id));
  c.querySelectorAll('.remove').forEach(b => b.onclick = () => {
    cart = cart.filter(i => i.id !== b.dataset.id);
    renderCart();
  });

  updatePaymentCalc();
}

function formatReceiptText(order) {
  const s = getShop();
  const lines = [
    `================================`,
    `      ${(s.name || 'KASIRKU MINIMART').toUpperCase()}`,
    s.address ? `  ${s.address}` : null,
    `================================`,
    `No. Struk : #${order.invoice || order.id.slice(-6)}`,
    `Tanggal   : ${new Date(order.created).toLocaleString('id-ID')}`,
    `Pelanggan : ${order.name || 'Umum'}`,
    `Bayar     : ${order.payMethod || 'Tunai'}`,
    `--------------------------------`,
    ...order.items.map(i => `${i.name}
  ${i.qty} x ${money(i.price)} = ${money(i.price * i.qty)}`),
    `--------------------------------`,
    `Subtotal  : ${money(order.subtotal ?? order.total)}`,
    order.discount > 0 ? `Diskon    : -${money(order.discount)}` : null,
    `TOTAL     : ${money(order.total)}`,
    order.payMethod === 'Tunai' ? `Tunai     : ${money(order.cashPaid ?? order.total)}` : null,
    order.payMethod === 'Tunai' ? `Kembali   : ${money(order.change ?? 0)}` : null,
    `================================`,
    `  ${s.footer || 'Terima kasih telah berbelanja!'}`,
    `================================`
  ].filter(Boolean);
  return lines.join('
');
}

function showReceiptModal(order) {
  currentReceiptOrder = order;
  $('receiptPrintArea').textContent = formatReceiptText(order);
  $('receiptModal').classList.remove('hidden');
}

$('closeReceiptBtn').onclick = () => $('receiptModal').classList.add('hidden');
$('printReceiptBtn').onclick = () => window.print();
$('waReceiptBtn').onclick = () => {
  if (!currentReceiptOrder) return;
  const phone = (currentReceiptOrder.phone || '').replace(/[^0-9]/g, '');
  const formattedPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
  const text = encodeURIComponent(formatReceiptText(currentReceiptOrder));
  const url = formattedPhone ? `https://wa.me/${formattedPhone}?text=${text}` : `https://wa.me/?text=${text}`;
  window.open(url, '_blank');
};

$('submitOrder').onclick = () => {
  if (!cart.length) return toast('Keranjang masih kosong');
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = Math.max(0, Number($('discountInput').value) || 0);
  const total = Math.max(0, subtotal - discount);
  const payMethod = $('payMethod').value;
  const cashPaid = payMethod === 'Tunai' ? (Number($('cashReceived').value) || total) : total;

  if (payMethod === 'Tunai' && $('cashReceived').value !== '' && cashPaid < total) {
    return toast('Uang tunai yang diterima kurang dari total belanja');
  }

  // Kurangi stok otomatis
  const menus = getMenu();
  for (const item of cart) {
    const prod = menus.find(m => m.id === item.id);
    if (prod && prod.stock !== null && prod.stock !== undefined) {
      prod.stock = Math.max(0, Number(prod.stock) - item.qty);
    }
  }
  setMenu(menus);

  const totalCost = cart.reduce((s, i) => s + (Number(i.cost) || 0) * i.qty, 0);
  const now = Date.now();
  const order = {
    id: now.toString(),
    invoice: 'KM-' + now.toString().slice(-6),
    name: $('customerName').value.trim() || 'Umum',
    phone: $('customerPhone').value.trim(),
    payMethod,
    subtotal,
    discount,
    total,
    profit: Math.max(0, total - totalCost),
    cashPaid,
    change: Math.max(0, cashPaid - total),
    items: cart.map(i => ({ ...i })),
    status: 'Lunas',
    created: new Date().toISOString()
  };

  const orders = getOrders();
  orders.unshift(order);
  setOrders(orders);

  cart = [];
  $('discountInput').value = 0;
  $('cashReceived').value = '';
  $('customerName').value = '';
  $('customerPhone').value = '';
  renderPublic();
  showReceiptModal(order);
  toast('Transaksi berhasil disimpan!');
};

function renderPublicOrders() {
  const orders = getOrders();
  $('publicOrdersList').innerHTML = orders.length ? orders.map(o => `
    <div class="order-row">
      <div class="grow">
        <b>#${safe(o.invoice || o.id.slice(-6))} • ${safe(o.name || 'Umum')}</b> <span class="badge-cat">${safe(o.payMethod || 'Tunai')}</span>
        <div class="muted">${new Date(o.created).toLocaleString('id-ID')}</div>
        <div>${safe(o.items.map(i => `${i.name} (${i.qty}x)`).join(', '))}</div>
        <div><b>Total: ${money(o.total)}</b></div>
      </div>
      <button class="outline view-receipt" type="button" data-id="${safe(o.id)}">🧾 Lihat Struk</button>
    </div>
  `).join('') : '<p class="hint">Belum ada riwayat transaksi.</p>';

  document.querySelectorAll('.view-receipt').forEach(btn => {
    btn.onclick = () => {
      const ord = getOrders().find(x => x.id === btn.dataset.id);
      if (ord) showReceiptModal(ord);
    };
  });
}

$('unlockOwner').onclick = () => {
  if ($('ownerPin').value === read('km_pin', read('hd_pin', '1234'))) {
    ownerUnlocked = true;
    $('ownerLock').classList.add('hidden');
    $('ownerContent').classList.remove('hidden');
    $('ownerPin').value = '';
    renderOwner();
    toast('Berhasil masuk Mode Admin');
  } else {
    toast('PIN salah');
  }
};

$('adminSearch').addEventListener('input', renderOwner);

function renderOwner() {
  if (!ownerUnlocked) {
    $('ownerLock').classList.remove('hidden');
    $('ownerContent').classList.add('hidden');
    return;
  }

  const allMenu = getMenu();
  const q = ($('adminSearch').value || '').trim().toLowerCase();
  const filtered = allMenu.filter(m => !q || m.name.toLowerCase().includes(q) || (m.barcode || '').toLowerCase().includes(q));

  $('ownerMenuList').innerHTML = filtered.length ? filtered.map(m => {
    const hasStock = m.stock !== null && m.stock !== undefined;
    return `
      <div class="admin-row">
        <div class="grow">
          <b>${safe(m.name)}</b> <span class="badge-cat">${safe(m.category || 'Umum')}</span>
          ${m.barcode ? `<small style="font-family:monospace;color:var(--muted);">[#${safe(m.barcode)}]</small>` : ''}<br>
          <small class="muted">Modal: ${money(m.cost || 0)} • Jual: <b>${money(m.price)}</b>/${safe(m.unit || 'pcs')} • Stok: <b>${hasStock ? m.stock : '∞'}</b> • ${m.available === false ? 'Nonaktif' : 'Aktif'}</small>
        </div>
        <div class="btn-row" style="margin-top:0;">
          <button class="outline restock" type="button" data-id="${safe(m.id)}">+Stok</button>
          <button class="outline edit" type="button" data-id="${safe(m.id)}">Edit</button>
          <button class="outline toggle" type="button" data-id="${safe(m.id)}">${m.available === false ? 'Aktifkan' : 'Nonaktifkan'}</button>
          <button class="danger del" type="button" data-id="${safe(m.id)}">Hapus</button>
        </div>
      </div>
    `;
  }).join('') : '<p class="hint">Barang belum tersedia.</p>';

  document.querySelectorAll('.restock').forEach(b => b.onclick = () => {
    const ms = getMenu();
    const m = ms.find(x => x.id === b.dataset.id);
    if (!m) return;
    const add = prompt(`Tambah jumlah stok untuk "${m.name}" (Stok saat ini: ${m.stock ?? 0}):`, '10');
    if (add === null) return;
    const num = Number(add);
    if (isNaN(num)) return toast('Masukkan angka yang valid');
    m.stock = Math.max(0, (Number(m.stock) || 0) + num);
    setMenu(ms);
    renderOwner();
    renderPublic();
    toast(`Stok ${m.name} diperbarui menjadi ${m.stock}`);
  });

  document.querySelectorAll('.edit').forEach(b => b.onclick = () => editMenu(b.dataset.id));
  document.querySelectorAll('.toggle').forEach(b => b.onclick = () => {
    const ms = getMenu();
    const m = ms.find(x => x.id === b.dataset.id);
    m.available = m.available === false;
    setMenu(ms);
    renderOwner();
    renderPublic();
  });
  document.querySelectorAll('.del').forEach(b => b.onclick = () => {
    if (confirm('Hapus barang ini dari daftar?')) {
      setMenu(getMenu().filter(x => x.id !== b.dataset.id));
      renderOwner();
      renderPublic();
    }
  });

  renderOrders();

  const today = new Date().toISOString().slice(0, 10);
  const od = getOrders().filter(o => (o.created || '').slice(0, 10) === today);
  const lowCount = allMenu.filter(m => m.stock !== null && m.stock !== undefined && m.stock <= 5).length;

  $('statOrders').textContent = od.length;
  $('statSales').textContent = money(od.reduce((s, o) => s + (Number(o.total) || 0), 0));
  $('statProfit').textContent = money(od.reduce((s, o) => s + (Number(o.profit) || 0), 0));
  $('statLowStock').textContent = lowCount;
}

function renderOrders() {
  const orders = getOrders();
  $('ordersList').innerHTML = orders.length ? orders.map(o => `
    <div class="order-row">
      <div class="grow">
        <b>#${safe(o.invoice || o.id.slice(-6))} • ${safe(o.name || 'Umum')}</b> <span class="badge-cat">${safe(o.payMethod || 'Tunai')}</span>
        <div>${safe(o.items.map(i => `${i.name} x${i.qty}`).join(', '))}</div>
        <small class="muted">${new Date(o.created).toLocaleString('id-ID')}</small>
        <div><b>Total: ${money(o.total)}</b> (Laba: ${money(o.profit || 0)})</div>
      </div>
      <div class="btn-row" style="margin-top:0;">
        <button class="outline admin-receipt" type="button" data-id="${safe(o.id)}">Struk</button>
        <button class="danger orderDel" type="button" data-id="${safe(o.id)}">Hapus</button>
      </div>
    </div>
  `).join('') : '<p class="hint">Belum ada transaksi tercatat.</p>';

  document.querySelectorAll('.admin-receipt').forEach(b => b.onclick = () => {
    const ord = getOrders().find(x => x.id === b.dataset.id);
    if (ord) showReceiptModal(ord);
  });
  document.querySelectorAll('.orderDel').forEach(b => b.onclick = () => {
    if (confirm('Hapus riwayat transaksi ini?')) {
      setOrders(getOrders().filter(o => o.id !== b.dataset.id));
      renderOwner();
    }
  });
}

function resetMenuForm() {
  $('editMenuId').value = '';
  $('menuBarcode').value = '';
  $('menuCategory').value = 'Sembako';
  $('menuName').value = '';
  $('menuUnit').value = 'pcs';
  $('menuCost').value = '';
  $('menuPrice').value = '';
  $('menuStock').value = '';
  $('menuDesc').value = '';
  $('cancelEdit').classList.add('hidden');
  $('saveMenu').textContent = '💾 Simpan Barang';
}

function editMenu(id) {
  const m = getMenu().find(x => x.id === id);
  if (!m) return;
  $('editMenuId').value = id;
  $('menuBarcode').value = m.barcode || '';
  $('menuCategory').value = m.category || 'Sembako';
  $('menuName').value = m.name;
  $('menuUnit').value = m.unit || 'pcs';
  $('menuCost').value = m.cost || '';
  $('menuPrice').value = m.price;
  $('menuStock').value = m.stock ?? '';
  $('menuDesc').value = m.desc || '';
  $('cancelEdit').classList.remove('hidden');
  $('saveMenu').textContent = 'Update Barang';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('cancelEdit').onclick = resetMenuForm;

$('saveMenu').onclick = () => {
  const name = $('menuName').value.trim();
  const price = Number($('menuPrice').value);
  if (!name || price <= 0) return toast('Isi nama barang dan harga jual yang benar');

  const barcode = $('menuBarcode').value.trim();
  const category = $('menuCategory').value;
  const unit = $('menuUnit').value.trim() || 'pcs';
  const cost = Number($('menuCost').value) || 0;
  const stockVal = $('menuStock').value;
  const stock = stockVal === '' ? null : Number(stockVal);
  const desc = $('menuDesc').value.trim();

  const menus = getMenu();
  const id = $('editMenuId').value;
  if (id) {
    const m = menus.find(x => x.id === id);
    if (m) Object.assign(m, { barcode, category, name, unit, cost, price, stock, desc });
  } else {
    menus.unshift({ id: 'km-' + Date.now(), barcode, category, name, unit, cost, price, stock, desc, available: true });
  }

  setMenu(menus);
  resetMenuForm();
  renderOwner();
  renderPublic();
  toast('Data barang tersimpan');
};

$('saveShopSettings').onclick = () => {
  const s = {
    name: $('shopNameInput').value.trim() || 'KasirKu Minimart',
    address: $('shopAddressInput').value.trim(),
    footer: $('receiptFooterInput').value.trim() || 'Terima kasih telah berbelanja!'
  };
  setShop(s);
  renderShopBranding();
  toast('Identitas minimart disimpan');
};

$('changePin').onclick = () => {
  const p = $('newPin').value.trim();
  if (p.length < 4) return toast('PIN minimal 4 digit');
  write('km_pin', p);
  $('newPin').value = '';
  toast('PIN admin berhasil diubah');
};

$('seedSampleBtn').onclick = () => {
  if (confirm('Tambahkan contoh daftar produk minimart (beras, minyak, gula, minuman, dll)?')) {
    const cur = getMenu();
    const existingIds = new Set(cur.map(x => x.id));
    const added = DEFAULT_PRODUCTS.filter(x => !existingIds.has(x.id));
    setMenu([...cur, ...added]);
    renderOwner();
    renderPublic();
    toast(`${added.length} contoh produk minimart ditambahkan`);
  }
};

$('exportData').onclick = () => {
  const data = { shop: getShop(), products: getMenu(), orders: getOrders(), exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'kasirku-minimart-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
};

$('clearData').onclick = () => {
  if (confirm('Hapus seluruh data barang dan transaksi dari perangkat ini?')) {
    localStorage.removeItem('km_products');
    localStorage.removeItem('km_orders');
    cart = [];
    renderOwner();
    renderPublic();
    toast('Seluruh data berhasil direset');
  }
};

renderShopBranding();
renderPublic();
