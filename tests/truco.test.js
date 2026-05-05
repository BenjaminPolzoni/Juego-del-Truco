import { describe, expect, it } from "vitest";
import {
    crearEstado,
    puedeCantarTruco,
    puntosTruco,
    reiniciarRonda,
    resolverEscaladaTruco,
    resolverRonda,
} from "../scripts/logic.js";

// Helper para crear cartas mínimas de prueba sin depender del mazo completo.
// Solo cargamos los campos que el motor necesita en estos tests.
const carta = (id, suit, value, power = 0) => ({ id, suit, value, power, image: "" });

// Estado base reutilizable para los escenarios de Truco.
// Arranca una ronda nueva a 30 puntos, con el jugador siendo mano.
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

describe("puntos de truco", () => {
    it("asigna puntos correctos para querido y no querido", () => {
        // Verifica la tabla base de puntajes del motor:
        // Truco querido = 2, Retruco querido = 3, Vale Cuatro querido = 4.
        expect(puntosTruco(1, true)).toBe(2);
        expect(puntosTruco(2, true)).toBe(3);
        expect(puntosTruco(3, true)).toBe(4);

        // Verifica la regla de \"no quiero\":
        // quien gana suma el valor de la apuesta anterior.
        expect(puntosTruco(1, false)).toBe(1);
        expect(puntosTruco(2, false)).toBe(2);
        expect(puntosTruco(3, false)).toBe(3);
    });
});

describe("motor de truco", () => {
    it("reinicia el estado transitorio al empezar una ronda nueva", () => {
        // Creamos un estado sucio, simulando que la ronda anterior
        // dejó la partida bloqueada mientras se resolvía una transición.
        const estado = crearEstado(30);
        estado.bloqueado = true;

        // Reiniciamos la ronda con nuevas cartas para ambos jugadores.
        // Esto debe restaurar los flags transitorios del flujo.
        const ronda = reiniciarRonda(
            estado,
            [carta("ace-swords", "swords", "ace", 14)],
            [carta("seven-coins", "coins", "seven", 11)],
            true,
        );

        // La nueva ronda debe quedar habilitada,
        // con el jugador como mano y arrancando en la mano 1.
        expect(ronda.bloqueado).toBe(false);
        expect(ronda.turno).toBe("jugador");
        expect(ronda.manoActual).toBe(1);
    });

    it("permite escalar truco solo al siguiente nivel válido", () => {
        // Empezamos desde un estado limpio, sin cantos previos.
        const estado = baseEstado();

        // Al inicio solo debería poder cantarse Truco.
        // Retruco todavía no es legal porque nadie aceptó/subió nada.
        expect(puedeCantarTruco(estado, "jugador", 1)).toBe(true);
        expect(puedeCantarTruco(estado, "jugador", 2)).toBe(false);

        // El jugador canta Truco y actualizamos el estado
        // con el resultado de la escalada.
        let result = resolverEscaladaTruco(estado, "jugador", 1);
        estado.estadoCantos.truco = result.estadoTruco;

        // Ahora sí el bot puede responder subiendo a Retruco,
        // pero el mismo jugador no puede saltarse la alternancia.
        expect(puedeCantarTruco(estado, "bot", 2)).toBe(true);
        expect(puedeCantarTruco(estado, "jugador", 2)).toBe(false);
    });

    it("vale cuatro querido no cierra la ronda y mantiene nivel 3 aceptado", () => {
        // Simulamos la secuencia completa:
        // jugador canta Truco -> bot sube a Retruco -> jugador sube a Vale Cuatro.
        const estado = baseEstado();
        let result = resolverEscaladaTruco(estado, "jugador", 1);
        estado.estadoCantos.truco = result.estadoTruco;
        result = resolverEscaladaTruco(estado, "bot", 2);
        estado.estadoCantos.truco = result.estadoTruco;
        result = resolverEscaladaTruco(estado, "jugador", 3);
        estado.estadoCantos.truco = result.estadoTruco;
        result = resolverEscaladaTruco(estado, "bot", "quiero");

        // El estado final del canto debe quedar aceptado en nivel 3,
        // sin respuestas pendientes.
        expect(result.estadoTruco).toMatchObject({
            nivel: 3,
            estado: "aceptado",
            pendienteRespuesta: null,
        });

        // Además, Vale Cuatro NO debe cerrar la ronda por sí solo:
        // si van una mano para cada uno, la ronda sigue abierta.
        expect(resolverRonda(["jugador", "bot"], true).terminada).toBe(false);
    });

    it("no querer retruco da 2 y no querer vale cuatro da 3", () => {
        // Caso 1:
        // jugador canta Truco, bot sube a Retruco y jugador no quiere.
        // El bot debe cobrar 2 puntos.
        const estado = baseEstado();
        let result = resolverEscaladaTruco(estado, "jugador", 1);
        estado.estadoCantos.truco = result.estadoTruco;
        result = resolverEscaladaTruco(estado, "bot", 2);
        estado.estadoCantos.truco = result.estadoTruco;
        result = resolverEscaladaTruco(estado, "jugador", "no-quiero");
        expect(result.puntosGanados).toBe(2);
        expect(result.ganadorPuntos).toBe("bot");

        // Caso 2:
        // jugador canta Truco, bot sube a Retruco,
        // jugador retruca a Vale Cuatro y bot no quiere.
        // En ese caso el jugador debe cobrar 3 puntos.
        const otro = baseEstado();
        let step = resolverEscaladaTruco(otro, "jugador", 1);
        otro.estadoCantos.truco = step.estadoTruco;
        step = resolverEscaladaTruco(otro, "bot", 2);
        otro.estadoCantos.truco = step.estadoTruco;
        step = resolverEscaladaTruco(otro, "jugador", 3);
        otro.estadoCantos.truco = step.estadoTruco;
        step = resolverEscaladaTruco(otro, "bot", "no-quiero");
        expect(step.puntosGanados).toBe(3);
        expect(step.ganadorPuntos).toBe("jugador");
    });
});
