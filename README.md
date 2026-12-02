# Perfumería

Aplicación Angular + Spring Boot + MySQL. El catálogo consulta y busca perfumes en el servidor; el carrito permite agregar, cambiar cantidades y eliminar productos con validación de existencias.

## Requisitos

- Java 21 o superior compatible con Spring Boot 4.1.1.
- MySQL activo por TCP en `localhost:3306`.
- Node 24 LTS (la versión mínima de esa rama para este Angular es 24.15.0).
- pnpm 11.3.0. Hay comandos alternativos con npm abajo si no tienes pnpm o nvm.

## Iniciar el backend

Crea la base una vez:

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS perfumeria;"
```

Desde la carpeta del proyecto:

```bash
cd Backend
export DB_USERNAME=root
read -s "DB_PASSWORD?Contraseña de MySQL: "
export DB_PASSWORD
# Correos de las cuentas administradoras, separados por coma.
export ADMIN_EMAILS=admin@example.com
sh ./mvnw spring-boot:run
```

El comando `read` anterior es para zsh, la terminal predeterminada de macOS. Las credenciales se conservan solo en esa terminal. Si la conexión es distinta puedes definir `DB_URL`.

La API estará en http://localhost:8080/api/perfumes. Una respuesta `[]` significa que el catálogo está vacío.

## Iniciar el frontend

En otra terminal, desde `Frontend`, si tienes nvm y pnpm:

```bash
nvm install
nvm use
pnpm install
pnpm start
```

Alternativa sin instalar Node ni pnpm globalmente:

```bash
npm exec --yes --package=node@24 --package=pnpm@11.3.0 -- pnpm install
npm exec --yes --package=node@24 -- node node_modules/@angular/cli/bin/ng.js serve
```

Abre http://localhost:4200. El catálogo está en `/` y el carrito en `/carrito`. Mantén ambas terminales abiertas; Control+C detiene cada servidor.

## Datos y contrato de la API

La tabla actual del catálogo es `perfume`. La tabla antigua `perfumes` se conserva. Si tiene registros, revisa y ejecuta manualmente [docs/migrar-perfumes.sql](docs/migrar-perfumes.sql) después del primer arranque. El script solo copia cuando la tabla nueva está vacía; no borra tablas ni sobrescribe productos.

`Perfume` admite nombre, marca, categoría (Hombre, Mujer o Unisex), precio, stock, imagenUrl, descripcion, presentación y concentración, además de las notas notasTop, notasMiddle y notasBase. El catálogo permite filtrar por categoría y combinar el filtro con la búsqueda por nombre.

Para crear un perfume de ejemplo, con el backend activo:

```bash
curl -X POST http://localhost:8080/api/perfumes \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Sauvage","marca":"Dior","precio":2450.50,"stock":3,"notasTop":"Bergamota"}'
```

| Método y ruta | Uso |
| --- | --- |
| GET /api/perfumes | Catálogo completo |
| GET /api/perfumes?nombre=sau | Búsqueda parcial, sin distinguir mayúsculas; vacío devuelve todo |
| GET /api/perfumes/{id} | Detalle |
| POST /api/perfumes | Registrar perfume |
| PUT /api/perfumes/{id} | Actualizar perfume |
| DELETE /api/perfumes/{id} | Eliminar perfume |
| GET /api/carrito | Productos y subtotal de la sesión |
| POST /api/carrito/items/{perfumeId} | Agregar unidades: `{"cantidad":1}` |
| PATCH /api/carrito/items/{perfumeId} | Establecer cantidad: `{"cantidad":2}` |
| DELETE /api/carrito/items/{perfumeId} | Quitar producto |
| GET /api/pedidos | Historial del cliente autenticado |
| GET /api/pedidos/admin | Pedidos pagados y enviados, solo administración |
| PATCH /api/pedidos/{id}/guia | Guardar guía y marcar el pedido como enviado, solo administración |

El carrito responde `{items: [...], subtotal: 0}`. Cada elemento contiene perfumeId, nombre, marca, imagenUrl, precio, stock y cantidad. Angular envía la cookie de sesión con `withCredentials`; usa siempre `localhost` al abrir la web.

Los registros del carrito se guardan en MySQL. La asociación al navegador usa una sesión anónima: al expirar la sesión o reiniciar el servidor puede comenzar un carrito nuevo. No hay todavía recuperación por cuenta de usuario.

Agregar al carrito o guardar un pedido pendiente no reserva ni descuenta stock. Las unidades se descuentan al confirmar un pago exitoso verificado en Stripe, dentro de la misma transacción que marca el pedido como pagado y registra sus correos. Una confirmación repetida no vuelve a descontar. Las actualizaciones condicionales impiden stock negativo y, si falta algún producto o falla la transacción, se revierten todos los descuentos. Si Stripe ya aprobó un pago y el stock resulta insuficiente, se requiere revisión administrativa; no se debe volver a pagar. Esta corrección no recalcula automáticamente las existencias de ventas anteriores.

Registra primero las cuentas desde la pantalla de acceso y define sus correos en `ADMIN_EMAILS` antes de iniciar el backend. Solo esas cuentas reciben rol de administrador; las demás cuentas registradas son clientes. La administración de perfumes está en `/admin/perfumes` y los envíos en `/admin/pedidos`. En envíos, el administrador registra la guía de un pedido pagado; el pedido queda marcado como enviado y el número aparece en «Mis pedidos» del cliente. La columna `numero_guia` se agrega automáticamente al iniciar Spring Boot porque Hibernate usa `ddl-auto=update`.

## Verificación

Las pruebas del backend usan H2 en memoria, separada de la base MySQL local:

```bash
cd Backend
sh ./mvnw test
```

Para comprobar Angular desde `Frontend`:

```bash
npm exec --yes --package=node@24 -- node node_modules/@angular/cli/bin/ng.js test --watch=false
npm exec --yes --package=node@24 -- node node_modules/@angular/cli/bin/ng.js build
```

Se cubren búsqueda, cancelación de respuestas antiguas, recuperación ante errores, rutas, subtotal, persistencia del carrito, sesiones independientes, cantidades inválidas, agotados y CORS.

## HU-13: notificación de compra

El módulo `com.example.demo.notificaciones` registra dos correos separados al confirmar un pago de prueba verificado con Stripe: confirmación para el comprador y resumen para administración. Incluyen productos, cantidades, importes, nombre y correo del cliente, dirección y teléfono. Cada correo tiene reintentos independientes y protección contra registros duplicados. El envío está desactivado hasta configurar SMTP; las pruebas de integración verifican el flujo con pagos y remitente simulados, sin entrega a buzones reales.

En bases existentes, respaldar y ejecutar `docs/migrar-notificaciones-dos-correos.sql` con el backend detenido. Configurar el remitente y sus credenciales siguiendo `Backend/application-mail.example.properties`, copiando los valores reales a `Backend/application-local.properties`, ignorado por Git. No usar la contraseña de acceso de la aplicación como credencial SMTP.

Contrato Java, responsabilidades por historia, ejemplo de integración, variables de entorno y comprobaciones pendientes: [Guía de integración HU-13](docs/HU-13-integracion.md).

La versión de Node está indicada en `Frontend/.nvmrc`. Spring Boot administra las versiones de sus starters y del driver MySQL para mantenerlas alineadas ([documentación oficial](https://docs.spring.io/spring-boot/reference/using/build-systems.html)). La interfaz usa signals para actualizarse al recibir las respuestas HTTP ([Angular](https://angular.dev/guide/signals)).

## Restablecer contraseña

En la pantalla de acceso, «¿Olvidaste tu contraseña?» permite solicitar un enlace
al correo de una cuenta activa. La respuesta es la misma para correos registrados,
inexistentes o bloqueados. El trabajo SMTP se ejecuta en segundo plano.

El enlace dura 15 minutos, es de un solo uso y cada nueva solicitud invalida el
anterior. Solo se guarda su hash SHA-256 en `recuperacion_contrasena`. Se comprueba
que las contraseñas coincidan, tengan entre 7 y 64 caracteres (hasta 72 bytes UTF-8
por BCrypt), no contengan controles y sean diferentes de la anterior. Al cambiarla
se revocan las sesiones existentes y se envía un aviso al correo de la cuenta.

Se reutilizan el SMTP y el remitente configurados para los correos de la aplicación.
`APP_PUBLIC_URL` configura el origen confiable del enlace (por defecto
`http://localhost:4200`; usar HTTPS al desplegar). El token viaja en el fragmento de
la URL para no incluirlo en solicitudes de navegación o referentes.

