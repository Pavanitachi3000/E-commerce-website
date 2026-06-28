// STATE
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let currentUser = null;
let currentPage = 1;
let currentCategory = '';
let currentSearch = '';
let currentSort = '';
let dropdownOpen = false;
let searchTimeout;

// INIT
document.addEventListener('DOMContentLoaded', async () => {
  await fetchUser();
  await loadCategories();
  await loadProducts();
  renderCart();
  renderAuthArea();
});

// API HELPER
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  return res.json();
}

// PAGES
function showPage(name, data) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  window.scrollTo(0, 0);
  if (name === 'product' && data) renderProductDetail(data);
  if (name === 'orders') loadOrders();
  if (name === 'auth') renderAuthForm(data || 'login');
}

// PRODUCTS
async function loadProducts(page) {
  if (!page) page = 1;
  currentPage = page;
  const grid = document.getElementById('productGrid');
  grid.innerHTML = [0,1,2,3,4,5,6,7].map(() =>
    '<div class="product-card"><div class="skeleton" style="height:220px"></div><div class="product-body"><div class="skeleton" style="height:12px;width:60%;margin-bottom:8px"></div><div class="skeleton" style="height:16px;margin-bottom:6px"></div><div class="skeleton" style="height:12px;width:80%"></div></div></div>'
  ).join('');

  const params = new URLSearchParams({ page: page, limit: 12 });
  if (currentCategory) params.set('category', currentCategory);
  if (currentSearch) params.set('search', currentSearch);
  const data = await api('/api/products?' + params.toString());
  let products = data.products || [];

  if (currentSort === 'price_asc') products.sort(function(a,b){ return a.price - b.price; });
  if (currentSort === 'price_desc') products.sort(function(a,b){ return b.price - a.price; });
  if (currentSort === 'name') products.sort(function(a,b){ return a.name.localeCompare(b.name); });

  if (products.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text3)">No products found.</div>';
  } else {
    grid.innerHTML = products.map(function(p) { return productCard(p); }).join('');
  }
  renderPagination(data.pages, page);
}

function productCard(p) {
  var imgSrc = p.image || 'https://via.placeholder.com/400x300';
  var addBtn = p.stock > 0
    ? '<button class="btn-add" onclick="event.stopPropagation();addToCartById(' + p.id + ')">Add to Cart</button>'
    : '<span class="out-of-stock">Out of Stock</span>';
  return '<div class="product-card" onclick="openProduct(' + p.id + ')">' +
    '<img class="product-img" src="' + imgSrc + '" alt="' + p.name + '" loading="lazy">' +
    '<div class="product-body">' +
    '<div class="product-cat">' + (p.category || 'General') + '</div>' +
    '<div class="product-name">' + p.name + '</div>' +
    '<div class="product-desc">' + (p.description || '') + '</div>' +
    '<div class="product-footer"><span class="product-price">$' + p.price.toFixed(2) + '</span>' + addBtn + '</div>' +
    '</div></div>';
}

var productCache = {};

async function openProduct(id) {
  if (!productCache[id]) {
    productCache[id] = await api('/api/products/' + id);
  }
  showPage('product', productCache[id]);
}

async function addToCartById(id) {
  if (!productCache[id]) {
    productCache[id] = await api('/api/products/' + id);
  }
  addToCart(productCache[id]);
}

