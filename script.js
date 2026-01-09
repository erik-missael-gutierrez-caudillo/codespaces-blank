/* ===========================
   RENTE CONFORT - MAIN LOGIC
   =========================== */

/* 1. CONFIG & UTILS */
const LOCALE = 'es-MX';
const CURRENCY = 'MXN';

const formatMoney = (n) => new Intl.NumberFormat(LOCALE).format(Number(n || 0));
const escapeJs = (s) => ('' + s).replace(/'/g, "\\'").replace(/\n/g, ' ');
const debounce = (fn, delay = 200) => {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
};

/* Estado Global del Chat */
let chatState = {
  step: "IDLE",
  name: "",
  type: "",
  leadScore: 0,
  context: {}, // Almacena fecha, dirección, paquete seleccionado
  attempts: 0
};

/* Configuración de Scoring y Keywords */
const SCORING = {
  high: ["presupuesto", "precio", "cotizar", "cotización", "carrito", "rentar", "renta", "reservar", "pagar", "pago", "apartar", "agendar", "disponibilidad", "fechas", "quiero cotizar", "cotizar por whatsapp"],
  location: ["ubicación", "ubicacion", "domicilio", "donde", "dirección", "direccion", "mapa", "lugar", "sitio", "zona", "calle", "colonia"],
  browse: ["ver", "mirar", "fotos", "galería", "catálogo", "catalogo", "paquetes", "colección", "coleccion"]
};
const PACKAGE_DISCOUNT = 0.10;
const GIBBERISH_KEY_SEQ = ['qwer', 'wert', 'asdf', 'sdfg', 'zxcv', 'xcvb', 'hjkl', 'yuiop', 'zxcvbn'];
const MAX_INVALID_ATTEMPTS = 2;
const LEAD_AGGRESSIVE_THRESHOLD = 50;

/* ===========================
   2. DATA: INVENTORY & PACKAGES
   =========================== */
const inventoryPaquetes = [
  { id: 101, name: "Carpa Estructural 12x24m", img: "bx-building" },
  { id: 102, name: "Carpa 6x18 Luxury", img: "bx-window" },
  { id: 103, name: "Carpa 6x12 Luxury", img: "bx-building" },
  { id: 104, name: "Carpa Eventos 4x8", img: "bx-store-alt" },
  { id: 105, name: "Carpa Premium 4x4", img: "bx-building-house" },
  { id: 106, name: "Sombrilla Gigante 3m", img: "bx-sun" },
  { id: 201, name: "Silla Crossback", img: "bx-chair" },
  { id: 202, name: "Mesa Parota (12px)", img: "bx-table" },
  { id: 203, name: "Sala Lounge Velvet", img: "bx-sofa" },
  { id: 204, name: "Mesa Parota (8px)", img: "bx-square" },
  { id: 205, name: "Mesa Redonda (10px)", img: "bx-circle" },
  { id: 206, name: "Mesa Rectangular (10px)", img: "bx-rectangle" },
  { id: 207, name: "Mesa Tablón Pro", img: "bx-minus" },
  { id: 208, name: "Silla Tiffany", img: "bx-chair" },
  { id: 209, name: "Silla Plegable", img: "bx-chair" },
  { id: 210, name: "Silla Phoenix", img: "bx-star" },
  { id: 301, name: "Mantel Terciopelo", img: "bx-layer" },
  { id: 302, name: "Servilleta Lino", img: "bx-bookmark" },
  { id: 303, name: "Loza Vajilla Premium", img: "bx-restaurant" },
  { id: 304, name: "Loza Vajilla Básica", img: "bx-restaurant" },
  { id: 305, name: "Copa Vidrio", img: "bx-wine" },
  { id: 306, name: "Copa Cristal", img: "bx-wine" },
  { id: 307, name: "Cubiertos Gold", img: "bx-knife" },
  { id: 308, name: "Cubiertos Silver", img: "bx-knife" },
  { id: 309, name: "Mantelería Gold", img: "bx-layer" },
  { id: 310, name: "Mantelería Básica", img: "bx-layer" },
  { id: 401, name: "Pista Baile Charol", img: "bx-grid-alt" },
  { id: 402, name: "Iluminación Arq.", img: "bx-bulb" },
  { id: 403, name: "Calentador Ambiental", img: "bx-flame" },
  { id: 404, name: "Hielera Grande", img: "bx-fridge" }
];

const paquetes = [
  { id: 1, titulo: "Boda Imperial", categoria: "grand", pax: "150 personas", precio: 18500, desc: "El lujo máximo. Carpa estructural gigante, pista de charol y vajilla gold.", items: [101, 201, 202, 303, 306, 307, 301, 401, 402] },
  { id: 2, titulo: "Gala Corporativa", categoria: "grand", pax: "100 personas", precio: 12800, desc: "Ideal para cenas de fin de año. Elegancia sobria con sillas Tiffany y mantelería fina.", items: [102, 208, 205, 303, 308, 309, 402] },
  { id: 3, titulo: "Cóctel Sunset", categoria: "medium", pax: "60 personas", precio: 6500, desc: "Ambiente relajado semi-cubierto con salas lounge y mesas altas.", items: [103, 203, 207, 305, 310, 403, 404] },
  { id: 4, titulo: "Cena Toscana", categoria: "medium", pax: "50 personas", precio: 7200, desc: "Estilo rústico elegante. Mesas de parota sin mantel y luces cálidas.", items: [103, 201, 202, 306, 307, 302, 402] },
  { id: 5, titulo: "Petit Comité", categoria: "boutique", pax: "Menos de 30 personas", precio: 3900, desc: "Exclusividad íntima. Sillas Phoenix transparentes y detalles premium.", items: [105, 210, 204, 303, 306, 307, 404] }
];

const inventory = [
  { id: 101, name: "Carpa Estructural 12x24m", colors: "Blanco, Transparente", includes: "Ventanales, alumbrado básico, instalación", price: 1500, category: "Carpas", img: "bx-building" },
  { id: 102, name: "Carpa 6x18 Luxury", colors: "Blanco, Transparente", includes: "Ventanales, cielo falso, iluminación LED", price: 1200, category: "Carpas", img: "bx-window" },
  { id: 103, name: "Carpa 6x12 Luxury", colors: "Blanco, Crema", includes: "Ventanales y alumbrado decorativo", price: 900, category: "Carpas", img: "bx-building" },
  { id: 104, name: "Carpa Eventos 4x8", colors: "Blanco, Crema", includes: "Paredes laterales removibles", price: 550.0, category: "Carpas", img: "bx-store-alt" },
  { id: 105, name: "Carpa Premium 4x4", colors: "Blanco, Crema", includes: "Estructura reforzada", price: 400.0, category: "Carpas", img: "bx-building-house" },
  { id: 106, name: "Sombrilla Gigante 3m", colors: "Beige, Blanco", includes: "Base de concreto", price: 150.0, category: "Carpas", img: "bx-sun" },
  { id: 201, name: "Silla Crossback", colors: "Madera Natural, Nogal", includes: "Cojín de lino", price: 35, category: "Mobiliario", img: "bx-chair" },
  { id: 202, name: "Mesa Parota (12px)", colors: "Madera Natural", includes: "Base de herrería", price: 550, category: "Mobiliario", img: "bx-table" },
  { id: 203, name: "Sala Lounge Velvet", colors: "Azul, Gris, Rosa", includes: "1 Sillón doble, 2 individuales, 1 mesa centro", price: 1200, category: "Mobiliario", img: "bx-sofa" },
  { id: 204, name: "Mesa Parota (8px)", colors: "Madera", includes: "Acabado en barniz mate", price: 200, category: "Mobiliario", img: "bx-square" },
  { id: 205, name: "Mesa Redonda (10px)", colors: "Madera/Fibra", includes: "Estructura plegable", price: 65, category: "Mobiliario", img: "bx-circle" },
  { id: 206, name: "Mesa Rectangular (10px)", colors: "Blanco", includes: "Estructura reforzada", price: 80, category: "Mobiliario", img: "bx-rectangle" },
  { id: 207, name: "Mesa Tablón Pro", colors: "Gris", includes: "Superficie de plástico de alta densidad", price: 60.0, category: "Mobiliario", img: "bx-minus" },
  { id: 208, name: "Silla Tiffany", colors: "Blanco, Dorado, Plata", includes: "Cojín de vinil", price: 35, category: "Mobiliario", img: "bx-chair" },
  { id: 209, name: "Silla Plegable", colors: "Negro, Blanco", includes: "Estructura metálica", price: 15.0, category: "Mobiliario", img: "bx-chair" },
  { id: 210, name: "Silla Phoenix", colors: "Transparente", includes: "Cojín blanco", price: 45.0, category: "Mobiliario", img: "bx-star" },
  { id: 301, name: "Mantel Terciopelo", colors: "Vino, Azul Petróleo, Esmeralda", includes: "Planchado industrial", price: 180, category: "Mantelería", img: "bx-layer" },
  { id: 302, name: "Servilleta Lino", colors: "Varios colores", includes: "Arillo decorativo", price: 12, category: "Mantelería", img: "bx-bookmark" },
  { id: 303, name: "Loza Vajilla Premium", colors: "Blanco con filo dorado", includes: "Plato base, plato fuerte, plato postre", price: 18.0, category: "Servicio", img: "bx-restaurant" },
  { id: 304, name: "Loza Vajilla Básica", colors: "Blanco Puro", includes: "Plato fuerte y plato postre", price: 12.0, category: "Servicio", img: "bx-restaurant" },
  { id: 305, name: "Copa Vidrio", colors: "Transparente", includes: "Agua o Vino", price: 3.0, category: "Servicio", img: "bx-wine" },
  { id: 306, name: "Copa Cristal", colors: "Transparente", includes: "Copa alta de cristal fino", price: 5.0, category: "Servicio", img: "bx-wine" },
  { id: 307, name: "Cubiertos Gold", colors: "Dorado", includes: "Tenedor, Cuchillo, Cuchara postre", price: 22.0, category: "Servicio", img: "bx-knife" },
  { id: 308, name: "Cubiertos Silver", colors: "Plata", includes: "Acero inoxidable 18/10", price: 12.0, category: "Servicio", img: "bx-knife" },
  { id: 309, name: "Mantelería Gold", colors: "Dorado, Champaña", includes: "Camino de mesa y servilletas", price: 180, category: "Mantelería", img: "bx-layer" },
  { id: 310, name: "Mantelería Básica", colors: "Blanco, Negro", includes: "Mantel redondo o rectangular", price: 60, category: "Mantelería", img: "bx-layer" },
  { id: 401, name: "Pista Baile Charol", colors: "Negro, Blanco", includes: "Instalación y nivelación", price: 300, category: "Extras", img: "bx-grid-alt" },
  { id: 402, name: "Iluminación Arq.", colors: "RGB (Multicolor)", includes: "10 Lámparas LED y cableado", price: 1200, category: "Extras", img: "bx-bulb" },
  { id: 403, name: "Calentador Ambiental", colors: "Acero", includes: "Tanque de gas (5 horas)", price: 450, category: "Extras", img: "bx-flame" },
  { id: 404, name: "Hielera Grande", colors: "Azul", includes: "Capacidad 100L", price: 100, category: "Extras", img: "bx-fridge" }
];

/* ===========================
   3. UI: SLIDER & VISUALS
   =========================== */
let estado = { 
  filtroActual: 'all', 
  paquetesVisibles: [...paquetes], 
  indiceActual: 0, 
  intervaloAuto: null 
};

const contenedorSlider = document.getElementById('slider-container');
const contenedorPuntos = document.getElementById('dots-container');

function iniciar() {
  renderizarPuntos();
  mostrarPaquete(0, 'init');
  iniciarAutoplay();
}

function filtrarPaquetes(filtro) {
  estado.filtroActual = filtro;
  estado.indiceActual = 0;
  estado.paquetesVisibles = filtro === 'all' ? [...paquetes] : paquetes.filter(p => p.categoria === filtro);
  
  document.querySelectorAll('.filter-btn').forEach(btn => {
      if (btn.dataset.filter === filtro) {
          btn.classList.add('active'); 
      } else {
          btn.classList.remove('active');
      }
  });

  renderizarPuntos();
  mostrarPaquete(0, 'fade');
  reiniciarAutoplay();
}

function renderizarPuntos() {
  if (!contenedorPuntos) return;
  contenedorPuntos.innerHTML = estado.paquetesVisibles.map((_, idx) => `
      <button aria-label="Ir al slide ${idx + 1}" onclick="clickPunto(${idx})"
              class="group relative w-10 h-2 transition-all duration-500 rounded-full overflow-hidden">
          <div class="absolute inset-0 bg-white/20"></div>
          <div class="absolute inset-0 bg-gold-400 transition-transform duration-700 origin-left ${idx === estado.indiceActual ? 'scale-x-100' : 'scale-x-0'}"></div>
      </button>
  `).join('');
}

function clickPunto(idx) {
  if(idx === estado.indiceActual) return;
  estado.indiceActual = idx;
  mostrarPaquete(idx, 'slide');
  renderizarPuntos();
  reiniciarAutoplay();
}

function mostrarPaquete(idx, tipoAnimacion) {
  const pkg = estado.paquetesVisibles[idx];
  if (!pkg || !contenedorSlider) return;

  const listaItems = pkg.items.map(itemId => {
      const itemData = inventoryPaquetes.find(inv => inv.id === itemId);
      return itemData ? `
          <li class="flex items-center gap-3 text-sm text-slate-200 group/item">
              <div class="w-6 h-6 flex items-center justify-center rounded-lg bg-gold-400/10 text-gold-400 group-hover/item:bg-gold-400 group-hover/item:text-royal-900 transition-colors duration-300">
                  <i class='bx ${itemData.img}'></i>
              </div>
              <span class="font-light tracking-wide">${itemData.name}</span>
          </li>` : '';
  }).join('');

  const htmlSlide = `
  <div class="slide-content w-full min-h-full lg:h-[480px] flex flex-col lg:flex-row items-center justify-center lg:justify-between p-6 md:p-12 lg:p-16 gap-8 relative overflow-hidden bg-gradient-to-br from-[#0a192f] via-[#0d1b2a] to-[#0a192f]">
      <div class="absolute top-0 right-0 w-64 h-64 bg-gold-400/10 rounded-full blur-[80px] -mr-32 -mt-32"></div>
      <div class="absolute bottom-0 left-0 w-48 h-48 bg-royal-400/20 rounded-full blur-[60px] -ml-24 -mb-24"></div>

      <div class="w-full lg:w-1/2 text-white z-10 space-y-4 md:space-y-6">
          <div class="inline-flex items-center gap-2 px-3 py-1 bg-gold-400/10 border border-gold-400/50 rounded-full">
              <i class="bx bx-group text-gold-400 text-xs"></i>
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-gold-400">Capacidad: ${pkg.pax} Personas</span>
          </div>

          <h3 class="text-3xl md:text-5xl lg:text-6xl font-serif font-bold leading-tight tracking-tight">
              ${pkg.titulo.split(' ')[0]} <span class="text-gold-400 block lg:inline">${pkg.titulo.split(' ').slice(1).join(' ')}</span>
          </h3>

          <p class="text-sm md:text-base text-slate-300 font-light italic border-l-2 border-gold-400/60 pl-4 max-w-md leading-relaxed">
              "${pkg.desc}"
          </p>

          <div class="flex flex-col sm:flex-row sm:items-center gap-6 pt-4">
              <div class="flex flex-col">
                  <span class="text-[10px] uppercase text-gold-400/70 tracking-widest font-bold">Inversión</span>
                  <div class="flex items-baseline gap-1">
                      <span class="text-3xl md:text-4xl font-bold text-white">$${formatMoney(pkg.precio)}</span>
                      <span class="text-xs text-slate-400 font-medium">MXN</span>
                  </div>
              </div>

              <button onclick="botReservePackage(${pkg.id})" 
                  class="group relative overflow-hidden bg-gold-400 text-royal-900 px-8 py-4 rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 shadow-xl shadow-gold-400/20 font-black uppercase text-[10px] tracking-widest">
                  <span class="relative z-10 flex items-center gap-2">
                      Reservar Ahora <i class="bx bx-right-arrow-alt text-lg group-hover:translate-x-1 transition-transform"></i>
                  </span>
              </button>
          </div>
      </div>

      <div class="w-full lg:w-5/12 z-10">
          <div class="bg-white/[0.03] backdrop-blur-xl p-6 md:p-8 rounded-3xl border border-white/10 shadow-2xl relative group hover:border-gold-400/40 transition-colors duration-500">
              <div class="absolute -top-3 -right-3 w-12 h-12 bg-royal-900 border border-gold-400 rounded-full flex items-center justify-center text-gold-400 shadow-lg">
                  <i class="bx bx-star text-xl"></i>
              </div>
              <h4 class="text-white font-serif text-xl mb-6 flex items-center gap-3">
                  <span class="w-8 h-px bg-gold-400/50"></span>
                  Detalles del Set
              </h4>
              <ul id="pkg-list" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 overflow-y-auto max-h-[250px] lg:max-h-none pr-2 custom-scrollbar">
                  ${listaItems}
              </ul>
          </div>
      </div>
  </div>`;

  contenedorSlider.innerHTML = htmlSlide;
  const nuevoSlide = contenedorSlider.querySelector('.slide-content');

  if (!nuevoSlide) return;

  if (tipoAnimacion === 'slide') {
      nuevoSlide.animate([
          { transform: 'translateX(30px)', opacity: 0 },
          { transform: 'translateX(0)', opacity: 1 }
      ], { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  } else if (tipoAnimacion === 'fade') {
      nuevoSlide.animate([
          { opacity: 0, transform: 'scale(0.96)' },
          { opacity: 1, transform: 'scale(1)' }
      ], { duration: 700, easing: 'ease-out' });
  }
}

function iniciarAutoplay() {
  detenerAutoplay();
  estado.intervaloAuto = setInterval(() => {
      let siguiente = (estado.indiceActual + 1) % estado.paquetesVisibles.length;
      clickPunto(siguiente);
  }, 8000);
}

function detenerAutoplay() { if (estado.intervaloAuto) clearInterval(estado.intervaloAuto); }
function reiniciarAutoplay() { detenerAutoplay(); iniciarAutoplay(); }

/* ===========================
   4. CART LOGIC
   =========================== */
let cart = loadCartFromStorage() || {};

function saveCartToStorage() { try { localStorage.setItem('rc_cart_v1', JSON.stringify(cart)); } catch (e) {} }
function loadCartFromStorage() { try { return JSON.parse(localStorage.getItem('rc_cart_v1')); } catch (e) { return null; } }

function renderProducts(filter = "all") {
  const list = document.getElementById("products-list");
  if (!list) return;
  list.innerHTML = "";
  const filtered = filter === "all" ? inventory : inventory.filter((i) => i.category === filter);
  filtered.forEach((item) => {
    const qty = cart[item.id] ? cart[item.id].qty : 0;
    list.innerHTML += `
      <div class="flex items-center justify-between p-3 border border-slate-100 rounded-lg hover:shadow-md transition bg-white animate-fade-up" role="group" aria-label="${item.name}">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-royal-900/5 rounded flex items-center justify-center text-royal-900" aria-hidden="true">
            <i class='bx ${item.img} text-xl'></i>
          </div>
          <div>
            <h4 class="text-sm font-bold text-royal-900">${item.name}</h4>
            <div class="flex flex-col lg:justify-between w-full justify-center items-center">
              <small class="text-[8px] text-slate-500 mr-auto mt-2 align-left">Colores: ${item.colors}</small>
              <small class="text-[8px] text-slate-500 mr-auto mb-2">Incluye: ${item.includes}</small>
            </div>
            <p class="text-xs text-gold-500 font-bold">$${formatMoney(item.price)} MXN</p>
          </div>
        </div>
        <div class="flex items-center">
          <button onclick="changeQty(${item.id}, -1)" class="w-9 h-9 flex items-center justify-center rounded-l border border-royal-900 bg-royal-900 text-white hover:bg-royal-800 transition-all active:scale-95"><i class='bx bx-minus'></i></button>
          <input type="text" inputmode="numeric" pattern="[0-9]*" value="${qty}" data-id="${item.id}" oninput="debouncedUpdateFromInput(event)" class="w-12 h-9 text-center border-y border-royal-900 text-royal-900 font-bold focus:outline-none bg-white text-sm qty-input">
          <button onclick="changeQty(${item.id}, 1)" class="w-9 h-9 flex items-center justify-center rounded-r border border-royal-900 bg-royal-900 text-white hover:bg-royal-800 transition-all active:scale-95"><i class='bx bx-plus'></i></button>
        </div>
      </div>`;
  });
}

const debouncedUpdateFromInput = debounce((e) => updateCartFromInput(e), 220);

function changeQty(id, delta) {
  const input = document.querySelector(`input[data-id="${id}"]`);
  if (!input) return;
  let currentVal = parseInt(input.value.replace(/[^\d]/g, '')) || 0;
  let newVal = Math.max(0, currentVal + Number(delta));
  input.value = newVal;
  updateCartFromInput({ target: input });
}

function updateCartFromInput(event) {
  const input = event.target;
  const id = parseInt(input.dataset.id, 10);
  if (isNaN(id)) return;
  input.value = ('' + input.value).replace(/[^\d]/g, '');
  let qty = parseInt(input.value, 10);
  if (isNaN(qty) || qty < 0) qty = 0;
  
  const item = inventory.find((i) => i.id === id);
  if (item) {
    if (qty > 0) cart[id] = { ...item, qty: qty };
    else delete cart[id];
  }
  renderCart();
  saveCartToStorage();
  if (Object.keys(cart).length > 0) chatState.context.hasCart = true;
}

function renderCart() {
  const container = document.getElementById("selected-items-container");
  if (!container) return;
  let total = 0;
  let count = 0;
  let html = "";
  Object.values(cart).forEach((item) => {
    const subtotal = item.price * item.qty;
    total += subtotal;
    count += item.qty;
    html += `
      <div class="flex justify-between items-center text-sm text-white/90 border-b border-white/10 pb-2 mb-2">
        <div class="flex flex-col">
          <span class="font-medium">${item.name}</span>
          <span class="text-xs text-white/50">${item.qty} x $${formatMoney(item.price)}</span>
        </div>
        <span class="font-bold text-gold-400">$${formatMoney(subtotal)}</span>
      </div>`;
  });
  container.innerHTML = html || '<p class="text-slate-500 text-sm text-center italic py-4">Carrito vacío</p>';
  const totalDisplay = document.getElementById("total-display");
  const countLabel = document.getElementById("item-count-label");
  if (totalDisplay) totalDisplay.innerText = `$${formatMoney(total)}`;
  if (countLabel) countLabel.innerText = `${count} ${count === 1 ? "artículo" : "artículos"}`;
}

function filterProducts(cat) {
  document.querySelectorAll(".cat-btn").forEach((b) => { b.classList.remove("bg-royal-900", "text-white"); b.classList.add("bg-slate-100", "text-slate-500"); });
  const activeBtn = document.querySelector(`.cat-btn[data-cat="${cat}"]`);
  if (activeBtn) { activeBtn.classList.remove("bg-slate-100", "text-slate-500"); activeBtn.classList.add("bg-royal-900", "text-white"); }
  renderProducts(cat);
}

/* ===========================
   5. CHATBOT CORE (SANTIAGO)
   =========================== */
function toggleChat() {
  const win = document.getElementById("chat-window");
  if (!win) return;
  win.classList.toggle("hidden");
  if (!win.classList.contains("hidden") && chatState.step === "IDLE") {
    botThinking(() => {
      addBotMsg("¡Hola! Soy Santiago 👋 de Rente Confort. Estoy aquí para ayudarte a diseñar un evento inolvidable — ¿cómo te llamas?", ["Me llamo...", "Prefiero no decirlo"]);
      chatState.step = "WAITING_NAME";
    });
  }
}
// Añade un mensaje de "escribiendo..." del bot con un retraso simulado
function botThinking(callback) {
  const chatContent = document.getElementById("chat-content");
  if (!chatContent) { callback(); return; }
  const id = "thinking-" + Date.now();
  chatContent.innerHTML += `
    <div id="${id}" class="flex gap-2 fade-in-up">
      <div class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center"><i class="bx bx-dots-horizontal-rounded animate-pulse text-royal-900"></i></div>
      <div class="text-xs text-slate-400 mt-2">Santiago está escribiendo...</div>
    </div>`;
  scrollToBottom();
  setTimeout(() => { const el = document.getElementById(id); if (el) el.remove(); callback(); }, 900);
}
// Añade un mensaje del bot al chat
function addBotMsg(text, suggestions = []) {
  const chatContent = document.getElementById("chat-content");
  if (!chatContent) return;
  chatContent.innerHTML += `
    <div class="flex gap-2 max-w-[90%] fade-in-up">
      <img src="https://img.freepik.com/free-photo/handsome-confident-smiling-man-with-hands-crossed-chest_176420-18743.jpg?w=200" class="w-8 h-8 rounded-full border border-gold-400 object-cover shrink-0 mt-1" alt="Santiago">
      <div class="chat-bubble-bot p-3 text-sm">${text}</div>
    </div>`;
  renderSuggestions(suggestions);
  scrollToBottom();
}
// Añade un mensaje del usuario al chat
function addUserMsg(text) {
  const chatContent = document.getElementById("chat-content");
  if (!chatContent) return;
  chatContent.innerHTML += `
    <div class="flex justify-end fade-in-up">
      <div class="chat-bubble-user p-3 text-sm max-w-[85%]">${text}</div>
    </div>`;
  scrollToBottom();
}

function renderSuggestions(opts) {
  const container = document.getElementById("chat-suggestions");
  if (!container) return;
  if (opts && opts.length > 0) {
    container.innerHTML = opts.map((o) => {
      const safe = escapeJs(o);
      return `<button onclick="selectSuggestion('${safe}', true)" class="px-3 py-1 bg-white border border-gold-400/30 text-royal-900 rounded-full text-xs font-bold hover:bg-gold-400 hover:text-white transition shadow-sm">${o}</button>`;
    }).join("");
  } else container.innerHTML = "";
}

function scrollToBottom() {
  const el = document.getElementById("chat-content");
  if (el) el.scrollTop = el.scrollHeight;
}

function handleUserMessage() {
  const input = document.getElementById("chat-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  addUserMsg(text);
  input.value = "";

  if (text.toLowerCase().includes("gracias") || text.toLowerCase().includes("adiós")) {
      botThinking(() => {
          addBotMsg("¡Fue un placer ayudarte! Si necesitas algo más, aquí estaré. 👋");
          setTimeout(resetChat, 4000);
      });
      return;
  }

  // Prevención de spam/gibberish
  if (isInvalidInput(text)) {
    chatState.attempts++;
    botThinking(() => {
      if (chatState.attempts <= MAX_INVALID_ATTEMPTS) {
        addBotMsg("Ups, no entendí eso. ¿Podrías escribirlo de nuevo?", ["Volver al menú"]);
      } else {
        addBotMsg("Parece que tenemos problemas de comunicación. Te llevo al menú principal.");
        gotoMenu();
      }
    });
    return;
  }

  botThinking(() => processLogic(text));
}

function isInvalidInput(text) {
  if (!text) return true;
  if (/^[\W_]+$/.test(text)) return true;
  if (text.length < 2) return true;
  const low = text.toLowerCase();
  for (const seq of GIBBERISH_KEY_SEQ) if (low.includes(seq)) return true;
  return false;
}

function selectSuggestion(value, autoSend = false) {
  const val = (value || '').toString().trim();
  if (!val) return;
  const normalized = val.toLowerCase();
  
  // Acciones directas
  if (normalized.includes('whatsapp') || normalized.includes('asesor')) { openWhatsApp(); return; }
  if (normalized.includes('paquetes') || normalized.includes('colección')) {
      document.getElementById('paquetes')?.scrollIntoView({ behavior: 'smooth' });
      if (normalized.includes('paquetes')) filtrarPaquetes('all');
      return;
  }
  if (normalized.includes('revisar ahora') || normalized.includes('cotización rápida')) { openChatWithCart(); return; }
  if (normalized.includes('menú') || normalized.includes('volver')) { gotoMenu(); return; }

  // Flujo normal de chat
  const input = document.getElementById('chat-input');
  if (input) {
      input.value = val;
      handleUserMessage(); 
  }
}

/* ===========================
   6. CHATBOT INTELLIGENCE (PROCESS LOGIC)
   =========================== */
function processLogic(text) {
  const lower = (text || "").toLowerCase();
  evaluateLeadKeywords(lower);

  switch (chatState.step) {
    case "IDLE":
    case "WAITING_NAME":
      if (lower.includes("omitir") || lower.includes("no decir")) {
        chatState.name = "Amigo";
        chatState.step = "WAITING_EVENT";
        addBotMsg("No hay problema. ¿Qué tipo de evento estás planeando?", ["Boda", "Fiesta", "Corporativo", "XV Años"]);
      } else if (isLikelyName(text)) {
        chatState.name = sanitizeName(text);
        chatState.step = "WAITING_EVENT";
        addBotMsg(`Encantado, ${chatState.name}. ¿Qué tipo de evento estás planeando?`, ["Boda", "Fiesta", "Corporativo", "XV Años"]);
      } else {
        addBotMsg("Para personalizar tu experiencia, dime tu nombre o presiona 'Omitir'.", ["Me llamo...", "Omitir"]);
      }
      break;

    case "WAITING_EVENT":
      if (looksLikeEventType(lower) || lower.length > 2) {
        chatState.type = normalizeEventType(lower);
        chatState.step = "MENU";
        addBotMsg(`Excelente — somos especialistas en ${chatState.type}. ¿Qué te gustaría hacer ahora?, por ejemplo "Ver Paquetes", "Cotizar Carrito" o "Ubicación".`, ["Ver Paquetes", "Cotizar Carrito", "Ubicación"]);
      } else {
        addBotMsg("¿Es boda, fiesta, corporativo u otro?", ["Boda", "Fiesta", "Corporativo"]);
      }
      break;

    case "MENU":
      handleMenuOptions(lower, text);
      break;

    case "CART_FLOW":
      handleCartFlow(lower);
      break;

    case "AWAITING_VISIT_DATE": // Parte del flujo sendWhatsApp manual
      chatState.context.date = text;
      addBotMsg("Entendido. ¿Cuál es el domicilio o salón del evento? (Para calcular el flete)", ["Es en León", "Fuera de la ciudad"]);
      chatState.step = "AWAITING_ADDRESS";
      break;

    case "AWAITING_ADDRESS":
      chatState.context.address = text;
      executeFinalWhatsAppSend();
      break;

    case "CLOSING":
      addBotMsg("¡Gracias! Minimizaré el chat.");
      delayedClose();
      break;

    default:
      gotoMenu();
  }

  // Agresividad comercial
  if (chatState.leadScore >= LEAD_AGGRESSIVE_THRESHOLD) {
    setTimeout(() => {
      addBotMsg(`Veo que buscas una cotización seria. Puedo priorizar tu solicitud por WhatsApp. ¿Te interesa?`, ["Sí, priorizar", "Seguir viendo"]);
      chatState.leadScore = 0; // Reset para no spamear
    }, 800);
  }
}

function handleMenuOptions(lower, rawText) {
  if (lower.includes("paquete")) {
    const pack = recommendPackageForEvent(chatState.type);
    addBotMsg(`Para ${chatState.type} te recomiendo el "${pack.name}". ¿Quieres ver detalles o cotizarlo?`, ["Ver Detalles", "Cotizar"]);
  } else if (lower.includes("cotizar") || lower.includes("presupuesto")) {
    sendWhatsApp(); // Llama a la función de validación
  } else if (lower.includes("ubicacion") || lower.includes("donde")) {
    showLocation();
  } else {
    addBotMsg("Puedo ayudarte a cotizar, mostrarte paquetes o nuestra ubicación.", ["Cotizar", "Paquetes", "Ubicación"]);
  }
}

function handleCartFlow(lower) {
  if (lower.includes("si") || lower.includes("revisar")) {
    sendWhatsApp();
  } else {
    addBotMsg("Entendido. Avísame cuando estés listo para cotizar.", ["Volver al menú"]);
    chatState.step = "MENU";
  }
}

/* ===========================
   7. WHATSAPP & CONVERSION LOGIC (RESTORED)
   =========================== */

/* Función PRINCIPAL solicitada: Valida y envía */
function sendWhatsApp() {
  const hasCart = Object.keys(cart).length > 0;
  const hasPackage = chatState.context.selectedPackage;

  // 1. Validar contenido
  if (!hasCart && !hasPackage) {
      addBotMsg("Tu carrito está vacío. Selecciona productos o un paquete antes de cotizar.");
      document.getElementById('paquetes')?.scrollIntoView({ behavior: 'smooth' });
      return;
  }

  // 2. Validar Nombre
  if (!chatState.name || chatState.name === "Amigo") {
      addBotMsg("Para la cotización formal, ¿a nombre de quién la realizamos?");
      chatState.step = "WAITING_NAME";
      // El flujo WAITING_NAME redirigirá a WAITING_EVENT luego MENU.
      // Para este shortcut, ajustamos el flujo:
      const originalLogic = processLogic; // Monkey patch temporal si fuera necesario, pero mejor usamos el estado
      // Simplificación: Pedimos nombre y luego fecha
      return;
  }

  // 3. Validar Fecha
  if (!chatState.context.date) {
      addBotMsg(`${chatState.name}, ¿Para qué fecha es tu evento? (ej. 15 de Octubre)`);
      chatState.step = "AWAITING_VISIT_DATE";
      return;
  }

  // 4. Si tenemos todo (Address se pide en el paso siguiente a DATE), ejecutamos
  // Si llegamos aqui directo y falta address, el paso AWAITING_VISIT_DATE lo maneja.
  executeFinalWhatsAppSend();
}

function executeFinalWhatsAppSend() {
  const phone = '524778217435';
  let msg = `*SOLICITUD DE COTIZACIÓN - RENTE CONFORT*\n`;
  msg += `------------------------------------------\n`;
  msg += `👤 *Cliente:* ${chatState.name || 'No especificado'}\n`;
  msg += `📅 *Fecha:* ${chatState.context.date || 'Pendiente'}\n`;
  msg += `📍 *Tipo:* ${chatState.type || 'Evento'}\n`;
  msg += `🏠 *Domicilio:* ${chatState.context.address || 'Se proporcionará en llamada'}\n\n`;

  msg += `*DETALLE DEL PEDIDO:*\n`;
  
  let total = 0;
  if (Object.keys(cart).length > 0) {
      Object.values(cart).forEach(item => {
          const sub = item.price * item.qty;
          msg += `• ${item.qty}x ${item.name} ($${formatMoney(sub)})\n`;
          total += sub;
      });
  }

  if (chatState.context.selectedPackage) {
      const p = chatState.context.selectedPackage;
      msg += `📦 *Paquete:* ${p.titulo} ($${formatMoney(p.precio)})\n`;
      total += p.precio;
  }

  msg += `\n💰 *TOTAL ESTIMADO: $${formatMoney(total)} MXN*\n`;
  msg += `------------------------------------------\n`;
  msg += `_Enviado desde el cotizador web._`;

  const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank");

  addBotMsg("¡Solicitud enviada! Un asesor te contactará en breve. Reiniciando chat...");
  setTimeout(resetChat, 3000);
}

function resetChat() {
  chatState = { step: "IDLE", name: "", type: "", leadScore: 0, context: {}, attempts: 0 };
  const content = document.getElementById("chat-content");
  if(content) content.innerHTML = "";
  document.getElementById("chat-window")?.classList.add("hidden");
}

/* Helpers de texto */
function evaluateLeadKeywords(text) {
  SCORING.high.forEach(k => { if(text.includes(k)) chatState.leadScore += 15; });
  SCORING.location.forEach(k => { if(text.includes(k)) chatState.leadScore += 10; });
}

function isLikelyName(text) { return text && text.trim().split(/\s+/).length < 5 && /[a-zA-Z]/.test(text); }
function sanitizeName(text) { return text.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, "").trim(); }
function looksLikeEventType(t) { return ["boda","fiesta","xv","15","cumple","evento"].some(k => t.includes(k)); }
function normalizeEventType(t) {
  if (t.includes("boda")) return "Boda";
  if (t.includes("xv") || t.includes("15")) return "XV Años";
  if (t.includes("corp")) return "Corporativo";
  return "Evento Social";
}
function recommendPackageForEvent(type) {
  const t = (type||"").toLowerCase();
  if (t.includes("boda")) return paquetes[0]; // Imperial
  if (t.includes("corp")) return paquetes[1]; // Gala
  return paquetes[2]; // Cocktail
}

/* ===========================
   8. REVIEWS & AUTO-SCROLL
   =========================== */
let commentsData = [
  { id: 1, user: "Mariana Solis", text: "Mi evento fue un éxito gracias a sus recomendaciones.", rating: 5, date: "Hace 2 días", reactions: { like: 12, love: 4, dislike: 0 }, replies: [] },
  { id: 2, user: "Sebastian Estrada", text: "Excelente experiencia, todo fluyó natural.", rating: 5, date: "Hace 3 semanas", reactions: { like: 8, love: 0, dislike: 0 }, replies: [] },
  { id: 3, user: "Fernanda Lujan", text: "La decoración fue increíble.", rating: 5, date: "Hace 4 meses", reactions: { like: 12, love: 4, dislike: 0 }, replies: [] }
];
let autoScrollInterval;
let isPaused = false;

function renderComments() {
  const container = document.getElementById("reviews-container");
  if (!container) return;
  container.innerHTML = commentsData.map(c => `
      <div class="comment-card min-w-[300px] bg-white p-4 rounded-xl shadow-sm border border-slate-100 mx-2">
          <div class="flex items-center gap-3 mb-2">
              <div class="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600">${c.user.charAt(0)}</div>
              <div>
                  <h4 class="text-sm font-bold text-royal-900">${c.user}</h4>
                  <div class="flex text-gold-400 text-xs">${Array(c.rating).fill('<i class="bx bxs-star"></i>').join('')}</div>
              </div>
          </div>
          <p class="text-xs text-slate-600">${c.text}</p>
      </div>
  `).join("");
}

function startAutoScroll() {
  if (autoScrollInterval) clearInterval(autoScrollInterval);
  autoScrollInterval = setInterval(() => {
      if (!isPaused) {
          const container = document.getElementById("reviews-container");
          if (container) container.scrollLeft += 1;
      }
  }, 30);
}

/* ===========================
   9. GLOBAL HELPERS & EXPORTS
   =========================== */
function botReservePackage(pkgId) {
  const pkg = paquetes.find(p => p.id === pkgId);
  if (!pkg) return;
  
  const win = document.getElementById("chat-window");
  if (win && win.classList.contains("hidden")) toggleChat();
  
  chatState.context.selectedPackage = pkg;
  botThinking(() => {
    addBotMsg(`¡Excelente elección! El paquete **${pkg.titulo}** es increíble. ¿Quieres verificar disponibilidad?`, ["Sí, verificar", "Ver más detalles"]);
    chatState.leadScore += 30;
    // Si ya tenemos nombre, saltamos a validar fecha
    if (chatState.name && chatState.name !== "Amigo") {
       chatState.step = "AWAITING_VISIT_DATE";
    } else {
       chatState.step = "WAITING_NAME"; 
    }
  });
}

function showLocation() {
  addBotMsg("Estamos en Calle Tallin 145, León. ¡Te esperamos!", ["Gracias"]);
  const chatContent = document.getElementById("chat-content");
  if (chatContent) {
    chatContent.innerHTML += `<div class="my-2 rounded-lg overflow-hidden border border-slate-200 shadow-sm fade-in-up ml-10 max-w-[80%]">
      <iframe title="Ubicación" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3721.4939226297374!2d-101.6666896249658!3d21.13276688054366!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x842bbf61e3895eef%3A0xe544974797055745!2sCalle%20Tallin%20145%2C%20Agua%20Azul%2C%2037250%20Le%C3%B3n%2C%20Gto.!5e0!3m2!1ses-419!2smx!4v1704230000000!5m2!1ses-419!2smx" width="100%" height="150" style="border:0;" allowfullscreen loading="lazy"></iframe>
    </div>`;
    scrollToBottom();
  }
}

function gotoMenu() {
  chatState.step = "MENU";
  addBotMsg("Menú Principal: ¿En qué te ayudo?", ["Ver Paquetes", "Cotizar Carrito", "Ubicación"]);
}

function openChatWithCart() {
  toggleChat();
  chatState.step = "CART_FLOW";
  setTimeout(() => handleCartFlow("revisar"), 500);
}

function openWhatsApp(txt) {
  const url = `https://wa.me/524778217435?text=${encodeURIComponent(txt || "Hola, info por favor.")}`;
  window.open(url, "_blank");
}

function toggleFaq(button) {
  const item = button.parentElement;
  const answer = item.querySelector('.faq-answer');
  const icon = button.querySelector('i');
  
  document.querySelectorAll('.faq-item').forEach(other => {
    if (other !== item) {
      other.querySelector('.faq-answer').style.maxHeight = '0';
      other.querySelector('i').classList.remove('rotate-180');
      other.classList.remove('active-faq');
    }
  });
  
  const isOpen = item.classList.contains('active-faq');
  if (isOpen) {
    answer.style.maxHeight = '0';
    icon.classList.remove('rotate-180');
    item.classList.remove('active-faq');
  } else {
    answer.style.maxHeight = answer.scrollHeight + 'px';
    icon.classList.add('rotate-180');
    item.classList.add('active-faq');
  }
}

function toggleCartMobile() {
  const cartBody = document.getElementById('cart-body');
  if(cartBody) cartBody.classList.toggle('cart-open');
}

/* INIT */
document.addEventListener("DOMContentLoaded", () => {
  iniciar(); // Slider
  renderProducts();
  renderCart();
  renderComments();
  startAutoScroll();
  
  if (Object.keys(cart).length > 0) chatState.context.hasCart = true;

  // Exponer funciones globales para HTML onclicks
  window.toggleChat = toggleChat;
  window.sendWhatsApp = sendWhatsApp;
  window.resetChat = resetChat;
  window.botReservePackage = botReservePackage;
});