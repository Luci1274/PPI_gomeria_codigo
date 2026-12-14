document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMENTOS DE LA INTERFAZ ---
    const tablaBody = document.getElementById('tabla-compras-body');
    const inputBusqueda = document.getElementById('input-busqueda');
    const selectFiltroFecha = document.getElementById('select-filtro-fecha');
    const selectFiltroEstado = document.getElementById('select-filtro-estado');
    const selectFiltroCompleto = document.getElementById('select-filtro-completo');
    const metricaTotalCompras = document.getElementById('metrica-total-compras');
    const metricaTotalProductos = document.getElementById('metrica-total-productos');
    const contenedorPaginacion = document.getElementById('contenedor-paginacion');

    // --- ELEMENTOS DEL CARTEL EMERGENTE ---
    const cartelEmergente = document.getElementById('cartel-emergente');
    const cartelTitulo = document.getElementById('cartel-titulo');
    const cartelMensaje = document.getElementById('cartel-mensaje');
    let timerNotificacion;

    // --- ELEMENTOS DEL MODAL ---
    const modal = document.getElementById('modal-overlay');
    const btnCerrarModal = document.getElementById('btn-cerrar-modal');
    const btnCerrarModalAlt = document.getElementById('btn-cerrar-modal-alt');
    const modalNumCompra = document.getElementById('modal-num-compra');
    const modalFecha = document.getElementById('modal-fecha');
    const modalProveedor = document.getElementById('modal-proveedor');
    const modalTablaBody = document.getElementById('modal-tabla-body');
    const modalTituloAccion = document.getElementById('modal-titulo-accion');
    const modalDescripcion = document.getElementById('modal-descripcion');
    const formCompletarCompra = document.getElementById('form-completar-compra');
    const formIdCompra = document.getElementById('form-id-compra');
    const btnDescargarPdf = document.getElementById('btn-descargar-pdf');
    const btnConfirmarCompletar = document.getElementById('btn-confirmar-completar');
    const modalContenido = document.querySelector('.modal-contenido');
    let compraActual = null;

    let debounceTimer;
    let paginaActual = 1;
    let solicitudActual = 0;

    // --- NOTIFICACIONES Y CONFIRMACIONES ---

    function limpiarBotonesCartel() {
        if (!cartelEmergente) return;
        const contenedorBotones = cartelEmergente.querySelector('.cartel-acciones');
        if (contenedorBotones) contenedorBotones.remove();
    }

    function mostrarNotificacion(titulo, mensaje, tiempo = 3000) {
        if (!cartelEmergente || !cartelTitulo || !cartelMensaje) {
            console.warn(`[${titulo}] ${mensaje}`);
            return;
        }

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
        if (!cartelEmergente) return;
        cartelEmergente.style.display = 'none';
        limpiarBotonesCartel();
        cartelEmergente.setAttribute('role', 'status');
        cartelEmergente.setAttribute('aria-live', 'polite');
    }

    function pedirConfirmacion(titulo, mensaje) {
        return new Promise((resolve) => {
            if (!cartelEmergente || !cartelTitulo || !cartelMensaje) {
                return resolve(confirm(`${titulo}\n\n${mensaje}`));
            }

            clearTimeout(timerNotificacion);
            limpiarBotonesCartel();

            cartelTitulo.textContent = titulo;
            cartelMensaje.textContent = mensaje;
            cartelEmergente.setAttribute('role', 'alertdialog');
            cartelEmergente.setAttribute('aria-live', 'assertive');

            const contenedorBotones = document.createElement('div');
            contenedorBotones.className = 'cartel-acciones';

            const btnConfirmar = document.createElement('button');
            btnConfirmar.type = 'button';
            btnConfirmar.id = 'btn-confirmar-cartel';
            btnConfirmar.className = 'btn-accion';
            btnConfirmar.textContent = 'Confirmar';

            const btnCancelar = document.createElement('button');
            btnCancelar.type = 'button';
            btnCancelar.id = 'btn-cancelar-cartel';
            btnCancelar.className = 'btn-accion borrar';
            btnCancelar.textContent = 'Cancelar';

            contenedorBotones.append(btnConfirmar, btnCancelar);
            cartelEmergente.appendChild(contenedorBotones);
            cartelEmergente.style.display = 'block';

            const finalizar = (confirmado) => {
                window.removeEventListener('keydown', manejarEscape);
                ocultarNotificacion();
                resolve(confirmado);
            };

            const manejarEscape = (event) => {
                if (event.key === 'Escape') finalizar(false);
            };

            btnConfirmar.addEventListener('click', () => finalizar(true), { once: true });
            btnCancelar.addEventListener('click', () => finalizar(false), { once: true });
            window.addEventListener('keydown', manejarEscape);
            btnConfirmar.focus();
        });
    }

    // 1. Cargar listado dinámico desde la API
    async function cargarCompras() {
        const busqueda = inputBusqueda?.value.trim() || '';
        const filtroFecha = selectFiltroFecha?.value || 'todos';
        const filtroEstado = selectFiltroEstado?.value || '1';
        const filtroCompleto = selectFiltroCompleto?.value || 'todos';
        const solicitud = ++solicitudActual;

        const parametros = new URLSearchParams({
            busqueda,
            filtro_fecha: filtroFecha,
            estado: filtroEstado,
            completo: filtroCompleto,
            pagina: paginaActual
        });

        try {
            const response = await fetch(`/api/compras?${parametros}`);
            const data = await response.json();

            if (solicitud !== solicitudActual) return;
            if (!response.ok || !data.Exito) {
                throw new Error(data.mensaje || 'No se pudieron cargar las compras.');
            }

            const paginacion = data.paginacion || {};
            const totalPaginas = Math.max(1, Number(paginacion.total_paginas) || 1);
            const paginaRespuesta = Math.max(1, Number(paginacion.pagina_actual) || 1);

            if (paginaRespuesta > totalPaginas) {
                paginaActual = totalPaginas;
                cargarCompras();
                return;
            }
            paginaActual = paginaRespuesta;

            if (data.resumen) {
                if (metricaTotalCompras) metricaTotalCompras.textContent = data.resumen.total_compras || 0;
                if (metricaTotalProductos) metricaTotalProductos.textContent = data.resumen.total_productos || 0;
            }

            renderizarTabla(data.compras || []);
            renderizarPaginacion(paginaActual, totalPaginas);
        } catch (error) {
            if (solicitud !== solicitudActual) return;
            console.error("Error al cargar compras:", error);
            if (contenedorPaginacion) contenedorPaginacion.replaceChildren();
            if (tablaBody) {
                tablaBody.innerHTML = `
                    <tr>
                        <td colspan="8">
                            <div class="estado-vacio estado-error">
                                <i class="fa-solid fa-triangle-exclamation"
                                aria-hidden="true"></i>

                                <h3>No se pudo cargar las compras</h3>

                                <p>Intentá nuevamente en unos instantes.</p>
                            </div>
                        </td>
                    </tr>
                    `;
            }
            mostrarNotificacion("Error", "No se pudieron obtener las compras del servidor.", 4000);
        }
    }

    // 2. Renderizar filas de la tabla principal
    function renderizarTabla(compras) {
        if (!tablaBody) return;
        tablaBody.innerHTML = '';

        if (compras.length === 0) {
            tablaBody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="estado-vacio">
                        <i class="fa-solid fa-clipboard"
                        aria-hidden="true"></i>
                        <h3>No se encontraron órdenes de compra.</h3>
                        <p>No hay compras que coincidan 
                        con los filtros seleccionados.</p>
                    </div>   
                </td>
            </tr>
            `;
            return;
        }

        compras.forEach(c => {
            const tr = document.createElement('tr');
            const estaActiva = Number(c.estado) === 1;
            tr.innerHTML = `
                <td class="texto-centro">#${c.idcompra || c.id_orden}</td>
                <td class="texto-centro">${c.fecha}</td>
                <td class="texto-izquierda">${c.proveedor || 'Proveedor General'}</td>
                <td class="texto-centro">${c.tipo || '-'}</td>
                <td class="texto-derecha">${c.total_productos || 0} unidades</td>
                <td class="texto-centro"><span class="badge ${estaActiva ? 'activo' : 'inactivo'}">${estaActiva ? 'Activa' : 'Anulada'}</span></td>
                <td class="texto-centro">${Number(c.completo) === 1 ? 'Completa' : 'Incompleta'}</td>
                <td class="texto-centro">
                    <div class="btn-acciones">
                        <button class="btn-accion resumen" data-id="${c.idcompra || c.id_orden}">Ver resumen</button>
                        ${Number(c.completo) === 1 || !estaActiva ? '' : `<button class="btn-accion completar" data-id="${c.idcompra || c.id_orden}">Completar</button>`}
                        ${!estaActiva ? '' : `<button class="btn-accion btn-eliminar" data-id="${c.idcompra || c.id_orden}">Anular</button>`}
                    </div>
                </td>
            `;
            if (!estaActiva) {
                tr.classList.add('desactivado');
            }
            tablaBody.appendChild(tr);
        });
    }

    function renderizarPaginacion(pagina, totalPaginas) {
        if (!contenedorPaginacion) return;
        contenedorPaginacion.replaceChildren();

        if (totalPaginas <= 1) return;

        const crearBoton = (texto, paginaDestino, etiqueta, deshabilitado = false) => {
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'btn-paginacion';
            boton.textContent = texto;
            boton.setAttribute('aria-label', etiqueta);
            boton.disabled = deshabilitado;
            boton.addEventListener('click', () => {
                paginaActual = paginaDestino;
                cargarCompras();
            });
            contenedorPaginacion.appendChild(boton);
        };

        const agregarNumeroPagina = (numero) => {
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = `btn-paginacion ${numero === pagina ? 'activo' : ''}`;
            boton.textContent = numero;
            boton.setAttribute('aria-label', `Página ${numero}`);
            if (numero === pagina) boton.setAttribute('aria-current', 'page');
            boton.addEventListener('click', () => {
                paginaActual = numero;
                cargarCompras();
            });
            contenedorPaginacion.appendChild(boton);
        };

        crearBoton('« Anterior', pagina - 1, 'Página anterior', pagina === 1);

        const inicio = Math.max(1, pagina - 2);
        const fin = Math.min(totalPaginas, pagina + 2);

        if (inicio > 1) {
            agregarNumeroPagina(1);
            if (inicio > 2) {
                const separador = document.createElement('span');
                separador.textContent = '…';
                separador.setAttribute('aria-hidden', 'true');
                contenedorPaginacion.appendChild(separador);
            }
        }

        for (let numero = inicio; numero <= fin; numero++) {
            agregarNumeroPagina(numero);
        }

        if (fin < totalPaginas) {
            if (fin < totalPaginas - 1) {
                const separador = document.createElement('span');
                separador.textContent = '…';
                separador.setAttribute('aria-hidden', 'true');
                contenedorPaginacion.appendChild(separador);
            }
            agregarNumeroPagina(totalPaginas);
        }

        crearBoton('Siguiente »', pagina + 1, 'Página siguiente', pagina === totalPaginas);
    }

    // 3. Delegación de eventos para los botones de las filas
    tablaBody?.addEventListener('click', (e) => {
        const btnResumen = e.target.closest('.resumen');
        const btnEliminar = e.target.closest('.btn-eliminar');
        const btnCompletar = e.target.closest('.completar');

        if (btnResumen) {
            const idCompra = btnResumen.dataset.id;
            verResumenCompra(idCompra);
        }

        if (btnEliminar) {
            const idCompra = btnEliminar.dataset.id;
            anularCompra(idCompra);
        }

        if (btnCompletar) {
            const idCompra = btnCompletar.dataset.id;
            verResumenCompra(idCompra, true);
        }
    });

    // 4. Ver Resumen
    async function verResumenCompra(idCompra, modoCompletar = false) {
        try {
            const response = await fetch(`/api/compras/${idCompra}/detalle`);
            const data = await response.json();

            if (!response.ok || !data.exito) {
                mostrarNotificacion("Atención", data.mensaje || "Ocurrió un error al obtener el detalle de la compra.", 4000);
                return;
            }

            compraActual = data.compra;
            const items = data.items || [];

            // Llenar datos de la cabecera del modal
            if (modalTituloAccion) modalTituloAccion.textContent = modoCompletar ? 'Completar' : 'Resumen';
            if (modalDescripcion) {
                modalDescripcion.textContent = modoCompletar
                    ? 'Ingresa la cantidad recibida de cada producto.'
                    : 'Detalles completos de la orden de compra';
            }
            if (modalNumCompra) modalNumCompra.textContent = compraActual.idcompra || compraActual.id_orden;
            if (modalFecha) modalFecha.textContent = compraActual.fecha || '-';
            if (modalProveedor) modalProveedor.textContent = compraActual.nombre_proveedor?.trim() || compraActual.proveedor || 'Proveedor General';
            if (formIdCompra) formIdCompra.value = compraActual.idcompra || compraActual.id_orden;
            if (btnConfirmarCompletar) btnConfirmarCompletar.hidden = !modoCompletar;

            // Llenar la tabla de productos del modal
            if (modalTablaBody) {
                modalTablaBody.replaceChildren();

                if (items.length === 0) {
                    modalTablaBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No hay ítems registrados en esta compra</td></tr>`;
                } else {
                    items.forEach(item => {
                        const tr = document.createElement('tr');
                        const celdas = [
                            item.producto_nombre || item.producto || '-',
                            item.tipo || '-',
                            item.cantidad_pedida ?? '-',
                        ];

                        celdas.forEach((valor, indice) => {
                            const td = document.createElement('td');
                            td.textContent = valor;
                            if (indice === 0) td.classList.add('texto-izquierda');
                            if (indice >= 2) td.classList.add('texto-derecha');
                            tr.appendChild(td);
                        });

                        const celdaRecibida = document.createElement('td');
                        celdaRecibida.classList.add('texto-derecha');
                        if (modoCompletar) {
                            const idItem = document.createElement('input');
                            idItem.type = 'hidden';
                            idItem.name = 'iditem_compra';
                            idItem.value = item.iditem_compra;

                            const cantidadRecibida = document.createElement('input');
                            cantidadRecibida.type = 'number';
                            cantidadRecibida.name = 'cantidad_recibida';
                            cantidadRecibida.className = 'cantidad-recibida-input';
                            cantidadRecibida.min = '0';
                            cantidadRecibida.step = '1';
                            cantidadRecibida.required = true;
                            cantidadRecibida.value = Number(item.cantidad_entregada) || 0;
                            cantidadRecibida.setAttribute('aria-label', `Cantidad recibida de ${item.producto_nombre || item.producto || 'producto'}`);

                            celdaRecibida.append(idItem, cantidadRecibida);
                        } else {
                            celdaRecibida.textContent = item.cantidad_entregada ?? '-';
                        }
                        tr.appendChild(celdaRecibida);
                        modalTablaBody.appendChild(tr);
                    });
                }
            }

            abrirModal();

        } catch (error) {
            console.error("Error al cargar detalle de compra:", error);
            mostrarNotificacion("Error", "No se pudo cargar la información de la compra.", 4000);
        }
    }

    formCompletarCompra?.addEventListener('submit', async event => {
        event.preventDefault();
        if (!formCompletarCompra.reportValidity() || !btnConfirmarCompletar) return;

        btnConfirmarCompletar.disabled = true;
        try {
            const response = await fetch(formCompletarCompra.action, {
                method: 'POST',
                body: new FormData(formCompletarCompra)
            });
            const data = await response.json();

            if (!response.ok || !data.exito) {
                throw new Error(data.mensaje || 'No se pudo completar la compra.');
            }

            cerrarModal();
            mostrarNotificacion('Éxito', data.mensaje || 'Compra completada exitosamente.', 3000);
            await cargarCompras();
        } catch (error) {
            console.error('Error al completar compra:', error);
            mostrarNotificacion('Error', error.message || 'No se pudo completar la compra.', 4000);
        } finally {
            btnConfirmarCompletar.disabled = false;
        }
    });

    // 5. Anular / Eliminar Orden de Compra
    async function anularCompra(idCompra) {
        const confirmado = await pedirConfirmacion(
            "Anular Orden de Compra",
            `¿Está seguro de que desea anular la orden de compra #${idCompra}?`
        );

        if (!confirmado) return;

        try {
            const response = await fetch(`/api/compras/anular/${idCompra}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            const data = await response.json();

            if (response.ok && data.exito) {
                mostrarNotificacion("Éxito", "La orden de compra fue anulada correctamente.", 3000);
                await cargarCompras();
            } else {
                mostrarNotificacion("Error", data.mensaje || "No se pudo anular la orden de compra.", 4000);
            }
        } catch (error) {
            console.error("Error al anular compra:", error);
            mostrarNotificacion("Error", "Ocurrió un fallo al intentar anular la orden de compra.", 4000);
        }
    }

    // 6. Control del Modal
    function abrirModal() { modal?.classList.add('activo'); }
    function cerrarModal() { modal?.classList.remove('activo'); }

    btnCerrarModal?.addEventListener('click', cerrarModal);
    btnCerrarModalAlt?.addEventListener('click', cerrarModal);
    window.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });

    // 7. Eventos de los filtros
    inputBusqueda?.addEventListener('input', () => {
        paginaActual = 1;
        solicitudActual++;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(cargarCompras, 300);
    });

    selectFiltroFecha?.addEventListener('change', () => {
        paginaActual = 1;
        cargarCompras();
    });
    selectFiltroEstado?.addEventListener('change', () => {
        paginaActual = 1;
        cargarCompras();
    });
    selectFiltroCompleto?.addEventListener('change', () => {
        paginaActual = 1;
        cargarCompras();
    });

    
    // --- REGISTRO ÚNICO DEL BOTÓN DE PDF (Fuera de verResumenCompra) ---
    btnDescargarPdf?.addEventListener('click', async () => {
        if (!modalContenido) return;
        
        const { jsPDF } = window.jspdf;
        
        // Ocultar temporalmente la botonera para que no salga en la captura
        const botonera = modalContenido.querySelector('.btn-acciones');
        if (botonera) botonera.style.display = 'none';

        try {
            // Renderizar solo el cuadro blanco del modal
            const canvas = await html2canvas(modalContenido, { scale: 2 });
            const imgData = canvas.toDataURL('image/png');

            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfAncho = pdf.internal.pageSize.getWidth();
            // Calcular el alto proporcional manteniendo el aspecto
            const pdfAlto = (canvas.height * pdfAncho) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfAncho, pdfAlto);

            const numOrden = compraActual?.idcompra || compraActual?.id_orden || 'orden';
            const proveedor = compraActual?.nombre_proveedor || compraActual?.proveedor || 'proveedor';

            pdf.save(`orden-compra-${numOrden}-${proveedor}.pdf`);
        } catch (err) {
            console.error("Error al generar PDF:", err);
            mostrarNotificacion("Error", "No se pudo generar el documento PDF.", 4000);
        } finally {
            // Restaurar la visibilidad de los botones
            if (botonera) botonera.style.display = 'flex';
        }
    });
    
    // Carga inicial
    cargarCompras();
});
