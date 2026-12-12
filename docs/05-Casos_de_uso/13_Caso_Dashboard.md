# Caso de uso: Consultar pantalla principal (dashboard)

# Actores
- Usuario autenticado (administrador, desarrollador o empleado).

# Precondiciones
- El usuario inició sesión y la sesión contiene `id_usuario`.
- La pantalla principal `/` está disponible.

# Camino básico
1. El usuario abre `/`.
2. El servidor verifica la sesión y renderiza `pantalla_principal.html` con el nombre de usuario.
3. El navegador muestra la fecha actual y ejecuta la carga inicial de datos.
4. JavaScript solicita `GET /api/datos-dashboard`.
5. El servidor valida la sesión y consulta la cantidad de productos y clientes activos, las ventas activas del día, hasta cinco ventas recientes del día y los productos activos con stock bajo.
6. El servidor devuelve las métricas y las filas en formato JSON.
7. El navegador actualiza las tarjetas y las tablas de ventas recientes y alertas de stock.
8. El usuario puede navegar mediante los accesos rápidos disponibles para su tipo de cuenta.
9. El sistema vuelve a solicitar los datos cada 10 segundos mientras la pantalla permanece abierta.

# Caminos alternativos
1.A No hay sesión al abrir `/`
   - El servidor redirige a `/iniciar_sesion`.

1.B La sesión expiró al consultar la API
   - La API responde `401` y el navegador muestra un cartel de error.

1.C Falla la conexión o una consulta a la base de datos
   - La API responde `500`.
   - El navegador informa el problema y conserva la pantalla; una actualización posterior vuelve a intentar cargar los datos.

1.D No hay ventas recientes o productos con stock bajo
   - La tabla correspondiente muestra un mensaje de estado vacío.

1.E Accesos rápidos según el rol
   - Administradores y desarrolladores ven accesos a nueva venta, clientes, inventario y compras.
   - Empleados ven el acceso a nueva venta.

# Postcondiciones
- La pantalla presenta los datos más recientes obtenidos correctamente.
- Las métricas representan productos y clientes activos y ventas activas del día.

# Escenarios de éxito
- El usuario autenticado visualiza el resumen operativo y las tablas.
- Las tablas muestran sus estados vacíos cuando la consulta no devuelve filas.

# Escenarios de fracaso
- Sin sesión: redirección a `/iniciar_sesion`.
- Error de autenticación en la API: `401`.
- Error de base de datos: `500` y cartel de error en la pantalla.
