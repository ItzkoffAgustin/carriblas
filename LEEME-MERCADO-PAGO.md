# Carri Blas · Cómo activar Mercado Pago

La web ya tiene el botón "Pagar con Mercado Pago". Para que cobre de verdad hacen falta 3 cosas:

## 1. Sacar el Access Token (lo hace el dueño de la cuenta de Mercado Pago)
1. Entrar a https://www.mercadopago.com.ar/developers/panel con la cuenta de MP donde va a entrar la plata.
2. "Crear aplicación" → tipo de pago: pagos online → producto: Checkout Pro.
3. En la aplicación, ir a "Credenciales de producción" y copiar el **Access Token** (empieza con APP_USR-).
   - Para probar sin cobrar de verdad, usar primero las credenciales de prueba (TEST-...).
   - El Access Token es secreto: nunca va en el HTML ni en GitHub.

## 2. Subir la web a Netlify desde GitHub (no con arrastrar y soltar)
El arrastrar-y-soltar de Netlify no publica funciones, y el pago necesita la función `netlify/functions/crear-pago.js`.
1. Subir esta carpeta a un repo de GitHub (por ejemplo `carri-blas`).
2. En Netlify: Add new site → Import from Git → elegir el repo. No hace falta comando de build; `netlify.toml` ya configura todo.

## 3. Cargar el token en Netlify
Site configuration → Environment variables → Add variable:
- Key: `MP_ACCESS_TOKEN`
- Value: el Access Token del paso 1
Después: Deploys → Trigger deploy.

## Cómo funciona
- El cliente arma el pedido y elige "Mercado Pago".
- La función crea el cobro con los precios del menú de `index.html` (si alguien toca el precio en el navegador, no cambia nada).
- Paga con tarjeta, débito o dinero en cuenta y vuelve a la web: si el pago fue aprobado, le aparece el botón para mandar el pedido por WhatsApp con el número de operación.
- Los productos "a consultar" (sin precio) no se pueden pagar online: solo en efectivo.

## Cambiar precios
En `index.html`, buscar la línea que empieza con `MENU=[` (al final del archivo). Es el único lugar: lo usan la web y los cobros. Para poner precio a lomitos/milanesas, cambiar el `0` por el precio (ej: `["Completo",9500]`).
