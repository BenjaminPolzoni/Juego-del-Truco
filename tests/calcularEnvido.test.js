import { describe, expect, it } from "vitest";
import { calcularEnvido } from "../scripts/logic.js";

const carta = (id, suit, value) => ({ id, suit, value, power: 0, image: "" });

describe("calcularEnvido", () => {
    it("suma 20 + las dos mejores del mismo palo", () => {
        const puntos = calcularEnvido([
            carta("seven-swords", "swords", "seven"),
            carta("five-swords", "swords", "five"),
            carta("king-cups", "cups", "king"),
        ]);
        expect(puntos).toBe(32);
    });

    it("si no hay pareja toma la carta más alta", () => {
        const puntos = calcularEnvido([
            carta("seven-swords", "swords", "seven"),
            carta("five-cups", "cups", "five"),
            carta("king-coins", "coins", "king"),
        ]);
        expect(puntos).toBe(7);
    });
});