function renderProductDetail(p) {
  var stockHtml = p.stock > 0
    ? '<div class="stock-info">&#10003; In Stock (' + p.stock + ' available)</div>'
    : '<div class="stock-info" style="color:var(--red);border-color:rgba(239,68,68,0.25);background:rgba(239,68,68,0.1)">&#10007; Out of Stock</div>';
  var actionsHtml = p.stock > 0 ? '<div class="detail-actions"><div class="qty-control"><button onclick="detailQty(-1)">&#8722;</button><span id="detailQty">1</span><button onclick="detailQty(1)">+</button></div><button class="btn-primary" onclick="addToCartDetail(' + p.id + ')">Add to Cart</button></div>' : '';
  document.getElementById('productDetail').innerHTML =
    '<div class="product-detail">' +
    '<button class="back-btn" onclick="showPage(\'home\')"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg> Back to Products</button>' +
    '<div class="detail-grid">' +
    '<img class="detail-img" src="' + (p.image || 'https://via.placeholder.com/500') + '" alt="' + p.name + '">' +
    '<div><div class="detail-cat">' + (p.category || 'General') + '</div>' +
    '<h1 class="detail-name">' + p.name + '</h1>' +
    '<div class="detail-price">$' + p.price.toFixed(2) + '</div>' +
    '<p class="detail-desc">' + (p.description || '') + '</p>' +
    stockHtml + actionsHtml +
    '</div></div></div>';
}

function detailQty(delta) {
  var el = document.getElementById('detailQty');
  var v = Math.max(1, parseInt(el.textContent) + delta);
  el.textContent = v;
}

async function addToCartDetail(id) {
  if (!productCache[id]) productCache[id] = await api('/api/products/' + id);
  var qty = parseInt(document.getElementById('detailQty').textContent);
  for (var i = 0; i < qty; i++) addToCart(productCache[id]);
}

// CATEGORIES
async function loadCategories() {
  const categories = await api('/api/products/categories');
  const container = document.getElementById('categoryFilters');
  container.innerHTML = '<button class="cat-btn active" onclick="filterCategory(event, \'\')">All</button>' +
    categories.map(function(c) { return '<button class="cat-btn" onclick="filterCategory(event, \'' + c + '\')">' + c + '</button>'; }).join('');
}

function filterCategory(evt, cat) {
  currentCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(function(b) { b.classList.remove('active'); });
  evt.target.classList.add('active');
  loadProducts(1);
}

function handleSearch(val) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(function() { currentSearch = val; loadProducts(1); }, 350);
}

function handleSort(val) {
  currentSort = val;
  loadProducts(currentPage);
}

function renderPagination(total, current) {
  var el = document.getElementById('pagination');
  if (!total || total <= 1) { el.innerHTML = ''; return; }
  var html = '';
  for (var i = 1; i <= total; i++) {
    html += '<button class="page-btn' + (i === current ? ' active' : '') + '" onclick="loadProducts(' + i + ')">' + i + '</button>';
  }
  el.innerHTML = html;
}

// CART
function addToCart(product) {
  var existing = cart.find(function(i) { return i.id === product.id; });
  if (existing) existing.quantity++;
  else cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, quantity: 1 });
  saveCart();
  renderCart();
  showToast(product.name + ' added to cart', 'success');
}

function updateCartQty(id, delta) {
  var item = cart.find(function(i) { return i.id === id; });
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) cart = cart.filter(function(i) { return i.id !== id; });
  saveCart();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(function(i) { return i.id !== id; });
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  document.getElementById('cartCount').textContent = cart.reduce(function(s,i) { return s + i.quantity; }, 0);
}

function renderCart() {
  var count = cart.reduce(function(s,i) { return s + i.quantity; }, 0);
  document.getElementById('cartCount').textContent = count;
  var total = cart.reduce(function(s,i) { return s + i.price * i.quantity; }, 0);
  document.getElementById('cartTotal').textContent = '$' + total.toFixed(2);
  var container = document.getElementById('cartItems');
  if (!cart.length) {
    container.innerHTML = '<div class="cart-empty"><svg width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg><p>Your cart is empty</p></div>';
    return;
  }
  container.innerHTML = cart.map(function(item) {
    return '<div class="cart-item"><img src="' + (item.image || 'https://via.placeholder.com/64') + '" alt="' + item.name + '">' +
      '<div class="cart-item-info"><div class="cart-item-name">' + item.name + '</div>' +
      '<div class="cart-item-price">$' + item.price.toFixed(2) + ' each</div>' +
      '<div class="cart-item-actions"><div class="cart-qty">' +
      '<button onclick="updateCartQty(' + item.id + ',-1)">&#8722;</button>' +
      '<span>' + item.quantity + '</span>' +
      '<button onclick="updateCartQty(' + item.id + ',1)">+</button>' +
      '</div><button class="remove-btn" onclick="removeFromCart(' + item.id + ')">Remove</button></div>' +
      '</div></div>';
  }).join('');
}

