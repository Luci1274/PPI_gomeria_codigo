# Caso de uso: Iniciar sesión

# Actores
- Usuario registrado y activo.

# Precondiciones
- El usuario tiene una cuenta activa.
- La pantalla `/iniciar_sesion` está disponible.

# Camino básico
1. El usuario abre `/iniciar_sesion`.
2. Ingresa nombre de usuario y contraseña, y opcionalmente marca «Recordar».
3. El navegador envía los datos a `POST /api/iniciar_sesion`.
4. El servidor comprueba la conexión a la base de datos y busca una cuenta activa por nombre de usuario.
5. El sistema verifica la contraseña contra el hash almacenado.
6. Si las credenciales coinciden, guarda el ID, nombre y tipo de usuario en la sesión.
7. El servidor configura la permanencia de la sesión según «Recordar» y responde con redirección a `/`.
8. El navegador muestra la confirmación y abre la pantalla principal.

# Caminos alternativos
1.A Credenciales incorrectas o cuenta inactiva
   - El servidor responde `401`.
   - El navegador informa el error y mantiene abierta la pantalla de acceso.

1.B Error al validar credenciales
   - Si la base de datos no está disponible o falla la consulta, el servidor responde `500`.
   - El navegador muestra el mensaje de error.

1.C Sesión no disponible al acceder a una ruta protegida
   - Las páginas redirigen a `/iniciar_sesion`.
   - Las solicitudes API responden `401`.

# Postcondiciones
- En caso de éxito, la sesión contiene `id_usuario`, `nombre_usuario` y `tipo`.
- El usuario puede acceder a las funciones permitidas para su rol.

# Escenarios de éxito
- Una cuenta activa con contraseña válida inicia sesión y llega a `/`.
- La opción «Recordar» se refleja en la configuración de permanencia de la sesión.

# Escenarios de fracaso
- Nombre o contraseña incorrectos, o cuenta inactiva: `401`.
- Base de datos no disponible o fallo al validar credenciales: `500`.
