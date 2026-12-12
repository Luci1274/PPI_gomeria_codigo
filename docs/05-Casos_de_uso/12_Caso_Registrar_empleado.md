# Caso de uso: Registrar empleado

# Actores
- Usuario no autenticado.

# Precondiciones
- La pantalla `/iniciar_sesion` está disponible.
- El nombre de usuario elegido no está registrado.

# Camino básico
1. El usuario abre `/registrarse` o selecciona «Crear usuario» en `/iniciar_sesion`.
2. Ingresa nombre de usuario y contraseña; el correo y el teléfono son opcionales.
3. El navegador compara la contraseña con su confirmación. Si hay un teléfono, obtiene el número con código internacional.
4. El navegador envía los datos a `POST /api/registrarse`.
5. El servidor comprueba la conexión, valida que nombre y contraseña no estén vacíos y consulta si el nombre ya existe.
6. El sistema genera un hash para la contraseña y crea el empleado con tipo `Empleado`.
7. La base de datos guarda el registro y devuelve su identificador.
8. El servidor responde `200` con redirección a `/iniciar_sesion`.
9. El navegador confirma el registro y vuelve a la pantalla de acceso.

# Caminos alternativos
1.A Las contraseñas no coinciden
   - El navegador muestra un error y no envía la solicitud.

1.B Falta el nombre de usuario o la contraseña
   - El servidor responde `400` y no crea el registro.

1.C El nombre de usuario ya existe
   - El servidor responde `400` y solicita elegir otro nombre.
   - Los nombres de cuentas inactivas también permanecen reservados.

1.D No se puede validar el nombre o falla la base de datos
   - El servidor responde `500` y muestra un error.

# Postcondiciones
- En caso de éxito, existe una cuenta de empleado con la contraseña almacenada como hash.
- El usuario todavía no inició sesión; debe autenticarse desde `/iniciar_sesion`.

# Escenarios de éxito
- El nombre está disponible y se crea el empleado activo con los datos ingresados.
- El correo y teléfono pueden omitirse.

# Escenarios de fracaso
- Confirmación de contraseña distinta: el formulario no se envía.
- Datos obligatorios ausentes o nombre duplicado: `400`.
- Base de datos fuera de línea o fallo de persistencia: `500`.
