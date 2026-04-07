// ============================================================
// DON MEDARDO — CART + CHECKOUT ENGINE (Unified)
// ============================================================

const stripe = Stripe('pk_test_51TJJlcH4tJdxjR2QEU0sHYn8RjPaNKwLRuwyLtZEkvh3DoTPWU26ICI6YE7rTjd9OFpQ9GTJXI2WVwUUCz3XQ1hL00GiXHMwJQ');
let stripeElements = null;

// El carrito unificado — soporta ítems estáticos Y Printful
let cart = [];

// ── Abrir / cerrar checkout ──────────────────────────────────
function openVipCheckout() {
    const el = document.getElementById('dm-vip-checkout');
    if (!el) return;
    el.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    renderVipCart();
}

function closeVipCheckout() {
    const el = document.getElementById('dm-vip-checkout');
    if (el) el.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// ── Añadir producto Printful (llamado desde onclick inline) ──
function addToVipCart(pJsonEncoded, variantId) {
    try {
        const p   = JSON.parse(decodeURIComponent(pJsonEncoded));
        const sv  = p.sync_variants || [];
        const v   = sv.find(x => String(x.variant_id) === String(variantId)) || sv[0];
        if (!v) throw new Error('Variante no encontrada');

        const img = _getBestImage(v, p);
        const existing = cart.find(i => i.variantId === v.variant_id);
        if (existing) {
            existing.quantity++;
        } else {
            cart.push({
                id: p.sync_product.id,
                variantId: v.variant_id,
                name: p.sync_product.name,
                variantName: v.name,
                price: parseFloat(v.retail_price) || 0,
                img: img,
                allVariants: sv,
                pObj: p,
                quantity: 1,
                isPrintful: true
            });
        }
        openVipCheckout();
    } catch (e) {
        console.error('addToVipCart error:', e);
    }
}

// ── Añadir ítem estático (CD, vinilo…) ──────────────────────
function _addStaticItem(id, name, price) {
    const existing = cart.find(i => i.id === id && !i.isPrintful);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ id, name, price: parseFloat(price), quantity: 1, isPrintful: false });
    }
    openVipCheckout();
}

// ── Obtener mejor imagen disponible ─────────────────────────
function _getBestImage(v, p) {
    if (v && v.files) {
        const mock = v.files.find(f => f.type === 'preview');
        if (mock) return mock.preview_url || mock.thumbnail_url || mock.url;
        const any  = v.files.find(f => f.preview_url || f.thumbnail_url || f.url);
        if (any)  return any.preview_url  || any.thumbnail_url  || any.url;
    }
    if (v?.product?.image)        return v.product.image;
    if (p?.sync_product?.thumbnail_url) return p.sync_product.thumbnail_url;
    return 'https://shared.alicelabs.pro/static/img/placeholder-product.png';
}

// ── Cambiar variante en carrito ──────────────────────────────
function updateItemVariant(idx, newVariantId) {
    const item = cart[idx];
    if (!item || !item.allVariants) return;
    const nv = item.allVariants.find(v => String(v.variant_id) === String(newVariantId));
    if (!nv) return;
    item.variantId   = nv.variant_id;
    item.variantName = nv.name;
    item.price       = parseFloat(nv.retail_price) || 0;
    item.img         = _getBestImage(nv, item.pObj);
    renderVipCart();
}

// ── Quitar ítem ───────────────────────────────────────────────
function removeFromCart(idx) {
    cart.splice(idx, 1);
    renderVipCart();
}

