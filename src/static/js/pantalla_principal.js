document.addEventListener("DOMContentLoaded", () => {
    inicializarFecha();
    obtenerDatosDashboard();

    // Actualizar datos automáticamente cada 10 segundos (10000 ms)
    setInterval(obtenerDatosDashboard, 10000);
});

const puedeGestionarCompras =
    document.body.dataset.puedeGestionarCompras === "true";

// 1. Muestra la fecha actual formateada
function inicializarFecha() {
    const contenedorFecha = document.getElementById("fecha-actual");
    const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const hoy = new Date().toLocaleDateString('es-ES', opciones);
    
    // Capitalizar primera letra de la fecha
    contenedorFecha.textContent = hoy.charAt(0).toUpperCase() + hoy.slice(1);
}

// 2. Consulta la API en Flask y actualiza la pantalla
async function obtenerDatosDashboard() {
    try {
        const respuesta = await fetch('/api/datos-dashboard');
        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.exito) {
            mostrarCartelError(resultado.mensaje || "Error en el servidor de base de datos.");
            return;
        }

        // Si la conexión fue exitosa, ocultamos cualquier alerta previa
        ocultarCartelError();

        // Actualizamos los datos del DOM
        actualizarMetricas(resultado);
        actualizarTablaVentas(resultado.ultimas_ventas);
        actualizarTablaStock(resultado.productos_bajos);

    } catch (error) {
        console.error("Error de conexión:", error);
        mostrarCartelError("Error: No se pudo establecer conexión con el servidor.");
    }
}

// Actualiza las tarjetas superiores
function actualizarMetricas(datos) {
    document.getElementById("valor-stock").textContent = datos.total_productos ?? 0;
    document.getElementById("valor-cliente").textContent = datos.total_clientes ?? 0;
    document.getElementById("valor-venta").textContent = datos.ventas_dia ?? 0;
}

// Renderiza dinámicamente la tabla de últimas ventas
const formatoMoneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});
function actualizarTablaVentas(ventas) {
    const tbody = document.getElementById("tabla-ultimas-ventas");
    tbody.innerHTML = "";

    if (!ventas || ventas.length === 0) {
        tbody.innerHTML = `<tr>
                <td colspan="4">
                    <div class="estado-vacio">
                        <i class="fa-solid fa-receipt"></i>
                        <h3>No hay ventas recientes</h3>
                        <p>Todavía no se registraron ventas durante el día.</p>
                    </div>
                </td>
            </tr>
        `;
    return;
}

    ventas.forEach(venta => {
        // Validar nombre completo del cliente
        let clienteNombre = "Cliente no registrado";
        if (venta.nombre && venta.apellido) {
            clienteNombre = `${venta.nombre} ${venta.apellido}`;
        } else if (venta.nombre) {
            clienteNombre = venta.nombre;
        }

        // Validar total (soporta 'total' o 'precio_total')
        const totalVenta = venta.total ?? venta.precio_total ?? 0;

        // Validar forma de pago
        const formaPago = venta.forma_pago || "No registrado";

        const estado = String(venta.estado);
        const textoEstado = estado === "1"
            ? "Completada"
            : estado === "0" ? "Con deuda" : "Sin estado";

        const claseEstado = estado === "1"
            ? "completada"
            : estado === "0" ? "pendiente" : "desconocido";

        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td class="texto-izquierda"></td>
            <td class="texto-derecha total-venta"></td>
            <td class="texto-centro"></td>
            <td class="texto-centro">
                <span class="estado-badge ${claseEstado}">
                    ${textoEstado}
                </span>
            </td>
        `;

        fila.cells[0].textContent = clienteNombre;
        fila.cells[1].textContent = formatoMoneda.format(Number(totalVenta));
        fila.cells[2].textContent = formaPago;

        tbody.appendChild(fila);
    });
}

// Renderiza dinámicamente la tabla de stock bajo
function actualizarTablaStock(productos) {
    const tbody = document.getElementById("tabla-stock-bajo");
    tbody.innerHTML = "";

    if (!productos || productos.length === 0) {
        tbody.innerHTML = `<tr>
            <td colspan="${puedeGestionarCompras ? 3: 2}">
                <div class="estado-vacio">
                    <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
                    <h3>No hay alertas de stock</h3>
                    <p>Todos los productos cuentan con stock suficiente.</p>    
                </div>
            </td>
        </tr>
    `;
    return;
}

    productos.forEach(prod => {
        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td class="texto-izquierda">${prod.nombre}</td>
            <td class="texto-derecha">${prod.cantidad_actual}</td>
            ${puedeGestionarCompras ? '<td class="texto-centro"><a href="/compras/realizar" class="btn-reponer">Reponer</a></td>' : ""}
        `;
        tbody.appendChild(fila);
    });
}

// 3. Funciones para gestionar el cartel de error
function mostrarCartelError(mensaje) {
    const cartel = document.getElementById("cartel-error");
    const texto = document.getElementById("mensaje-error-texto");
    
    texto.textContent = mensaje;
    cartel.style.display = "flex";
}

function ocultarCartelError() {
    const cartel = document.getElementById("cartel-error");
    cartel.style.display = "none";
}