function toggleCart() {
  document.getElementById('cartSidebar').classList.toggle('open');
  document.getElementById('cartOverlay').classList.toggle('open');
}

// CHECKOUT
function startCheckout() {
  if (!cart.length) { showToast('Your cart is empty', 'error'); return; }
  if (!currentUser) { toggleCart(); showPage('auth', 'login'); return; }
  toggleCart();
  var total = cart.reduce(function(s,i) { return s + i.price * i.quantity; }, 0);
  document.getElementById('checkoutTotal').textContent = '$' + total.toFixed(2);
  document.getElementById('checkoutSummary').innerHTML =
    cart.map(function(i) { return '<div class="checkout-row"><span>' + i.name + ' \xd7 ' + i.quantity + '</span><span>$' + (i.price * i.quantity).toFixed(2) + '</span></div>'; }).join('') +
    '<div class="checkout-row total"><span>Total</span><span>$' + total.toFixed(2) + '</span></div>';
  document.getElementById('checkoutModal').style.display = 'flex';
}

function closeCheckout() {
  document.getElementById('checkoutModal').style.display = 'none';
}

async function placeOrder() {
  var address = document.getElementById('shippingAddress').value.trim();
  var errEl = document.getElementById('checkoutError');
  if (!address) { errEl.textContent = 'Please enter a shipping address'; errEl.style.display = 'block'; return; }
  errEl.style.display = 'none';
  var items = cart.map(function(i) { return { id: i.id, quantity: i.quantity }; });
  var data = await api('/api/orders', { method: 'POST', body: { items: items, shipping_address: address } });
  if (data.error) { errEl.textContent = data.error; errEl.style.display = 'block'; return; }
  cart = [];
  saveCart();
  renderCart();
  closeCheckout();
  showToast('Order placed! \uD83C\uDF89', 'success');
  showPage('orders');
}

// AUTH
async function fetchUser() {
  var data = await api('/api/auth/me');
  currentUser = data.user;
  renderAuthArea();
}

function renderAuthArea() {
  var el = document.getElementById('authArea');
  if (currentUser) {
    el.innerHTML = '<div class="user-menu"><button class="user-btn" onclick="toggleDropdown()">&#128100; ' + currentUser.name.split(' ')[0] +
      '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<div class="dropdown" id="userDropdown" style="display:none">' +
      '<button class="dropdown-item" onclick="closeDropdown();showPage(\'orders\')">My Orders</button>' +
      '<button class="dropdown-item" onclick="logout()" style="color:var(--red)">Sign Out</button>' +
      '</div></div>';
  } else {
    el.innerHTML = '<button class="btn-outline" onclick="showPage(\'auth\',\'login\')">Sign In</button>';
  }
}

function toggleDropdown() {
  dropdownOpen = !dropdownOpen;
  var d = document.getElementById('userDropdown');
  if (d) d.style.display = dropdownOpen ? 'block' : 'none';
}

function closeDropdown() {
  dropdownOpen = false;
  var d = document.getElementById('userDropdown');
  if (d) d.style.display = 'none';
}

document.addEventListener('click', function(e) {
  if (!e.target.closest('.user-menu')) closeDropdown();
});

function switchTab(tab) {
  var tabs = document.querySelectorAll('.auth-tab');
  tabs[0].classList.toggle('active', tab === 'login');
  tabs[1].classList.toggle('active', tab === 'register');
  renderAuthForm(tab);
}

