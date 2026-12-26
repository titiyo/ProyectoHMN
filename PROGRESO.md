# Progreso — ProyectoHMN (Hermanas Emprendedoras)

Estado al **24/12/2026**. Este archivo resume TODO lo hecho para retomar sin el historial
de la conversación. El deploy está en [DEPLOY.md](DEPLOY.md).

## Qué es

Web de stock, ventas y encargues de milanesas para Hermanas Emprendedoras (Tandil),
con tienda pública y carrito que manda el pedido por WhatsApp.

- Repo único: https://github.com/titiyo/ProyectoHMN (rama `main`, cada push redeploya).
- `hermanas-api/` → NestJS 11 + TypeORM 0.3 + PostgreSQL 16 (Render + Neon).
- `hermanas-web/` → Angular 22 standalone, signals, Bootstrap 5 + SCSS (Netlify).
- Producción: front https://hermanasemprendedoras.netlify.app · API https://hermanas-api.onrender.com

## Cómo trabajamos (acordado)

- El estudiante (benja) es el responsable; Claude escribe el código pero **explica cada parte
  nueva y muestra opciones antes de decisiones de diseño**. Respuestas en **castellano**.
- Estilo del TP de Tecnologías Web: validaciones manuales en el controller (400/404/409),
  sin class-validator; comentarios en castellano donde ayudan.
- Probar en local antes de cada push; un push por tanda para no gastar deploys de Netlify.
- **Nunca hacer commit ni push sin preguntar antes.** Se deja el código listo y se le pregunta
  a benja si quiere que se commitee/pushee.
- Antes de empezar: `git pull` (a veces se edita el README desde GitHub).

## Correr en local

