// Renderiza un listado de cartas en el contenedor indicado, con filtros visuales.
// Crea tarjetas clickeables para cada carta con su imagen y descripción.
export const renderizarCartas = (cartas, contenedorId = "cards") => {
    // Obtiene el contenedor DOM donde se van a agregar las cartas
    const contenedor = document.getElementById(contenedorId);
    // Si la vista no tiene contenedor (ej: visitando otra página), cancela para evitar errores
    if (!contenedor) return;

    // Limpia resultado anterior antes de repintar (reutilización de función con diferentes filtros).
    contenedor.innerHTML = "";

    // Itera sobre cada carta del mazo filtrado y crea una tarjeta visual.
    cartas.forEach((carta) => {
        // Crea un div contenedor para cada carta con estilos Tailwind
        const cartaElemento = document.createElement("div");
        cartaElemento.className = "bg-white rounded-xl shadow p-3 flex flex-col items-center cursor-pointer transition-transform hover:scale-105";

        // Muestra imagen real de la carta desde assets y su descripción textual.
        // Usa loading="lazy" para cargar imágenes solo cuando se ven en viewport.
        cartaElemento.innerHTML = `<img src="${carta.image}" alt="${carta.value} de ${carta.suit}" class="w-28 h-auto" loading="lazy" /><p class="mt-2 text-sm font-semibold">${carta.value} de ${carta.suit}</p>`;

        // Agrega la tarjeta completada al contenedor
        contenedor.appendChild(cartaElemento);
    });
};


