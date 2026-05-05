import { describe, expect, it } from "vitest";
import { determinarTurnoSalida, resolverRonda } from "../scripts/logic.js";

describe("resolverRonda", () => {
    it("con primera empatada y segunda ganada define en segunda", () => {
        expect(resolverRonda(["empate", "bot"], true)).toMatchObject({
            terminada: true,
            ganador: "bot",
            manoFinal: 2,
        });
    });

    it("con primera ganada y segunda empatada gana la primera", () => {
        expect(resolverRonda(["jugador", "empate"], true)).toMatchObject({
            terminada: true,
            ganador: "jugador",
            manoFinal: 2,
        });
    });

    it("con primera repartida, segunda repartida y tercera empatada gana mano", () => {
        expect(resolverRonda(["empate", "empate", "empate"], true)).toMatchObject({
            terminada: true,
            ganador: "jugador",
            manoFinal: 3,
        });
        expect(resolverRonda(["empate", "empate", "empate"], false)).toMatchObject({
            terminada: true,
            ganador: "bot",
            manoFinal: 3,
        });
    });

    it("con primera para uno, segunda para otro y tercera empatada gana la primera", () => {
        expect(resolverRonda(["jugador", "bot", "empate"], true)).toMatchObject({
            terminada: true,
            ganador: "jugador",
            manoFinal: 3,
        });
    });
});

describe("turno de salida", () => {
    it("mantiene el mano cuando hay empate y cambia al ganador cuando corresponde", () => {
        expect(determinarTurnoSalida([], true)).toBe("jugador");
        expect(determinarTurnoSalida(["empate"], true)).toBe("jugador");
        expect(determinarTurnoSalida(["empate", "bot"], true)).toBe("bot");
    });
});