1. Docker Desktop abierto (está en `%LOCALAPPDATA%\Programs\DockerDesktop`).
2. `cd hermanas-api` → `docker compose up -d` (Postgres en **5435**, Adminer en **8085**).
3. `npm run start:dev` (API en 3000). Lee `hermanas-api/.env` (no se sube a GitHub).
4. `cd hermanas-web` → `npx ng serve` (http://localhost:4200).
5. Login del panel: usuario `hermanas`, contraseña de desarrollo anotada en un comentario de
   `hermanas-api/.env`. Cambiarla: `npm run hash -- "nueva"` y pegar en `ADMIN_PASSWORD_HASH`.
6. Base local limpia: `docker exec hermanas-postgres psql -U postgres -d hermanas -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"` y reiniciar la API (crea tablas + seed).

## Etapas hechas (commits en `main`)

| # | Qué | Commit |
|---|-----|--------|
| 1 | Backend base: Categoría/Variedad, CRUD, ajuste de stock con delta, seed, Postman | ebef92e |
| 2 | Ventas con transacción, precio efectivo, historial por fecha, anular | 1c71320 |
| 3 | Encargues (pendiente ⇄ listo → entregado), "Por hacer" (GROUP BY), faltantes | 837e990 |
| 4 | Panel Angular (tablero, stock, nueva venta, ventas, encargues, por hacer, config) | 748dc70 |
| 5 | Catálogo público (`GET /catalogo`, nunca expone stock) | 1137b3f |
| 6 | Login JWT 7 días, guard global con `@Public()`, interceptor | d106c96 |
| 7 | Deploy: render.yaml, netlify.toml, CORS por `FRONT_URL`, DEPLOY.md | 234d3d8 / fad0dc1 |
| 8 | Presentaciones (unidad/docena/entera/porción…), por encargue configurable, reservar o mandar a hacer, menú nuevo | 2365f63 |
| — | Arreglos de la revisión: anular/cancelar atómicos (FOR UPDATE + filas borradas), filtro 409 por UNIQUE, seed en transacción, precio > 0 | f4da08a |
| 9 | Tienda nueva + carrito por WhatsApp + Pedidos web + fotos (Cloudinary) + rediseño del panel | adf5c46 |
| — | Configuración más compacta; PROGRESO.md; estado en DEPLOY.md | 0f9138c |
| — | Bugs de la prueba 28/10: (1) el carrito registraba productos viejos del navegador y la API rechazaba el pedido; (2) el encargue guarda `retiro` (día y horario); (3) no se puede borrar una variedad que está en un pedido web (antes lo vaciaba); (4) "Pasar a encargue" frena si el pedido quedó vacío o la variedad cambió de categoría | 0f9138c |
| — | Revisión de seguridad 24/12: límite de intentos en el login, IP real del cliente, sesiones que se cierran al cambiar la contraseña, cabeceras de seguridad, certificado de Neon verificado, dependencias al día, errores claros en vez de 500 y primeras pruebas automáticas | (este commit) |
| — | Dibujos animados de los productos (en vez de "Foto próximamente") con columna de ingredientes; WhatsApp del local | (junto con la página de producto) |
| — | Imágenes 3D con movimiento en 9 productos y carrusel por producto (foto real / 3D / dibujo) que ella ordena desde Configuración | (junto con la página de producto) |
| — | Página de cada producto: imágenes, cantidad a elección, ingredientes, preparación y conservación; textos editables en Configuración | 4457b8a |
| 10 | Costos y ganancias en el panel: precios de compra, recetas por categoría y variedad, precio sugerido, simulador de subas y ganancia de las ventas | (este commit) |

## Modelo de datos (resumen)

- `Categoria` (nombre, porEncargue, nota) 1─N `Presentacion` (nombre, unidades, precio?, orden).
- `Variedad` (nombre, categoría, stock en la unidad más chica, porEncargue? = hereda si null,
  visible, foto?, vistas?) 1─N `PrecioVariedad` (precio propio por presentación).
- `Venta` / `DetalleVenta` (copia de presentación, unidades y precio; `encargueId` si salió de un encargue).
- `Encargue` (cliente, teléfono, `retiro?` texto libre) / `DetalleEncargue` (cantidad en unidades, `cantidadPreparada` = reservadas del stock,
  copia de unidades por presentación).
- `PedidoWeb` / `DetallePedidoWeb` (estado nuevo/encargue/descartado) y `Ajuste` (clave/valor,
  `recibirPedidosWeb`).
- Precio efectivo = propio de la variedad ?? el de la presentación. Por encargue = variedad ?? categoría.

## Reglas importantes

- Venta: si todo alcanza → venta normal. Si algo no alcanza o es por encargue → TODO el pedido
  pasa a encargue y hay que elegir `faltante: "reservar"` (descuenta lo que hay como preparado)
  o `"hacer"` (no toca stock). Sin elegir → 409.
- "listo" = todo preparado. Cancelar devuelve al stock: pendiente → las reservadas; listo → todo.
- Entregar genera la venta con precios del momento, sin tocar stock.
- Stock: todo con transacción y bloqueo de filas (`FOR UPDATE`, en orden de id).
- Pedidos web: endpoint público con anti-spam (5 cada 10 min por IP, campo trampa `web`; los rechazados no cuentan);
  nombres/precios siempre desde la base; "Pasar a encargue" con bloqueo (no duplica).
- Variedad: no cambia de categoría si tiene encargues sin entregar o pedidos web nuevos.
- Categoría: no puede llamarse "Panel" ni "Login", ni compartir dirección (slug) con otra.
- Login: 10 intentos fallidos cada 15 min por IP. El token lleva una huella de la contraseña:
  al cambiar `ADMIN_PASSWORD_HASH` se cierran todas las sesiones.
- IP del cliente: `common/ip-cliente.ts` (en Render, el header `cf-connecting-ip` de Cloudflare).
- Pruebas automáticas: `npm test` en `hermanas-api` (límites, IP, precios, slug).

## Tienda (hermanas-web/src/app/tienda)

- `/` portada (logo, cómo funciona, franja por categoría con "Ver más", disponibles primero).
- `/:slug` página de categoría (ej. `/tartas-integrales`), filtro "Disponibles hoy".
- `/:slug/:producto` página de cada producto (ej. `/tartas-integrales/pollo`, `tienda/tienda-producto.*`): imágenes con
  miniaturas, descripción, presentación, cantidad escrita a mano (1 a 100), ingredientes, cómo prepararlo y guardarlo, y
  parecidos. La dirección sale del nombre (`slugsUnicos`): si se renombra, cambia. Sin textos cargados esas partes no
  aparecen, salvo los ingredientes principales deducidos del nombre, con aviso de que no es la lista completa.
- Los textos se cargan en Configuración: `Variedad.descripcion/ingredientes` y `Categoria.preparacion/conservacion`.
- Carrito en `localStorage` (`hermanas_carrito`); pide nombre, día, horario (sábado solo mañana),
  teléfono opcional; abre `wa.me/<environment.whatsapp>` y registra el pedido en el panel.
- Cada tarjeta es un **carrusel** con hasta tres imágenes: foto real, 3D y dibujo (`tienda/vistas.ts`). La vendedora
  elige cuáles y en qué orden en Configuración, debajo de la foto; se guarda en `Variedad.vistas` (null = todas, en
  ese orden). Si sube una foto y la tenía apagada, se prende sola y va primera.
- **3D** (`tienda/producto-3d.ts`, archivos en `public/3d/`): 9 productos, con "Imagen ilustrativa". Se generan con
  `node render3d/render.mjs <nombre>` (los pasos para sumar uno están arriba de ese archivo). Si se renombra la
  variedad, pierde el 3D y vuelve al dibujo. El movimiento es un video corto sin sonido (`-mov.mp4`, 60 cuadros por
  segundo) que se baja recién cuando la tarjeta aparece en pantalla.
- **Toda la tarjeta abre el producto**, menos los botones (el link del nombre se estira, en `producto-card.ts`).
- Sin foto cargada, la tarjeta muestra un **dibujo animado** (`tienda/dibujos/`): `ingredientes.ts` (un dibujo por
  ingrediente), `formas.ts` (milanesa, roll, tarta, hamburguesa), `recetas.ts` (deduce los ingredientes del nombre).
  Una variedad nueva sale dibujada si su nombre tiene palabras conocidas; si no, "Foto próximamente".
  Para sumar un ingrediente: dibujo en `ingredientes.ts` + palabra en `recetas.ts`.
  Portada: el primero de cada franja se arma solo (llamativa); el resto se abre al aparecer y queda abierto (cerrados son todos iguales).
- Retiro (`tienda/retiro.ts`, con pruebas en `retiro.spec.ts`): no ofrece horarios pasados, domingos, 25/12 ni 1/1.
  Los demás feriados NO se descuentan: para cerrar otro día, sumarlo a `CERRADO`.
- Franjas de la portada: `tienda/carrusel.ts` (flechas en la compu, dedo en el celular).
- Vista previa al compartir el link: etiquetas `og:` en `index.html` + `public/compartir.jpg` (la misma para toda la tienda).
- Agotadas se pueden pedir como "a preguntar". Link "Acceso" al panel en el pie.

## Costos (panel/costos)

- Tablas `insumo` (compra + precio + % que se tira) y `renglon_receta` (de una categoría = "todas llevan", o de una variedad).
  Cantidades siempre por unidad de stock y en la medida chica (g, ml, u, min); el panel deja escribirlas por docena o tarta entera.
- Un renglón de la variedad reemplaza al de la categoría; cantidad 0 = "esta no lleva".
- La API solo guarda (`/costos`, pide sesión). Las cuentas están en `pages/costos/calculo.ts`;
  se prueban desde `hermanas-web` con `node --test src/app/pages/costos/calculo.spec.ts`.
- Ganancia = de cada $ 100 que se cobran, cuántos quedan. Precio sugerido = costo / (1 − ganancia), redondeado para arriba a $ 100.
- Un producto sin precio de compra, o sin nada propio cuando su nombre dice que lleva algo, no entra en las estadísticas.
- La ganancia de las ventas usa los costos de HOY (no se guarda el costo de cada venta).

## Pendiente / próximos pasos

- [ ] Cargar con ella los precios de compra y las recetas reales en Costos.

- [ ] Ver la tienda y el panel publicados después del deploy de adf5c46.
- [x] Neon con el menú nuevo y precios en las 34 variedades (visto el 24/12 en `/catalogo`).
- [ ] Cloudinary: crear cuenta y cargar `CLOUDINARY_URL` en Render (y en `.env` local) → subir fotos.
- [x] WhatsApp del local (5492494603441) en la tienda publicada; el de prueba queda solo en `environment.development.ts`.
- [ ] Revisar que los precios y el stock cargados sean los reales.
- [x] Dominio hermanasemprendedoras.dpdns.org funcionando con HTTPS y CORS (visto el 24/12).
- [ ] Tras publicar la revisión de seguridad: hacer un pedido de prueba y entrar al panel.
- [ ] Bugs de la revisión dejados para después: #5 migraciones en vez de `synchronize`,
      #11 tartas "Disponible"
      con menos de una entera, #13 paginar el historial de ventas.
- [ ] Preguntarle a ella: "Pollo" está dentro de "Rolls integrales vegetarianos" (cambiar el nombre desde Configuración), y si abre los feriados.
- [ ] Pedirle a la vendedora descripción, preparación, conservación y la lista completa de ingredientes (alergias): los dibujos solo muestran lo que dice el menú.
- [ ] Más adelante: envíos a domicilio (el pedido web ya tiene campo `entrega`).

## Referencias

- Plan original: `Plan App de stock y ventas – Hermanas Emprendedoras.pdf` (Descargas).
- Maqueta aprobada de la tienda: https://claude.ai/artifact/CuDLFiUKwU6xWnX3K3WwhL
- Postman: `hermanas-api/postman/hermanas-api.postman_collection.json` (Auth > Login primero).
