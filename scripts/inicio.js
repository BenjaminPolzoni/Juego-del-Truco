// Registra acciones de los botones de inicio según callbacks recibidos.
export const iniciarPagina = ({ onMostrarCartas, onNuevaPartida }) => {
    const botonMostrar = document.getElementById("btn-iniciar");
    const botonNuevaPartida = document.getElementById("btn-nueva-partida");

    // Acción para mostrar todo el mazo.
    if (botonMostrar) {
        botonMostrar.addEventListener("click", onMostrarCartas);
    }

    // Acción para generar una nueva partida.
    if (botonNuevaPartida) {
        botonNuevaPartida.addEventListener("click", onNuevaPartida);
    }
};
