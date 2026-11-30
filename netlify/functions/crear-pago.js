// Crea un pago de Mercado Pago (Checkout Pro) con los productos del pedido.
// Los precios se toman SIEMPRE del menú publicado en index.html (la línea MENU=[...]),
// nunca de lo que manda el navegador. Así hay un solo lugar para cambiar precios.
// Necesita la variable de entorno MP_ACCESS_TOKEN en Netlify.

async function cargarMenu(site) {
  const html = await fetch(`${site}/index.html`).then((r) => r.text());
  const m = html.match(/MENU=(\[.*?\]);\n/);
  if (!m) throw new Error('No se encontró el menú en index.html');
  return JSON.parse(m[1]);
}

const json = (status, body) => ({
  statusCode: status,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Método no permitido' });

  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return json(500, { error: 'Falta configurar MP_ACCESS_TOKEN' });

  let data;
  try { data = JSON.parse(event.body || '{}'); } catch { return json(400, { error: 'Pedido inválido' }); }
  const pedido = Array.isArray(data.items) ? data.items.slice(0, 30) : [];
  if (!pedido.length) return json(400, { error: 'El pedido está vacío' });

  const site = process.env.URL || `https://${event.headers.host}`;
  let menu;
  try { menu = await cargarMenu(site); } catch (e) { console.error(e); return json(500, { error: 'No se pudo leer el menú' }); }

  const items = [];
  for (const it of pedido) {
    const prod = menu.find((m) => m.id === it.id);
    const opt = prod && prod.opts.find((o) => o[0] === it.opt);
    const q = Math.floor(Number(it.q));
    if (!opt || !(q >= 1 && q <= 20)) return json(400, { error: 'Producto inválido' });
    if (!opt[1]) return json(400, { error: `${prod.name} ${opt[0]} tiene precio a consultar` });
    items.push({ id: `${prod.id}-${opt[0]}`, title: `${prod.name} ${opt[0]}`, quantity: q, unit_price: opt[1], currency_id: 'ARS' });
  }

  const ref = String(data.ref || '').replace(/[^\w-]/g, '').slice(0, 40) || `CB-${Date.now()}`;

  const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': ref },
    body: JSON.stringify({
      items,
      external_reference: ref,
      statement_descriptor: 'CARRI BLAS',
      back_urls: { success: `${site}/`, pending: `${site}/`, failure: `${site}/` },
      auto_return: 'approved',
      payment_methods: { installments: 1 },
    }),
  });
  const pref = await res.json().catch(() => ({}));
  if (!res.ok || !pref.init_point) {
    console.error('Mercado Pago respondió', res.status, pref);
    return json(502, { error: 'Mercado Pago no pudo crear el pago' });
  }
  return json(200, { init_point: pref.init_point, id: pref.id });
};
