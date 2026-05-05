import { describe, expect, it } from "vitest";
import {
    crearEstado,
    puedeCantarEnvido,
    puntosEnviteNoQuerido,
    puntosEnviteQuerido,
    reiniciarRonda,
    resolverEnvite,
} from "../scripts/logic.js";

const carta = (id, suit, value, power = 0) => ({ id, suit, value, power, image: "" });

const baseEstado = () => reiniciarRonda(
    crearEstado(30),
    [
        carta("seven-swords", "swords", "seven", 12),
        carta("five-swords", "swords", "five", 2),
        carta("king-cups", "cups", "king", 7),
    ],
    [
        carta("seven-coins", "coins", "seven", 11),
        carta("six-coins", "coins", "six", 3),
        carta("four-cups", "cups", "four", 1),
    ],
    true,
);

describe("motor de envido", () => {
    it("permite envido antes de cerrar la primera mano", () => {
        const estado = baseEstado();
        expect(puedeCantarEnvido(estado, "jugador", "envido")).toBe(true);
        estado.resultadosManos = ["jugador"];
        expect(puedeCantarEnvido(estado, "jugador", "envido")).toBe(false);
    });

    it("bloquea iniciar envido si ya jugaste tu carta sin respuesta pendiente", () => {
        const estado = baseEstado();
        estado.cartasMesa.jugador = estado.cartasJugador[0];
        expect(puedeCantarEnvido(estado, "jugador", "envido")).toBe(false);
    });

    it("resuelve empate de envido a favor del mano", () => {
        const estado = baseEstado();
        let result = resolverEnvite(estado, "jugador", "envido");
        estado.estadoCantos.envido = result.estadoEnvido;
        result = resolverEnvite(estado, "bot", "quiero", { jugador: 31, bot: 31 });
        expect(result.ganadorPuntos).toBe("jugador");
        expect(result.puntosGanados).toBe(2);
    });

    it("calcula no querido con puntos acumulados previos", () => {
        expect(puntosEnviteNoQuerido(["envido"])).toBe(1);
        expect(puntosEnviteNoQuerido(["envido", "envido"])).toBe(2);
        expect(puntosEnviteNoQuerido(["envido", "real"])).toBe(2);
        expect(puntosEnviteNoQuerido(["real", "falta"])).toBe(3);
    });

    it("falta envido querido suma hasta el límite del ganador efectivo", () => {
        const estado = baseEstado();
        estado.puntos.jugador = 26;
        let result = resolverEnvite(estado, "jugador", "falta");
        estado.estadoCantos.envido = result.estadoEnvido;
        result = resolverEnvite(estado, "bot", "quiero", { jugador: 33, bot: 29 });
        expect(result.ganadorPuntos).toBe("jugador");
        expect(result.puntosGanados).toBe(4);
        expect(puntosEnviteQuerido(["falta"], { jugador: 26, bot: 10 }, 30, "jugador")).toBe(4);
    });
});
