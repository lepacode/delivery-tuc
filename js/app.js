document.addEventListener('DOMContentLoaded', function () {

    // --- Selección de elementos del DOM ---
    const lightboxOverlay = document.getElementById('lightbox-overlay');
    const lightboxTitle = document.querySelector('.lightbox__title');
    const quantityInput = document.getElementById('quantity-input');
    const btnIncrement = document.getElementById('btn-increment');
    const btnDecrement = document.getElementById('btn-decrement');
    const btnCancel = document.getElementById('btn-cancel');
    const btnAccept = document.getElementById('btn-accept');
    const notesTextarea = document.getElementById('preparation-notes');

    // Elementos del lightbox que a veces ocultaremos
    const notesLabel = document.querySelector('.lightbox__label');
    const notesContainer = document.querySelector('.lightbox__textarea');

    const pedidoDedoImg = document.querySelector('.pedido__dedo');
    const pedidoItemText = document.querySelector('.pedido__texto');
    const successToast = document.getElementById('success-toast');
    const toastBackdrop = document.getElementById('toast-backdrop');
    // Selecciona TODOS los botones de "Agregar a mi pedido"
    const addToCartButtons = document.querySelectorAll('.card__cta');

    // Elementos del nuevo modal de alerta
    const validationAlert = document.getElementById('validation-alert');
    const alertMessage = document.getElementById('alert-message');
    const alertOkBtn = document.getElementById('alert-ok-btn');

    // Variable para guardar temporalmente la info del producto seleccionado
    let currentProductInfo = {};

    // --- Selección para el scroll de categorías ---
    const categoryButtons = document.querySelectorAll('.categoria__item');

    // --- Funciones ---

    function openLightbox(product) {
        // Guardamos la info del producto para usarla al 'Aceptar'
        currentProductInfo = product;

        // 1. Actualizar el título del lightbox
        lightboxTitle.textContent = `¿Qué cantidad de ${product.name}?`;

        // 2. Resetear los valores
        quantityInput.value = 0;
        notesTextarea.value = '';

        // 3. Comprobar si es una bebida para ocultar las notas
        const isDrink = product.category === 'bebidasSinAlcohol' || product.category === 'bebidasConAlcohol';

        if (isDrink) {
            notesLabel.classList.add('hidden');
            notesContainer.classList.add('hidden');
        } else {
            notesLabel.classList.remove('hidden');
            notesContainer.classList.remove('hidden');
        }

        // 3. Mostrar el lightbox
        lightboxOverlay.classList.remove('hidden');
    }

    function closeLightbox() {
        lightboxOverlay.classList.add('hidden');
    }

    function showValidationAlert(message) {
        alertMessage.textContent = message;
        validationAlert.classList.remove('hidden');
    }

    function closeValidationAlert() {
        validationAlert.classList.add('hidden');
    }

    function updateOrderButton() {
        const cart = JSON.parse(localStorage.getItem('miPedido')) || [];
        if (cart.length > 0) {
            pedidoItemText.textContent = `Ver pedidos (${cart.length})`;
            pedidoDedoImg.style.display = 'block'; // Mostramos el dedo si hay pedidos
        } else {
            pedidoItemText.textContent = 'Sin pedidos aún';
            pedidoDedoImg.style.display = 'none'; // Ocultamos el dedo si no hay pedidos
        }
    }

    function showSuccessToast() {
        toastBackdrop.classList.remove('hidden');
        toastBackdrop.classList.add('show');
        successToast.classList.remove('hidden');
        successToast.classList.add('show');

        // Ocultar el toast después de 2.5 segundos
        setTimeout(() => {
            successToast.classList.remove('show');
            toastBackdrop.classList.remove('show');

            // Después de que la animación de opacidad termine (500ms),
            // añadimos la clase .hidden para desactivar completamente los overlays.
            setTimeout(() => {
                toastBackdrop.classList.add('hidden');
                successToast.classList.add('hidden');
            }, 500); // Este tiempo debe coincidir con la duración de la transición en el CSS.
        }, 2500);
    }

    // --- Asignación de Eventos ---

    // Evento para cada botón "AGREGAR A MI PEDIDO"
    addToCartButtons.forEach(button => {
        button.addEventListener('click', function () {
            // Encontrar el elemento .card__item más cercano (el padre de la tarjeta)
            const card = this.closest('.card__item');
            const category = card.id; // Obtenemos la categoría desde el ID de la tarjeta
            // Dentro de esa tarjeta, encontrar el título
            const name = card.querySelector('.card__title').textContent.trim();
            const priceString = card.querySelector('.card__precio').textContent;
            // Convertir el precio de "$5.400" a un número 5400
            const price = parseInt(priceString.replace(/\D/g, ''));

            // Pasamos un objeto con toda la info
            openLightbox({
                id: Date.now(), // Usamos un timestamp como ID único simple
                name,
                price,
                category // Pasamos la categoría
            });
        });
    });

    // Eventos para los botones del lightbox
    btnIncrement.addEventListener('click', () => {
        quantityInput.value = parseInt(quantityInput.value) + 1;
    });

    btnDecrement.addEventListener('click', () => {
        const currentValue = parseInt(quantityInput.value);
        if (currentValue > 0) { // Ahora permite bajar hasta 0
            quantityInput.value = currentValue - 1;
        }
    });

    btnCancel.addEventListener('click', closeLightbox);

    btnAccept.addEventListener('click', () => {
        // --- VALIDACIÓN ---
        const quantity = parseInt(quantityInput.value);
        const notes = notesTextarea.value.trim();

        if (quantity <= 0) {
            showValidationAlert('Por favor, indica la cantidad que deseas agregar.');
            return; // Detiene la ejecución
        }

        // Solo validamos las notas si NO es una bebida
        const isDrink = currentProductInfo.category === 'bebidasSinAlcohol' || currentProductInfo.category === 'bebidasConAlcohol';

        if (!isDrink && notes === '') {
            showValidationAlert('Por favor, dinos cómo quieres que te lo preparemos.');
            return; // Detiene la ejecución
        }

        // --- SI LA VALIDACIÓN PASA ---
        const cart = JSON.parse(localStorage.getItem('miPedido')) || []; // Obtener carrito

        // Crear el objeto del nuevo item
        const newItem = {
            id: currentProductInfo.id,
            name: currentProductInfo.name,
            price: currentProductInfo.price,
            quantity: quantity,
            description: isDrink ? 'Bebida' : notes // Si es bebida, ponemos "Bebida", si no, las notas.
        };

        // Añadir el nuevo item al carrito y guardarlo en localStorage
        cart.push(newItem);
        localStorage.setItem('miPedido', JSON.stringify(cart));

        // Cerrar lightbox y mostrar feedback
        closeLightbox();
        showSuccessToast();
        updateOrderButton();
    });

    // Evento para cerrar el modal de alerta
    alertOkBtn.addEventListener('click', closeValidationAlert);

    // --- Eventos para el scroll suave de categorías ---
    categoryButtons.forEach(button => {
        button.addEventListener('click', function () {
            // 1. Obtener el ID de la categoría desde el botón pulsado.
            const categoryId = this.id;

            // 2. Encontrar la primera tarjeta de producto que coincida con ese ID.
            const targetCard = document.querySelector(`.card__item[id="${categoryId}"]`);

            // 3. Si se encuentra la tarjeta, desplazarse suavemente hacia ella.
            if (targetCard) {
                targetCard.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // --- Inicialización ---
    // Actualizar el botón de pedido al cargar la página
    updateOrderButton();
});