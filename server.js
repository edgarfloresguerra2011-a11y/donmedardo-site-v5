const express = require('express');
const cors = require('cors');
const Stripe = require('stripe');
const fetch = require('node-fetch');

require('dotenv').config();

// LLAVES API (via .env)
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const PRINTFUL_API_KEY = process.env.PRINTFUL_API_KEY;


const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Endpoint para traer países de Printful sin error de CORS en el frontend
app.get('/api/countries', async (req, res) => {
    try {
        const response = await import('node-fetch').then(fetch => fetch.default('https://api.printful.com/countries'));
        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Fallo al obtener países." });
    }
});

// 0. Sincronizar Productos de Printful Automáticamente
app.get('/api/sync-products', async (req, res) => {
    try {
        console.log("Consultando catálogo dinámico en Printful...");
        const response = await fetch('https://api.printful.com/store/products?limit=100', {
            headers: { 'Authorization': `Bearer ${PRINTFUL_API_KEY}` }
        });
        const data = await response.json();
        
        if (data.code !== 200) throw new Error("Error en lista de productos");

        const fullProducts = await Promise.all(data.result.map(async p => {
            const detailRes = await fetch(`https://api.printful.com/store/products/${p.id}`, {
                headers: { 'Authorization': `Bearer ${PRINTFUL_API_KEY}` }
            });
            const detailData = await detailRes.json();
            return detailData.result;
        }));

        res.json(fullProducts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Fallo al sincronizar catálogo." });
    }
});

// 1. Endpoint principal de envío y pagos (Sólo países permitidos por Printful)
app.post('/api/calculate-shipping', async (req, res) => {
    try {
        const { items, destination } = req.body;
        const countryCode = destination ? destination.country_code : 'US';
        console.log("Calculando logística oficial para país:", countryCode);

        let subtotal = 0;
        const printfulItems = [];

        items.forEach(item => {
            subtotal += (item.price * item.quantity);
            if (!isNaN(item.id)) {
                printfulItems.push({ variant_id: item.variant_id || 11504, quantity: item.quantity });
            }
        });

        let shippingCost = 0;

        if (printfulItems.length > 0) {
            const recipient = { country_code: countryCode };
            if (countryCode === 'US') {
                recipient.state_code = 'NY';
                recipient.zip = '10001';
            } else if (countryCode === 'CA') {
                recipient.state_code = 'ON';
                recipient.zip = 'M4B 1B3';
            }

            const printfulReq = await fetch('https://api.printful.com/shipping/rates', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${PRINTFUL_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    recipient: recipient,
                    items: printfulItems
                })
            });
            const pRes = await printfulReq.json();

            if (pRes.code === 200 && pRes.result && pRes.result.length > 0) {
                shippingCost = parseFloat(pRes.result[0].rate);
            } else {
                console.log("❌ Bloqueo por seguridad: Printful rechazó la consulta. Razón:", JSON.stringify(pRes));
                return res.status(400).json({ 
                    error: `Error oficial de Printful: ${pRes.error?.message || pRes.error?.reason || pRes.result || 'No se pudo calcular la tarifa.'}`,
                    safe_block: true,
                    full_printful_response: pRes
                });
            }
        }

        const totalFinalCents = Math.round((subtotal + shippingCost) * 100);

        const paymentIntent = await stripe.paymentIntents.create({
            amount: totalFinalCents,
            currency: 'usd',
            automatic_payment_methods: { enabled: true },
        });

        res.json({
            clientSecret: paymentIntent.client_secret,
            shippingCost: shippingCost,
            subtotal: subtotal,
            totalAmt: subtotal + shippingCost
        });

    } catch (error) {
        console.error("Error Backend:", error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`Don Medardo Global v4.0 (Safe Mode) listo en puerto ${PORT}`);
});
