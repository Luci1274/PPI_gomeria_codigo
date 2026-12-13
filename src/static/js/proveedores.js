document.addEventListener('DOMContentLoaded', () => {
    // --- ESTADO DE LA APLICACIÓN ---
    let paginaActual = 1;
    let totalPaginas = 1;
    let debounceTimer;
    let timerNotificacion;

    // --- ELEMENTOS DEL DOM ---
    const tablaBody = document.getElementById('tabla-proveedor-body');
    const valorMetrica = document.getElementById('valor_metrica');
    
    // Paginación 👈 AGREGADO
    const btnAnterior = document.getElementById('btn-pag-anterior');
    const btnSiguiente = document.getElementById('btn-pag-siguiente');
    const infoPaginacion = document.getElementById('info-paginacion');

    // Filtros
    const inputBusqueda = document.getElementById('input-busqueda');
    const filtroRubro = document.getElementById('filtro-rubro');
    const filtroEstado = document.getElementById('filtro-estado');
    const filtroCiudad = document.getElementById('filtro-ciudad');

    // Modal Nuevo
    const modalNuevoProveedor = document.getElementById('modal-nuevo-proveedor');
    const btnNuevoProveedor = document.getElementById('btn-nuevo-proveedor');
    const btnCerrarModalNuevo = document.getElementById('btn-cerrar-modal');
    const btnCancelarModalNuevo = document.getElementById('btn-cancelar-modal');
    const formProveedorNuevo = document.querySelector('.modal-cuerpo');

    // Modal Editar
    const formEditarProveedor = document.getElementById('form-editar-proveedor');
    const modalEditarProveedor = document.getElementById('modal-editar-proveedor');
    const btnCerrarModalEditar = document.getElementById('btn-cerrar-modal-editar');
    const btnCancelarModalEditar = document.getElementById('btn-cancelar-modal-editar');

    // Cartel emergente
    const cartelEmergente = document.getElementById('cartel-emergente');
    const cartelTitulo = document.getElementById('cartel-titulo');
    const cartelMensaje = document.getElementById('cartel-mensaje');

    // --- FUNCIONES HELPER DE NOTIFICACIÓN Y CONFIRMACIÓN ---

    function limpiarBotonesCartel() {
        const contenedorBotones = cartelEmergente.querySelector('.cartel-acciones');
        if (contenedorBotones) {
            contenedorBotones.remove();
        }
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

            const btnConfirmar = document.getElementById('btn-confirmar-cartel');
            const btnCancelar = document.getElementById('btn-cancelar-cartel');

            btnConfirmar.onclick = () => {
                ocultarNotificacion();
                resolve(true);
            };

            btnCancelar.onclick = () => {
                ocultarNotificacion();
                resolve(false);
            };
        });
    }

    // --- FUNCIONES PRINCIPALES Y PAGINACIÓN ---

    async function cargarProveedores() {
        try {
            let estadoValor = '';
            if (filtroEstado.value === 'activo') estadoValor = '1';
            if (filtroEstado.value === 'inactivo') estadoValor = '0';
            if (filtroEstado.value === 'todos') estadoValor = '';

            const params = new URLSearchParams({
                pagina: paginaActual,
                buscar: inputBusqueda.value.trim(),
                rubro: filtroRubro.value !== 'todos' ? filtroRubro.value : '',
                activo: estadoValor,
                ciudad: filtroCiudad.value !== 'todos' ? filtroCiudad.value : ''
            });

            const respuesta = await fetch(`/api/proveedores?${params.toString()}`);
            const data = await respuesta.json();

            if (!respuesta.ok || !data.exito) {
                mostrarNotificacion('Error de datos', data.mensaje || 'Error al obtener los datos.');
                if (data.redireccion) window.location.href = data.redireccion;
                return;
            }

            valorMetrica.textContent = data.total_items;
            renderizarTabla(data.proveedores);
            poblarSelectsFiltro(data.rubros, data.ciudades);

            // 👈 CALCULAR Y ACTUALIZAR PAGINACIÓN
            totalPaginas = Math.max(
                1,
                data.total_paginas || Math.ceil((data.total_items || 0) / 10) || 1
            );
            if (paginaActual > totalPaginas) {
                paginaActual = totalPaginas;
                return cargarProveedores();
            }
            actualizarPaginacionUI();

        } catch (error) {
            console.error('Error al cargar proveedores:', error);
            tablaBody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="estado-vacio estado-error">
                        <i class="fa-solid fa-triangle-exclamation"
                        aria-hidden="true"></i>

                        <h3>No se pudo cargar los proveedores</h3>

                        <p>Intentá nuevamente en unos instantes.</p>
                    </div>
                </td>
            </tr>
            `;
        }
    }

    // 👈 FUNCIÓN PARA ACTUALIZAR ESTADO DE BOTONES Y TEXTO
    function actualizarPaginacionUI() {
        if (infoPaginacion) {
            infoPaginacion.textContent = `Página ${paginaActual} de ${totalPaginas}`;
        }
        if (btnAnterior) {
            btnAnterior.disabled = (paginaActual <= 1);
        }
        if (btnSiguiente) {
            btnSiguiente.disabled = (paginaActual >= totalPaginas);
        }
    }

    function renderizarTabla(proveedores) {
        tablaBody.innerHTML = '';

        if (!proveedores || proveedores.length === 0) {
            tablaBody.innerHTML = `
                <tr>
                    <td colspan="8">
                        <div class="estado-vacio">
                            <i class="fa-solid fa-truck"
                            aria-hidden="true"></i>

                            <h3>No se encontraron proveedores</h3>

                            <p>No hay proveedores que coincidan
                            con los filtros seleccionados.</p>
                        </div>
                    </td>
                </tr>
            `;
        return;
    }

        proveedores.forEach(prov => {
            const tr = document.createElement('tr');
            const esActivo = Number(prov.activo) === 1;
            if (!esActivo) {
                tr.classList.add('desactivado');
            }
            const agregarCelda = (texto, clase) => {
                const td = document.createElement('td');
                td.className = clase;
                td.textContent = texto;
                tr.appendChild(td);
                return td;
            };
            const crearBoton = (texto, clase, titulo) => {
                const boton = document.createElement('button');
                boton.type = 'button';
                boton.className = clase;
                boton.dataset.id = String(prov.idproveedor);
                boton.title = titulo;
                boton.textContent = texto;
                return boton;
            };

            agregarCelda(String(prov.idproveedor), 'texto-centro');
            const celdaNombre = agregarCelda('', 'texto-izquierda');
            const nombre = document.createElement('strong');
            nombre.className = 'nombre-proveedor';
            nombre.textContent = prov.nombre || '-';
            const rubro = document.createElement('span');
            rubro.className = 'rubro-proveedor';
            rubro.textContent = prov.rubro || '-';
            celdaNombre.append(nombre, rubro);
            agregarCelda(prov.cuit || '-', 'texto-centro');
            const celdaDireccion = agregarCelda('', 'texto-izquierda');

            const ciudad = document.createElement('span');
            ciudad.className = 'ciudad-proveedor';
            ciudad.textContent = prov.ciudad || '-';

            const direccion = document.createElement('span');
            direccion.className = 'direccion-proveedor';
            direccion.textContent = prov.direccion || '-';

            celdaDireccion.append(direccion, ciudad);

            const celdaTelefono = document.createElement('td');
            celdaTelefono.className = 'texto-izquierda';
            const telefono = String(prov.telefono || '-');
            const telefonoWhatsApp = telefono.replace(/\D/g, '');
            if (telefonoWhatsApp) {
                const enlaceTelefono = document.createElement('a');
                enlaceTelefono.href = `https://wa.me/${telefonoWhatsApp}`;
                enlaceTelefono.target = '_blank';
                enlaceTelefono.rel = 'noopener noreferrer';
                enlaceTelefono.textContent = telefono;
                celdaTelefono.appendChild(enlaceTelefono);
            } else {
                celdaTelefono.textContent = telefono;
            }
            tr.appendChild(celdaTelefono);

            const celdaEmail = document.createElement('td');
            celdaEmail.className = 'texto-izquierda';
            const email = String(prov.mail || '');
            if (email) {
                const enlaceEmail = document.createElement('a');
                enlaceEmail.href = `mailto:${email}`;
                enlaceEmail.textContent = email;
                celdaEmail.appendChild(enlaceEmail);
            } else {
                celdaEmail.textContent = '-';
            }
            tr.appendChild(celdaEmail);

            const celdaEstado = agregarCelda('', 'texto-centro');
            const badgeEstado = document.createElement('span');
            badgeEstado.className = `badge ${esActivo ? 'activo' : 'inactivo'}`;
            badgeEstado.textContent = esActivo ? 'Activo' : 'Inactivo';
            celdaEstado.appendChild(badgeEstado);

            const celdaAcciones = document.createElement('td');
            celdaAcciones.className = 'texto-centro';
            const botonesAccion = document.createElement('div');
            botonesAccion.className = 'botones-accion';
            if (esActivo) {
                botonesAccion.appendChild(crearBoton(
                    'Modificar', 'btn-accion btn-editar', 'Editar'
                ));
                botonesAccion.appendChild(crearBoton(
                    'Eliminar', 'btn-accion borrar btn-eliminar', 'Desactivar'
                ));
            } else {
                botonesAccion.appendChild(crearBoton(
                    'Reactivar', 'btn-accion btn-activar', 'Reactivar'
                ));
            }
            celdaAcciones.appendChild(botonesAccion);
            tr.appendChild(celdaAcciones);

            tablaBody.appendChild(tr);
        });
    }

    async function desactivarProveedor(id) {
        try {
            const respuesta = await fetch(`/proveedores/${id}/desactivar`, {
                method: 'POST'
            });
            const data = await respuesta.json();

            if (respuesta.ok && data.exito) {
                mostrarNotificacion('Proveedor desactivado', data.mensaje || 'El proveedor fue desactivado correctamente.');
                cargarProveedores();
            } else {
                mostrarNotificacion('Error', data.mensaje || 'Error al desactivar el proveedor.');
            }
        } catch (error) {
            console.error('Error al desactivar proveedor:', error);
            mostrarNotificacion('Error de conexión', 'Ocurrió un error al intentar desactivar el proveedor.');
        }
    }

    async function activarProveedor(id) {
        try {
            const respuesta = await fetch(`/api/proveedores/${id}/activar`, { method: 'POST' });
            const data = await respuesta.json();

            if (respuesta.ok && data.exito) {
                mostrarNotificacion('Proveedor reactivado', data.mensaje || 'El proveedor fue reactivado correctamente.');
                cargarProveedores();
            } else {
                mostrarNotificacion('Error', data.mensaje || 'Error al reactivar el proveedor.');
            }
        } catch (error) {
            console.error('Error al reactivar proveedor:', error);
            mostrarNotificacion('Error de conexión', 'Ocurrió un error al intentar reactivar el proveedor.');
        }
    }

    // Delegación de eventos en la tabla
    tablaBody.addEventListener('click', async (e) => {
        const btnEliminar = e.target.closest('.btn-eliminar');
        const btnEditar = e.target.closest('.btn-editar');
        const btnActivar = e.target.closest('.btn-activar');

        if (btnEliminar) {
            const id = btnEliminar.dataset.id;
            
            const confirmado = await pedirConfirmacion(
                'Desactivar Proveedor',
                '¿Estás seguro de que deseas desactivar este proveedor?'
            );

            if (confirmado) {
                desactivarProveedor(id);
            }
        }

        if (btnEditar) {
            const id = btnEditar.dataset.id;
            abrirModalEditarProveedor(id);
        }

        if (btnActivar) {
            activarProveedor(btnActivar.dataset.id);
        }
    });

    function poblarSelectsFiltro(rubros, ciudades) {
        const actualizarOpciones = (select, filas, campo) => {
            const valorSeleccionado = select.value;
            while (select.options.length > 1) {
                select.remove(1);
            }

            const valoresIncluidos = new Set();
            (filas || []).forEach(fila => {
                const valor = String(fila[campo] || '').trim();
                const clave = valor.toLocaleLowerCase();
                if (!valor || valoresIncluidos.has(clave)) return;

                valoresIncluidos.add(clave);
                const option = document.createElement('option');
                option.value = valor;
                option.textContent = valor;
                select.appendChild(option);
            });

            const existeSeleccion = Array.from(select.options)
                .some(option => option.value === valorSeleccionado);
            select.value = existeSeleccion ? valorSeleccionado : 'todos';
        };

        actualizarOpciones(filtroRubro, rubros, 'rubro');
        actualizarOpciones(filtroCiudad, ciudades, 'ciudad');
    }

    // --- EVENTOS DE PAGINACIÓN 👈 AGREGADO ---

    if (btnAnterior) {
        btnAnterior.addEventListener('click', () => {
            if (paginaActual > 1) {
                paginaActual--;
                cargarProveedores();
            }
        });
    }

    if (btnSiguiente) {
        btnSiguiente.addEventListener('click', () => {
            if (paginaActual < totalPaginas) {
                paginaActual++;
                cargarProveedores();
            }
        });
    }

    // --- EVENTOS DE FILTROS Y BÚSQUEDA ---

    inputBusqueda.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            paginaActual = 1;
            cargarProveedores();
        }, 300);
    });

    filtroRubro.addEventListener('change', () => { paginaActual = 1; cargarProveedores(); });
    filtroEstado.addEventListener('change', () => { paginaActual = 1; cargarProveedores(); });
    filtroCiudad.addEventListener('change', () => { paginaActual = 1; cargarProveedores(); });

    // --- MANEJO DEL MODAL NUEVO PROVEEDOR ---

    function abrirModal() {
        modalNuevoProveedor.classList.add('activo'); 
        modalNuevoProveedor.style.display = 'flex';
    }

    function cerrarModal() {
        modalNuevoProveedor.classList.remove('activo');
        modalNuevoProveedor.style.display = 'none';
        formProveedorNuevo.reset();
    }

    btnNuevoProveedor.addEventListener('click', abrirModal);
    btnCerrarModalNuevo.addEventListener('click', cerrarModal);
    btnCancelarModalNuevo.addEventListener('click', cerrarModal);

    window.addEventListener('click', (e) => {
        if (e.target === modalNuevoProveedor) cerrarModal();
    });

    formProveedorNuevo.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nuevoProveedor = {
            nombre: document.getElementById('input-proveedor').value.trim(),
            cuit: document.getElementById('input-cuit').value.trim(),
            telefono: document.getElementById('input-telefono').value.trim(),
            mail: document.getElementById('input-email').value.trim(),
            ciudad: document.getElementById('input-ciudad').value.trim(),
            direccion: document.getElementById('input-direccion').value.trim(),
            rubro: document.getElementById('input-rubro').value.trim()
        };

        try {
            const respuesta = await fetch('/api/proveedores/crear', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevoProveedor)
            });

            const data = await respuesta.json();

            if (respuesta.ok && data.exito) {
                mostrarNotificacion('Proveedor guardado', 'El proveedor se ha guardado exitosamente.');
                cerrarModal();
                cargarProveedores();
            } else {
                mostrarNotificacion(
                    'Error al guardar',
                    data.mensaje || 'No se pudieron guardar los datos del proveedor.'
                );
            }
        } catch (error) {
            console.error('Error al guardar proveedor:', error);
            mostrarNotificacion('Error de red', 'Ocurrió un error en la red al intentar guardar el proveedor.');
        }
    });

    // --- MANEJO DEL MODAL EDITAR PROVEEDOR ---

    async function abrirModalEditarProveedor(id) {
        formEditarProveedor.dataset.id = id; 
        formEditarProveedor.reset();

        modalEditarProveedor.classList.add('activo'); 
        modalEditarProveedor.style.display = 'flex';

        await cargarDatosProveedor(id);
    }

    function cerrarModalEditar() {
        modalEditarProveedor.classList.remove('activo');
        modalEditarProveedor.style.display = 'none';
        formEditarProveedor.reset();
        delete formEditarProveedor.dataset.id;
    }

    btnCerrarModalEditar.addEventListener('click', cerrarModalEditar);
    btnCancelarModalEditar.addEventListener('click', cerrarModalEditar);

    window.addEventListener('click', (e) => {
        if (e.target === modalEditarProveedor) cerrarModalEditar();
    });

    async function cargarDatosProveedor(id) {
        try {
            mostrarNotificacion('Cargando datos', 'Por favor espere...', 0);

            const respuesta = await fetch(`/proveedores/${id}/editar`);
            const data = await respuesta.json();

            if (!respuesta.ok || !data.exito) {
                ocultarNotificacion();
                mostrarNotificacion(
                    'Error al cargar datos',
                    data.mensaje || 'No se pudieron obtener los datos del proveedor.'
                );
                return;
            }

            const prov = data.proveedor || data;
            const setValor = (idInput, valor) => {
                const el = document.getElementById(idInput);
                if (el) {
                    el.value = valor || '';
                } else {
                    console.warn(`Elemento con id ${idInput} no encontrado.`);
                }
            };

            setValor('input-editar-proveedor', prov.nombre);
            setValor('input-editar-cuit', prov.cuit);
            setValor('input-editar-telefono', prov.telefono);
            setValor('input-editar-email', prov.mail);
            setValor('input-editar-ciudad', prov.ciudad);
            setValor('input-editar-direccion', prov.direccion);
            setValor('input-editar-rubro', prov.rubro);

            ocultarNotificacion();

        } catch (error) {
            console.error('Error al cargar datos del proveedor:', error);
            mostrarNotificacion('Error al cargar datos', 'No se pudieron obtener los datos del proveedor. Intente nuevamente.');
        }
    }

    formEditarProveedor.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = formEditarProveedor.dataset.id;
        const proveedorEditado = {
            nombre: document.getElementById('input-editar-proveedor').value.trim(),
            cuit: document.getElementById('input-editar-cuit').value.trim(),
            telefono: document.getElementById('input-editar-telefono').value.trim(),
            mail: document.getElementById('input-editar-email').value.trim(),
            ciudad: document.getElementById('input-editar-ciudad').value.trim(),
            direccion: document.getElementById('input-editar-direccion').value.trim(),
            rubro: document.getElementById('input-editar-rubro').value.trim()
        };

        try {
            const respuesta = await fetch(`/api/proveedores/${id}/editar`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(proveedorEditado)
            });

            const data = await respuesta.json();

            if (respuesta.ok && data.exito) {
                mostrarNotificacion('Proveedor actualizado', 'Los cambios se han guardado correctamente.');
                cerrarModalEditar();
                cargarProveedores();
            } else {
                mostrarNotificacion('Error al actualizar', data.mensaje || 'Error al actualizar el proveedor.');
            }
        } catch (error) {
            console.error('Error al actualizar proveedor:', error);
            mostrarNotificacion('Error de red', 'Ocurrió un error de red al actualizar el proveedor.');
        }
    });

    // Carga inicial
    cargarProveedores();
});