// ── Renderizar carrito ────────────────────────────────────────
function renderVipCart() {
    const list = document.getElementById('vip-items-list');
    const subtotalEl = document.getElementById('vip-subtotal');
    if (!list) return;

    let html = '';
    let subtotal = 0;

    cart.forEach((item, idx) => {
        subtotal += item.price * item.quantity;
        const imgHtml = item.img
            ? `<img src="${item.img}" alt="${item.name}" width="80" height="80" style="border-radius:10px;object-fit:contain;background:#fff;padding:4px;border:1px solid rgba(255,255,255,0.1);">`
            : `<div style="width:80px;height:80px;background:rgba(255,255,255,0.05);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:2rem;">🎵</div>`;

        const variantSel = item.allVariants
            ? `<label style="font-size:10px;opacity:0.7;display:block;margin-top:6px;">Opción:</label>
               <select onchange="updateItemVariant(${idx}, this.value)" style="width:100%;padding:6px;font-size:12px;background:#1e1a14;color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:6px;">
                 ${item.allVariants.map(v => `<option value="${v.variant_id}" ${v.variant_id == item.variantId ? 'selected' : ''}>${v.name}</option>`).join('')}
               </select>`
            : '';

        html += `
        <div class="cart-item glass" style="margin-bottom:12px;">
          <div style="display:flex;gap:14px;padding:14px;align-items:flex-start;">
            ${imgHtml}
            <div style="flex:1;">
              <div style="font-weight:600;color:var(--gold);font-size:1.05rem;">${item.name}</div>
              ${item.variantName ? `<div style="font-size:11px;color:#bbb;margin:3px 0 0">${item.variantName}</div>` : ''}
              ${variantSel}
              <div style="margin-top:8px;font-size:1.15rem;font-weight:700;">$${(item.price * item.quantity).toFixed(2)}</div>
            </div>
            <button onclick="removeFromCart(${idx})" style="background:none;border:none;color:#ff5555;font-size:22px;cursor:pointer;padding:0 6px;line-height:1;">&times;</button>
          </div>
        </div>`;
    });

    list.innerHTML = html || '<p style="color:rgba(255,255,255,0.4);text-align:center;padding:2rem;">Tu carrito está vacío</p>';
    if (subtotalEl) subtotalEl.textContent = `Subtotal: $${subtotal.toFixed(2)}`;
}

// ── Calcular envío con Printful ───────────────────────────────
async function calculateVipTotal() {
    if (cart.length === 0) return;
    const btn = document.getElementById('vip-calc-btn');
    const country   = document.getElementById('dm-country')?.value || 'US';
    const stateCode = document.getElementById('dm-state')?.value   || '';
    const zip       = document.getElementById('dm-zip')?.value     || '';
    const city      = document.getElementById('dm-city')?.value    || '';
    const address1  = document.getElementById('dm-address')?.value || '';

    btn.textContent = '⏳ Procesando...';
    btn.disabled = true;

    try {
        const res = await fetch('/api/calculate-shipping', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: cart.map(i => ({
                    id: i.id,
                    variant_id: i.variantId,
                    price: i.price,
                    quantity: i.quantity
                })),
                destination: {
                    country_code: country,
                    state_code: stateCode || undefined,
                    zip: zip || undefined,
                    city: city || undefined,
                    address1: address1 || undefined
                }
            })
        });

        const data = await res.json();
        if (data.error) throw new Error(data.error);

        const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
        document.getElementById('vip-total-final').innerHTML = `
            <div style="margin-bottom:6px;">Subtotal productos: <strong>$${subtotal.toFixed(2)}</strong></div>
            <div style="margin-bottom:6px;">Envío Printful: <strong>$${data.shippingCost.toFixed(2)}</strong></div>
            <div class="total-pay-amount" style="font-size:1.4rem;color:var(--gold);margin-top:10px;">Total: $${data.totalAmt.toFixed(2)} USD</div>
        `;
        document.getElementById('vip-payment-box').style.display = 'block';
        btn.style.display = 'none'; // ocultar el botón una vez que aparece el pago Stripe

        // Montar Stripe Elements
        const appearance = { theme: 'night', variables: { colorPrimary: '#C9A84C' } };
        stripeElements = stripe.elements({ appearance, clientSecret: data.clientSecret });
        stripeElements.create('payment').mount('#payment-element');

    } catch (e) {
        alert('Error de logística: ' + e.message);
        btn.textContent = 'Reintentar';
        btn.disabled = false;
    }
}

// ── Pago Stripe ───────────────────────────────────────────────
async function payWithStripe() {
    if (!stripeElements) return alert('Primero calcula el envío');
    const { error } = await stripe.confirmPayment({
        elements: stripeElements,
        confirmParams: { return_url: window.location.origin + '/gracias.html' }
    });
    if (error) alert(error.message);
}

let printfulCountriesCache = [];

const MAIN_COUNTRIES = [
    { code: 'US', name: 'Estados Unidos' },
    { code: 'ES', name: 'España' },
    { code: 'CO', name: 'Colombia' },
    { code: 'MX', name: 'México' },
    { code: 'AR', name: 'Argentina' },
    { code: 'CL', name: 'Chile' },
    { code: 'PE', name: 'Perú' },
    { code: 'CA', name: 'Canadá' },
    { code: 'GB', name: 'Reino Unido' },
    { code: 'FR', name: 'Francia' },
    { code: 'DE', name: 'Alemania' },
    { code: 'IT', name: 'Italia' },
    { code: 'AU', name: 'Australia' },
    { code: 'BR', name: 'Brasil' },
    { code: 'CR', name: 'Costa Rica' }
];

