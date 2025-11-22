/* =========================================
       LÓGICA JAVASCRIPT
       ========================================= */

// --- CONSTANTES Y VARIABLES GLOBALES ---
const WHATSAPP_NUMBER = "5493815411429"; // Número de WhatsApp

// 1. Cargar los datos desde localStorage.
// Si no hay nada, se inicializa como un array vacío [].
let cartData = JSON.parse(localStorage.getItem('miPedido')) || [];


// --- REFERENCIAS AL DOM ---
const listContainer = document.getElementById('js_order_list');
const totalDisplay = document.getElementById('js_total_display');
const finalizeButton = document.getElementById('js_btn_finalize');

// Elementos del lightbox de datos de entrega
const deliveryLightbox = document.getElementById('delivery-info-lightbox');
const recipientNameInput = document.getElementById('recipient-name');
const recipientAddressInput = document.getElementById('recipient-address');
const btnDeliveryCancel = document.getElementById('btn-delivery-cancel');
const btnDeliveryAccept = document.getElementById('btn-delivery-accept');

// Elementos del lightbox de carga
const locationLoadingLightbox = document.getElementById('location-loading-lightbox');

// Elementos del lightbox de permiso de ubicación
const locationPermissionLightbox = document.getElementById('location-permission-lightbox');
const btnPermissionCancel = document.getElementById('btn-permission-cancel');
const btnPermissionAccept = document.getElementById('btn-permission-accept');

// Elementos del lightbox de confirmación de eliminación
const deleteConfirmLightbox = document.getElementById('delete-confirm-lightbox');
const btnDeleteCancel = document.getElementById('btn-delete-cancel');
const btnDeleteConfirm = document.getElementById('btn-delete-confirm');

let itemToDeleteId = null; // Variable para guardar el ID del item a eliminar

// Función para formatear moneda
const formatMoney = (amount) => {
    return '$' + amount.toLocaleString('es-AR');
};

// Renderizar la lista
const renderCart = () => {
    listContainer.innerHTML = '';
    let totalAmount = 0;

    if (cartData.length === 0) {
        listContainer.innerHTML = '<p class="empty_message">No hay productos en el pedido.</p>';
        totalDisplay.textContent = formatMoney(0);
        finalizeButton.disabled = true; // Deshabilitar el botón si no hay productos
        return;
    }

    cartData.forEach(item => {
        const subtotal = item.price * item.quantity;
        totalAmount += subtotal;

        // Crear elemento HTML
        const itemEl = document.createElement('div');
        itemEl.className = 'item_card';
        itemEl.innerHTML = `
                    <div class="item_left_col">
                        <div class="item_name">
                            ${item.name} 
                            <span class="item_quantity_badge">x${item.quantity}</span>
                        </div>
                        <div class="item_desc">${item.description}</div>
                    </div>

                    <div class="item_right_col">
                        <div class="item_price">${formatMoney(subtotal)}</div>
                        <button class="btn_delete" onclick="removeItem(${item.id})" title="Eliminar del pedido">
                            <!-- Icono de Basura SVG inline para no usar librerías -->
                            <svg class="icon_svg" viewBox="0 0 24 24">
                                <path d="M3 6h18v2H3V6zm2 4h14v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V10zm5 2v7h2v-7h-2zm4 0v7h2v-7h-2zM9 4V2h6v2h5v2H4V4h5z"/>
                            </svg>
                        </button>
                    </div>
                `;
        listContainer.appendChild(itemEl);
    });

    totalDisplay.textContent = formatMoney(totalAmount);
    finalizeButton.disabled = false; // Habilitar el botón si hay productos
};

// Acciones

// Esta función ahora solo abre el modal de confirmación
const removeItem = (id) => {
    itemToDeleteId = id; // Guardamos el ID del producto
    deleteConfirmLightbox.classList.remove('hidden'); // Mostramos el lightbox
};

// Función que realmente ejecuta la eliminación
const confirmRemoveItem = () => {
    cartData = cartData.filter(p => p.id !== itemToDeleteId);
    // Actualizar localStorage después de eliminar
    localStorage.setItem('miPedido', JSON.stringify(cartData));
    renderCart();
    // Ocultar el lightbox y limpiar la variable
    deleteConfirmLightbox.classList.add('hidden');
    itemToDeleteId = null;
};

// --- LÓGICA PARA FINALIZAR PEDIDO ---

// Guardaremos los datos del cliente temporalmente
let customerData = {};

