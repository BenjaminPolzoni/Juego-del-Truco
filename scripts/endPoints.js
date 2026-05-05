import { VALUES, SUITS } from "./logic.js";

// Construye y retorna un mazo completo de 40 cartas con su ruta de imagen.
// NO consume API: genera rutas locales apuntando a archivos en /assets/cards/individual/
export const obtenerCartas = () => {
    const cartas = [];
    for (const suit of SUITS) {
        for (const value of VALUES) {
            cartas.push({
                value,
                suit,
                image: `../assets/cards/individual/${value}_of_${suit}.png`,
            });
        }
    }
    return cartas;
};