La instancia local limita a tres solicitudes por correo cada 15 minutos, veinte
solicitudes por IP por hora y treinta validaciones/cambios por IP cada 15 minutos.
Los límites se mantienen en memoria; para varias instancias se requiere un almacén
compartido. Las cuentas bloqueadas no pueden recuperar acceso mediante este flujo.
Las pruebas usan H2 y correo capturado en memoria, sin modificar cuentas reales.

## Precios de pedidos pendientes

Los pedidos PENDIENTES se recalculan con los precios vigentes al actualizar un
perfume, consultar el historial o iniciar/retomar el pago. Se actualizan los precios
unitarios, el subtotal y el total, conservando las cantidades, el envío y el descuento.
Si había un intento de pago sin aprobar, se cancela en Stripe y se emite otro con
la cotización vigente y una nueva revisión de idempotencia. La tabla `control_precios`
coordina las actualizaciones del catálogo y la emisión de pagos dentro de la base
de datos para impedir que se publique simultáneamente un intento con precio anterior.

El formulario vuelve a comprobar el importe justo antes de confirmar. Si cambió,
muestra el nuevo total y requiere que el cliente confirme nuevamente. Los pedidos
pagados conservan su precio histórico; tampoco se modifica retroactivamente un
pago que Stripe ya aprobó o está procesando. Si Stripe no permite invalidar un
intento antiguo, se rechaza la modificación del precio y debe reintentarse.