async function loadPrintfulCountries() {
    const select = document.getElementById('dm-country');
    const stateContainer = document.getElementById('dm-state').parentElement;
    if (!select) return;

    try {
        // Renderizamos directamente los 14 países que queremos asegurar (US siempre seleccionado por defecto)
        select.innerHTML = MAIN_COUNTRIES.map(c => 
            `<option value="${c.code}" ${c.code === 'US' ? 'selected' : ''}>${c.name}</option>`
        ).join('');

        // Disparar la descarga de la cache oficial de Printful en background
        fetch('/api/countries').then(res => res.json()).then(data => {
            if (data.code === 200 && data.result) {
                printfulCountriesCache = data.result;
            }
            // Retrigger change event para cargar estados oficiales cuando lleguen los datos
            select.dispatchEvent(new Event('change'));
        }).catch(err => console.error('Error preCargando Printful:', err));

        // OnChange event para países: revisa si el país tiene estados en Printful
        select.addEventListener('change', (e) => {
            const countryCode = e.target.value;
            const countryData = printfulCountriesCache.find(c => c.code === countryCode);
            
            if (countryData && countryData.states && countryData.states.length > 0) {
                stateContainer.innerHTML = `
                    <label class="address-label" for="dm-state">Estado / Provincia:</label>
                    <select id="dm-state" class="glass" required>
                        <option value="">Selecciona...</option>
                        ${countryData.states.map(s => `<option value="${s.code}">${s.name}</option>`).join('')}
                    </select>
                `;
            } else {
                // Si Printful dice que no hay estados (ej. Ecuador), O si aún no carga la caché, mostramos N/A
                stateContainer.innerHTML = `
                    <label class="address-label" for="dm-state">Estado / Provincia:</label>
                    <select id="dm-state" class="glass" required>
                        <option value="General">N/A (Territorio Único)</option>
                    </select>
                `;
            }
        });

        // Disparar change inicial
        select.dispatchEvent(new Event('change'));

    } catch (e) {
        console.error('Error inicializando países:', e);
    }
}

// ── Inicializar overlays de productos estáticos ───────────────
function initStaticOverlays() {
    document.querySelectorAll('.m-overlay[data-item-id]').forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const id    = btn.getAttribute('data-item-id');
            const name  = btn.getAttribute('data-item-name');
            const price = btn.getAttribute('data-item-price');
            _addStaticItem(id, name, price);
        };
    });
}

// ── Carousel carrusel de variantes ───────────────────────────
window.updateDynamicCard = (imgArea, delta) => {
    try {
        const p        = JSON.parse(decodeURIComponent(imgArea.dataset.variants));
        const variants = p.sync_variants;
        if (!variants || variants.length === 0) return;

        let idx = parseInt(imgArea.dataset.idx || 0);
        idx = (idx + delta + variants.length) % variants.length;
        imgArea.dataset.idx = idx;

        const v    = variants[idx];
        const vImg = _getBestImage(v, p);

        imgArea.style.backgroundImage = `url('${vImg}')`;
        const card = imgArea.closest('.m-card');
        if (card) {
            const nameEl  = card.querySelector('.m-name-variant');
            const priceEl = card.querySelector('.m-price');
            if (nameEl)  nameEl.textContent  = v.name || p.sync_product.name;
            if (priceEl) priceEl.textContent = `$${v.retail_price || '0.00'}`;
        }
        // Actualizar onclick del overlay con nueva variante
        const overlay = imgArea.querySelector('.m-overlay');
        if (overlay) {
            overlay.onclick = () => addToVipCart(imgArea.dataset.variants, v.variant_id);
        }
    } catch (e) {
        console.error('updateDynamicCard error:', e);
    }
};

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    loadPrintfulCountries();
    initStaticOverlays();
    // Los overlays Printful se inicializan después de que cargue el catálogo
    // (syncPrintful en tienda.html llama a initVipHandlers si existe)
});

// Expuesto globalmente para que tienda.html lo llame después de syncPrintful
function initVipHandlers() {
    // Los productos Printful usan onclick="addToVipCart(...)" directo — no necesitan event delegation
    // Llamamos initStaticOverlays por si hay nuevos ítems estáticos también
    initStaticOverlays();
}
