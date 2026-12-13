document.addEventListener('DOMContentLoaded', () => {
    // --- ESTADO DE LA APLICACIÓN ---
    let paginaActual = 1;
    let totalPaginas = 1;
    let debounceTimer;
    let timerNotificacion;

    // --- ELEMENTOS DEL DOM ---
    const tablaBody = document.getElementById('tabla-empleados-body');
    const valorMetrica = document.getElementById('valor_metrica');
    const inputBusqueda = document.getElementById('input-busqueda');
    const filtroRol = document.getElementById('filtro-rol');
    const filtroEstado = document.getElementById('filtro-estado');

    // Paginación
    const btnAnterior = document.getElementById('btn-pag-anterior');
    const btnSiguiente = document.getElementById('btn-pag-siguiente');
    const infoPaginacion = document.getElementById('info-paginacion');

    // Modal Editar
    const modalEditarEmpleado = document.getElementById('modal-editar-empleado');
    const btnCerrarModalEditar = document.getElementById('btn-cerrar-modal-editar');
    const btnCancelarModalEditar = document.getElementById('btn-cancelar-modal-editar');
    const formEditarEmpleado = document.getElementById('form-editar-empleado');

    // Cartel Emergente
    const cartelEmergente = document.getElementById('cartel-emergente');
    const cartelTitulo = document.getElementById('cartel-titulo');
    const cartelMensaje = document.getElementById('cartel-mensaje');

    // --- NOTIFICACIONES Y CONFIRMACIONES ---

    function limpiarBotonesCartel() {
        const contenedorBotones = cartelEmergente.querySelector('.cartel-acciones');
        if (contenedorBotones) contenedorBotones.remove();
    }

    function mostrarNotificacion(titulo, mensaje, tiempo = 3000) {
        clearTimeout(timerNotificacion);
        limpiarBotonesCartel();

        cartelTitulo.textContent = titulo;
        cartelMensaje.textContent = mensaje;
        cartelEmergente.style.display = 'block';

        if (tiempo > 0) {
            timerNotificacion = setTimeout(() => {
                ocultarNotificacion();
            }, tiempo);
        }
    }

    function ocultarNotificacion() {
        cartelEmergente.style.display = 'none';
        limpiarBotonesCartel();
    }

    function pedirConfirmacion(titulo, mensaje) {
        return new Promise((resolve) => {
            clearTimeout(timerNotificacion);
            limpiarBotonesCartel();

            cartelTitulo.textContent = titulo;
            cartelMensaje.textContent = mensaje;

            const contenedorBotones = document.createElement('div');
            contenedorBotones.className = 'cartel-acciones';
            contenedorBotones.style.marginTop = '15px';
            contenedorBotones.style.display = 'flex';
            contenedorBotones.style.justifyContent = 'center';
            contenedorBotones.style.gap = '10px';

            contenedorBotones.innerHTML = `
                <button id="btn-confirmar-cartel" class="btn-accion">Confirmar</button>
                <button id="btn-cancelar-cartel" class="btn-accion borrar">Cancelar</button>
            `;

            cartelEmergente.appendChild(contenedorBotones);
            cartelEmergente.style.display = 'block';

            document.getElementById('btn-confirmar-cartel').onclick = () => {
                ocultarNotificacion();
                resolve(true);
            };

            document.getElementById('btn-cancelar-cartel').onclick = () => {
                ocultarNotificacion();
                resolve(false);
            };
        });
    }

    // --- CARGA DE DATOS Y RENDERIZADO ---

    async function cargarEmpleados() {
        try {
            const params = new URLSearchParams({
                pagina: paginaActual,
                buscar: inputBusqueda.value.trim(),
                rol: filtroRol.value === 'todos' ? '' : filtroRol.value,
                activo: filtroEstado.value === 'todos' ? '' : filtroEstado.value
            });

            const respuesta = await fetch(`/api/empleados?${params.toString()}`);
            const data = await respuesta.json();

            if (!respuesta.ok || !data.exito) {
                mostrarNotificacion('Error', data.mensaje || 'Error al obtener empleados.');
                return;
            }

            if (!poblarFiltroRoles(data.roles)) {
                paginaActual = 1;
                cargarEmpleados();
                return;
            }

            if (valorMetrica) valorMetrica.textContent = data.total_items || 0;
            renderizarTabla(data.empleados);

            totalPaginas = data.total_paginas || Math.ceil((data.total_items || 0) / (data.limite || 10)) || 1;
            actualizarPaginacionUI();

        } catch (error) {
            console.error('Error al cargar empleados:', error);
            tablaBody.innerHTML = `
            <tr>
                <td colspan="6">
                    <div class="estado-vacio estado-error">
                        <i class="fa-solid fa-triangle-exclamation"
                        aria-hidden="true"></i>

                        <h3>No se pudo cargar los empleados</h3>

                        <p>Intentá nuevamente en unos instantes.</p>
                    </div>
                </td>
            </tr>
            `;
        }
    }

    function poblarFiltroRoles(roles) {
        if (!filtroRol || !Array.isArray(roles)) return true;

        const rolSeleccionado = filtroRol.value;
        filtroRol.replaceChildren();

        const opcionTodos = document.createElement('option');
        opcionTodos.value = 'todos';
        opcionTodos.textContent = 'Todos los roles';
        filtroRol.appendChild(opcionTodos);

        roles.forEach(rol => {
            if (typeof rol !== 'string' || !rol.trim()) return;
            const opcion = document.createElement('option');
            opcion.value = rol;
            opcion.textContent = rol;
            filtroRol.appendChild(opcion);
        });

        const rolDisponible = Array.from(filtroRol.options)
            .some(opcion => opcion.value === rolSeleccionado)
        filtroRol.value = rolDisponible ? rolSeleccionado : 'todos';
        return rolDisponible;
    }

    function actualizarPaginacionUI() {
        if (infoPaginacion) infoPaginacion.textContent = `Página ${paginaActual} de ${totalPaginas}`;
        if (btnAnterior) btnAnterior.disabled = (paginaActual <= 1);
        if (btnSiguiente) btnSiguiente.disabled = (paginaActual >= totalPaginas);
    }

    function renderizarTabla(empleados) {
        tablaBody.innerHTML = '';

        if (!empleados || empleados.length === 0) {
            tablaBody.innerHTML = `
                <tr>
                    <td colspan="6">
                        <div class="estado-vacio">
                            <i class="fa-solid fa-users"></i>
                            <h3>No se encontraron empleados</h3>
                            <p>No hay empleados que coincidan con los filtros seleccionados.</p>
                        </div>
                    </td>
                </tr>
                `;
            return;
        }

        empleados.forEach(emp => {
            const tr = document.createElement('tr');
        const esActivo = Number(emp.activo) === 1;
        const esAdministrador = emp.rol === 'AD';
        const idEmp = emp.idempleado || emp.id;

        if (!esActivo) {
            tr.classList.add('desactivado');
        }

        // Estructura de la fila
        tr.innerHTML = `
            <td class="texto-izquierda">
                <strong class="nombre-empleado"></strong>
            </td>

            <td class="celda-email texto-izquierda"></td>

            <td class="celda-telefono texto-izquierda"></td>

            <td class="texto-centro">
                <span class="rol-badge"></span>
            </td>

            <td class="texto-centro">
                <span class="estado-badge"></span>
            </td>

            <td class="texto-centro">
                <div class="btn-acciones">
                    ${esActivo
                        ? `<button class="btn-accion btn-editar">
                               Modificar
                           </button>

                           <button class="btn-accion borrar btn-eliminar">
                               Eliminar
                           </button>`

                        : `<button class="btn-accion btn-activar">
                               Reactivar
                           </button>`}
                </div>
            </td>
        `;

        // Nombre
        tr.querySelector('.nombre-empleado').textContent =
            emp.nombre || '-';

        // Correo electrónico
        const celdaEmail = tr.querySelector('.celda-email');
        const email = String(emp.email || '').trim();

        if (email && email !== '-') {

            const enlaceEmail = document.createElement('a');

            enlaceEmail.className = 'enlace-contacto';
            enlaceEmail.href = `mailto:${email}`;
            enlaceEmail.textContent = email;

            celdaEmail.appendChild(enlaceEmail);

        } else {

            celdaEmail.textContent = '—';
            celdaEmail.classList.add('sin-contacto');

        }

        // Teléfono
        const celdaTelefono = tr.querySelector('.celda-telefono');
        const telefono = String(emp.telefono || '').trim();
        const telefonoLimpio = telefono.replace(/\D/g, '');

        if (telefonoLimpio) {

            const enlaceTelefono = document.createElement('a');

            enlaceTelefono.className = 'enlace-contacto';
            enlaceTelefono.href = `https://wa.me/${telefonoLimpio}`;
            enlaceTelefono.target = '_blank';
            enlaceTelefono.rel = 'noopener noreferrer';
            enlaceTelefono.textContent = telefono;

            celdaTelefono.appendChild(enlaceTelefono);

        } else {

            celdaTelefono.textContent = '—';
            celdaTelefono.classList.add('sin-contacto');

        }

        // Rol
        const rolBadge = tr.querySelector('.rol-badge');

        rolBadge.classList.add(
            esAdministrador ? 'administrador' : 'empleado'
        );

        const iconoRol = document.createElement('i');

        iconoRol.className = esAdministrador
            ? 'fa-solid fa-user-shield'
            : 'fa-solid fa-user';

        iconoRol.setAttribute('aria-hidden', 'true');

        rolBadge.append(
            iconoRol,
            document.createTextNode(
                esAdministrador ? 'Administrador' : (emp.rol || '-')
            )
        );

        // Estado
        const estadoBadge = tr.querySelector('.estado-badge');

        estadoBadge.classList.add(
            esActivo ? 'activo' : 'inactivo'
        );

        estadoBadge.textContent =
            esActivo ? 'Activo' : 'Inactivo';

        // Identificadores de los botones
        tr.querySelectorAll('.btn-accion').forEach(boton => {
            boton.dataset.id = idEmp;
        });

        tablaBody.appendChild(tr);
    });
}

    // --- DELEGACIÓN DE EVENTOS EN LA TABLA ---

    tablaBody.addEventListener('click', async (e) => {
        const btnEliminar = e.target.closest('.btn-eliminar');
        const btnEditar = e.target.closest('.btn-editar');
        const btnActivar = e.target.closest('.btn-activar');

        if (btnEliminar) {
            const id = btnEliminar.dataset.id;
            const confirmado = await pedirConfirmacion(
                'Desactivar Empleado',
                '¿Estás seguro de que deseas eliminar o desactivar este empleado?'
            );

            if (confirmado) {
                desactivarEmpleado(id);
            }
        }

        if (btnEditar) {
            const id = btnEditar.dataset.id;
            abrirModalEditar(id);
        }

        if (btnActivar) {
            activarEmpleado(btnActivar.dataset.id);
        }
    });

    async function desactivarEmpleado(id) {
        try {
            const respuesta = await fetch(`/api/empleados/${id}/desactivar`, { method: 'POST' });
            const data = await respuesta.json();

            if (respuesta.ok && data.exito) {
                mostrarNotificacion('Empleado desactivado', data.mensaje || 'Operación realizada con éxito.');
                cargarEmpleados();
            } else {
                mostrarNotificacion('Error', data.mensaje || 'Error al desactivar empleado.');
            }
        } catch (error) {
            console.error('Error al desactivar empleado:', error);
            mostrarNotificacion('Error de red', 'Ocurrió un error al intentar desactivar el empleado.');
        }
    }

    async function activarEmpleado(id) {
        try {
            const respuesta = await fetch(`/api/empleados/${id}/activar`, { method: 'POST' });
            const data = await respuesta.json();

            if (respuesta.ok && data.exito) {
                mostrarNotificacion('Empleado reactivado', data.mensaje || 'El empleado fue reactivado correctamente.');
                cargarEmpleados();
            } else {
                mostrarNotificacion('Error', data.mensaje || 'Error al reactivar empleado.');
            }
        } catch (error) {
            console.error('Error al reactivar empleado:', error);
            mostrarNotificacion('Error de red', 'Ocurrió un error al intentar reactivar al empleado.');
        }
    }

    // --- MANEJO DE MODAL EDITAR ---

    async function abrirModalEditar(id) {
        formEditarEmpleado.dataset.id = id;
        formEditarEmpleado.reset();

        modalEditarEmpleado.classList.add('activo');
        modalEditarEmpleado.style.display = 'flex';

        await cargarDatosEmpleado(id);
    }

    function cerrarModalEditar() {
        modalEditarEmpleado.classList.remove('activo');
        modalEditarEmpleado.style.display = 'none';
        formEditarEmpleado.reset();
        delete formEditarEmpleado.dataset.id;
    }

    if (btnCerrarModalEditar) btnCerrarModalEditar.addEventListener('click', cerrarModalEditar);
    if (btnCancelarModalEditar) btnCancelarModalEditar.addEventListener('click', cerrarModalEditar);

    async function cargarDatosEmpleado(id) {
        try {
            mostrarNotificacion('Cargando...', 'Obteniendo datos del empleado', 0);

            const respuesta = await fetch(`/api/empleados/${id}/editar`);
            const data = await respuesta.json();

            if (!respuesta.ok || !data.exito || !data.empleado) {
                throw new Error(data.mensaje || 'No se pudieron recuperar los datos del empleado.');
            }

            const emp = data.empleado;
            document.getElementById('input-editar-nombre').value = emp.nombre || '';
            document.getElementById('input-editar-email').value = emp.email || '';
            document.getElementById('input-editar-telefono').value = emp.telefono || '';
            document.getElementById('input-editar-rol').value = emp.rol || '';

            ocultarNotificacion();

        } catch (error) {
            console.error('Error al cargar empleado:', error);
            cerrarModalEditar();
            mostrarNotificacion('Error', error.message || 'No se pudieron recuperar los datos del empleado.');
        }
    }

    formEditarEmpleado.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = formEditarEmpleado.dataset.id;
        const empleadoEditado = {
            nombre: document.getElementById('input-editar-nombre').value.trim(),
            email: document.getElementById('input-editar-email').value.trim(),
            telefono: document.getElementById('input-editar-telefono').value.trim(),
            rol: document.getElementById('input-editar-rol').value.trim()
        };

        try {
            const respuesta = await fetch(`/api/empleados/${id}/editar`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(empleadoEditado)
            });

            const data = await respuesta.json();

            if (respuesta.ok && data.exito) {
                mostrarNotificacion('Actualizado', 'Datos actualizados con éxito.');
                cerrarModalEditar();
                cargarEmpleados();
            } else {
                mostrarNotificacion('Error', data.mensaje || 'Error al actualizar empleado.');
            }
        } catch (error) {
            console.error('Error al actualizar empleado:', error);
            mostrarNotificacion('Error de red', 'No se pudo guardar la actualización.');
        }
    });

    // --- EVENTOS DE BÚSQUEDA Y PAGINACIÓN ---

    inputBusqueda.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            paginaActual = 1;
            cargarEmpleados();
        }, 300);
    });

    filtroEstado.addEventListener('change', () => {
        paginaActual = 1;
        cargarEmpleados();
    });

    filtroRol.addEventListener('change', () => {
        paginaActual = 1;
        cargarEmpleados();
    });

    if (btnAnterior) {
        btnAnterior.addEventListener('click', () => {
            if (paginaActual > 1) {
                paginaActual--;
                cargarEmpleados();
            }
        });
    }

    if (btnSiguiente) {
        btnSiguiente.addEventListener('click', () => {
            if (paginaActual < totalPaginas) {
                paginaActual++;
                cargarEmpleados();
            }
        });
    }

    // Cierre de modales haciendo clic fuera del contenido
    window.addEventListener('click', (e) => {
        if (e.target === modalEditarEmpleado) cerrarModalEditar();
    });

    // Carga inicial
    cargarEmpleados();
});