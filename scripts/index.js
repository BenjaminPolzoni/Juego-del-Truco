
// Fuente de datos y función de render principal.
import { obtenerCartas } from "./endPoints.js";
import { renderizarCartas } from "./cartas.js";

// Cache local del mazo para no regenerarlo en cada acción.
let mazoBase = [];

// Carga el mazo una vez y lo reutiliza en búsquedas/limpieza.
const cargarMazo = async () => {
    if (mazoBase.length > 0) return mazoBase;
    const cartas = await obtenerCartas();
    mazoBase = Array.isArray(cartas) ? cartas : [];
    return mazoBase;
};

// Obtiene los valores seleccionados en checkboxes por nombre.
const getChecked = (name) =>
    [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((el) => el.value);

// Aplica filtros de palo/valor y renderiza el resultado.
const buscar = () => {
    const palos = getChecked("suit");
    const valores = getChecked("value");

    if (palos.length === 0 && valores.length === 0) {
        renderizarCartas(mazoBase, "cards");
        return;
    }

    const filtradas = mazoBase.filter((carta) => {
        const matchPalo = palos.length === 0 || palos.includes(carta.suit);
        const matchValor = valores.length === 0 || valores.includes(carta.value);
        return matchPalo && matchValor;
    });

    renderizarCartas(filtradas, "cards");
};

// Limpia filtros activos y vuelve a mostrar el mazo completo.
const limpiar = () => {
    document.querySelectorAll("#filtros input[type='checkbox']").forEach((cb) => {
        cb.checked = false;
    });
    renderizarCartas(mazoBase, "cards");
};

// Inicialización de la página de cartas.
(async () => {
    await cargarMazo();
    document.getElementById("btn-buscar").addEventListener("click", buscar);
    document.getElementById("btn-limpiar").addEventListener("click", limpiar);
})();