const handleFinalizeOrder = () => {
    const name = recipientNameInput.value.trim();
    const address = recipientAddressInput.value.trim();

    // Validación
    if (!name) {
        alert('Por favor, ingresa el nombre de quien recibe.');
        return;
    }
    if (!address) {
        alert('Por favor, ingresa la dirección de entrega.');
        return;
    }

    // Guardar los datos del cliente
    customerData = { name, address };

    // Ocultar el lightbox de datos y mostrar el de permiso de ubicación
    deliveryLightbox.classList.add('hidden');
    locationPermissionLightbox.classList.remove('hidden');
};

/**
 * Construye el mensaje de WhatsApp y redirige al usuario.
 * @param {string|null} locationUrl - La URL de Google Maps.
 * @param {boolean} locationFailed - Indica si el intento de obtener la ubicación falló.
 */
const sendOrderToWhatsApp = (locationUrl = null, locationFailed = false) => {
    // Construir el mensaje
    let message = `*¡Nuevo Pedido!*\n\n`;
    message += `*Para:* ${customerData.name}\n`;
    message += `*Llevar a:* ${customerData.address}\n`;
    if (locationUrl) {
        message += `${locationUrl}\n`;
    } else if (locationFailed) {
        message += `*SIN UBICACION*\n`; // Mensaje explícito de que no hay ubicación
    }
    message += `\n*Detalle del pedido:*\n`;

    let totalAmount = 0;
    cartData.forEach(item => {
        message += `• ${item.name} (x${item.quantity})\n`;
        if (item.description) {
            message += `  - _${item.description}_\n`;
        }
        totalAmount += item.price * item.quantity;
    });

    message += `\n*TOTAL A PAGAR: ${formatMoney(totalAmount)}*`;

    // Crear URL de WhatsApp y redirigir
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    // Limpiar carrito y redirigir
    localStorage.removeItem('miPedido');
    window.location.href = whatsappUrl;
};


const requestLocationAndSend = () => {
    // Ocultar el lightbox de permiso y mostrar el de carga
    locationPermissionLightbox.classList.add('hidden');
    locationLoadingLightbox.classList.remove('hidden');
    // Obtener ubicación
    navigator.geolocation.getCurrentPosition(
        (position) => {
            // --- VALIDACIÓN DE PRECISIÓN ---
            const accuracy = position.coords.accuracy; // Precisión en metros
            const ACCURACY_THRESHOLD = 100; // Umbral máximo de error en metros.

            if (accuracy > ACCURACY_THRESHOLD) {
                // La ubicación es demasiado imprecisa
                sendOrderToWhatsApp(null, true);
                return; // Detenemos el proceso
            }

            // Éxito al obtener ubicación precisa
            const { latitude, longitude } = position.coords;
            const locationUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
            sendOrderToWhatsApp(locationUrl);
        },
        (error) => {
            // Error al obtener ubicación (permiso denegado, timeout, etc.)
            // Se envía el pedido directamente, marcando que la ubicación falló.
            sendOrderToWhatsApp(null, true);
        },
        {
            enableHighAccuracy: true, // Solicitar la máxima precisión posible
            timeout: 15000, // Aumentamos el tiempo de espera a 15 segundos
            maximumAge: 0 // Forzar una nueva lectura de la ubicación
        }
    );
};

// --- ASIGNACIÓN DE EVENTOS ---

// Abrir el lightbox de datos al hacer clic en "Finalizar Pedido"
finalizeButton.addEventListener('click', () => {
    if (cartData.length > 0) {
        deliveryLightbox.classList.remove('hidden');
    }
});

// Botones del lightbox de datos
btnDeliveryCancel.addEventListener('click', () => {
    deliveryLightbox.classList.add('hidden');
});

btnDeliveryAccept.addEventListener('click', handleFinalizeOrder);

// Botones del lightbox de permiso de ubicación
btnPermissionCancel.addEventListener('click', () => {
    // Si el usuario cancela, enviamos el pedido sin ubicación.
    locationPermissionLightbox.classList.add('hidden');

    // Cambiar el texto del lightbox de carga a un mensaje genérico
    document.querySelector('#location-loading-lightbox .lightbox-title').textContent = 'Espere por favor...';

    // Mostramos el spinner de carga para que el usuario sepa que se está procesando.
    locationLoadingLightbox.classList.remove('hidden');
    sendOrderToWhatsApp(null, true); // Enviamos marcando que la ubicación falló/fue denegada.
});
btnPermissionAccept.addEventListener('click', requestLocationAndSend);

// Botones del nuevo lightbox de confirmación de eliminación
btnDeleteCancel.addEventListener('click', () => {
    deleteConfirmLightbox.classList.add('hidden');
    itemToDeleteId = null; // Limpiamos el ID
});

btnDeleteConfirm.addEventListener('click', confirmRemoveItem);

// Hacer que la función removeItem sea accesible globalmente
window.removeItem = removeItem;


// --- INICIALIZACIÓN ---
renderCart();