function renderAuthForm(type) {
  var el = document.getElementById('authForm');
  if (type === 'login') {
    el.innerHTML = '<div class="auth-form">' +
      '<div class="form-group"><label>Email</label><input type="email" id="loginEmail" placeholder="you@example.com"></div>' +
      '<div class="form-group"><label>Password</label><input type="password" id="loginPass" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" onkeydown="if(event.key===\'Enter\')doLogin()"></div>' +
      '<p id="loginError" class="error-msg" style="display:none"></p>' +
      '<button class="btn-primary full-width" onclick="doLogin()" style="margin-top:8px">Sign In</button>' +
      '<div class="auth-footer">No account? <a href="#" onclick="switchTab(\'register\')" style="color:var(--accent)">Create one</a></div>' +
      '</div>';
  } else {
    el.innerHTML = '<div class="auth-form">' +
      '<div class="form-group"><label>Full Name</label><input type="text" id="regName" placeholder="Jane Doe"></div>' +
      '<div class="form-group"><label>Email</label><input type="email" id="regEmail" placeholder="you@example.com"></div>' +
      '<div class="form-group"><label>Password</label><input type="password" id="regPass" placeholder="Min 6 characters" onkeydown="if(event.key===\'Enter\')doRegister()"></div>' +
      '<p id="regError" class="error-msg" style="display:none"></p>' +
      '<button class="btn-primary full-width" onclick="doRegister()" style="margin-top:8px">Create Account</button>' +
      '<div class="auth-footer">Have an account? <a href="#" onclick="switchTab(\'login\')" style="color:var(--accent)">Sign in</a></div>' +
      '</div>';
  }
}

async function doLogin() {
  var email = document.getElementById('loginEmail').value;
  var password = document.getElementById('loginPass').value;
  var errEl = document.getElementById('loginError');
  var data = await api('/api/auth/login', { method: 'POST', body: { email: email, password: password } });
  if (data.error) { errEl.textContent = data.error; errEl.style.display = 'block'; return; }
  await fetchUser();
  showPage('home');
  showToast('Welcome back, ' + data.name + '!', 'success');
}

async function doRegister() {
  var name = document.getElementById('regName').value;
  var email = document.getElementById('regEmail').value;
  var password = document.getElementById('regPass').value;
  var errEl = document.getElementById('regError');
  var data = await api('/api/auth/register', { method: 'POST', body: { name: name, email: email, password: password } });
  if (data.error) { errEl.textContent = data.error; errEl.style.display = 'block'; return; }
  await fetchUser();
  showPage('home');
  showToast('Welcome, ' + data.name + '!', 'success');
}

async function logout() {
  await api('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  renderAuthArea();
  showPage('home');
  showToast('Signed out successfully', 'success');
}

// ORDERS
async function loadOrders() {
  if (!currentUser) { showPage('auth', 'login'); return; }
  var el = document.getElementById('ordersList');
  el.innerHTML = '<div style="color:var(--text2);padding:20px 0">Loading orders...</div>';
  var orders = await api('/api/orders/my');
  if (!Array.isArray(orders) || !orders.length) {
    el.innerHTML = '<div style="color:var(--text3);padding:40px 0;text-align:center">No orders yet. Start shopping!</div>';
    return;
  }
  el.innerHTML = orders.map(function(o) {
    var itemsHtml = o.items.map(function(i) {
      return '<div class="order-item-row"><img src="' + (i.image || 'https://via.placeholder.com/44') + '" alt="' + i.name + '"><span>' + i.name + '</span><strong>\xd7 ' + i.quantity + ' \u2014 $' + (i.price * i.quantity).toFixed(2) + '</strong></div>';
    }).join('');
    return '<div class="order-card">' +
      '<div class="order-header"><div><div class="order-id">Order #' + o.id + '</div><div class="order-date">' + new Date(o.created_at).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' }) + '</div></div>' +
      '<span class="status-badge status-' + o.status + '">' + o.status + '</span></div>' +
      '<div class="order-items-list">' + itemsHtml + '</div>' +
      '<div class="order-total-row"><span>Order Total</span><strong>$' + o.total.toFixed(2) + '</strong></div>' +
      '</div>';
  }).join('');
}

// TOAST
var toastTimer;
function showToast(msg, type) {
  if (!type) type = 'success';
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { t.classList.remove('show'); }, 3000);
}
