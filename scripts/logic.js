// ─── Jerarquía de poder ───────────────────────────────────────────────────────
// Define la fuerza de cada carta en el juego Truco. Mayor valor = carta más fuerte.
// Orden específico: Ace de Espadas > Ace de Bastos > 7 de Espadas > 7 de Oros > Treses > Doses > etc.
const POWER_MAP = {
    "ace-swords":   14,  // Marika (carta más fuerte)
    "ace-clubs":    13,  // Ace de Bastos
    "seven-swords": 12,  // 7 de Espadas
    "seven-coins":  11,  // 7 de Oros
    "three-clubs":  10, "three-coins": 10, "three-cups": 10, "three-swords": 10,  // Todos los Treses valen lo mismo
    "two-clubs":     9, "two-coins":    9, "two-cups":    9, "two-swords":    9,  // Todos los Doses
    "ace-cups":      8, "ace-coins":    8,  // Aces de Copas y Monedas (débiles comparados con Ace de Espadas)
    "king-clubs":    7, "king-coins":   7, "king-cups":   7, "king-swords":   7,  // Todos los Reyes
    "knight-clubs":  6, "knight-coins": 6, "knight-cups": 6, "knight-swords": 6,  // Todos los Caballos
    "ten-clubs":     5, "ten-coins":    5, "ten-cups":    5, "ten-swords":    5,   // Todos los Dieces
    "seven-cups":    4, "seven-clubs":  4,  // 7 de Copas y Bastos (los 7 débiles)
    "six-clubs":     3, "six-coins":    3, "six-cups":    3, "six-swords":    3,   // Todos los Seises
    "five-clubs":    2, "five-coins":   2, "five-cups":   2, "five-swords":   2,   // Todos los Cincos
    "four-clubs":    1, "four-coins":   1, "four-cups":   1, "four-swords":   1,   // Todos los Cuatros (débiles)
};

// Valores que suman para calcular envido de una mano.
// Solo los números (Ace=1 a 7=7) puntúan. Figuras (10/J/Q) cuentan como 0 para envido.
const ENVIDO_VALUE = {
    ace: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
    ten: 0, knight: 0, king: 0,  // Las figuras no suman en envido
};

// Valores de cartas usadas para generar el mazo completo.
export const VALUES = ["ace", "two", "three", "four", "five", "six", "seven", "ten", "knight", "king"];
// Palos del mazo español (sin 8 ni 9 para Truco tradicional).
export const SUITS = ["clubs", "coins", "cups", "swords"];

export const ACTORES = ["jugador", "bot"];
export const NOMBRES_TRUCO = ["", "Truco", "Retruco", "Vale Cuatro"];
export const NOMBRES_ENVIDO = {
    envido: "Envido",
    real: "Real Envido",
    falta: "Falta Envido",
};

const ENVIDO_CALL_POINTS = {
    envido: 2,
    real: 3,
};

export const actorOponente = (actor) => (actor === "jugador" ? "bot" : "jugador");
export const actorMano = (esManoJugador) => (esManoJugador ? "jugador" : "bot");

const crearEstadoEnvido = () => ({
    estado: "no-cantado",
    cadena: [],
    puntosEnJuego: 0,
    puntosNoQuerido: 0,
    pendienteRespuesta: null,
    ganador: null,
    cantadoPor: null,
});

const crearEstadoTruco = () => ({
    nivel: 0,
    estado: "no-cantado",
    cantadoPor: null,
    pendienteRespuesta: null,
    puntosNoQuerido: 1,
});

// Genera un mazo completo de 40 cartas y lo mezcla con Fisher-Yates shuffle.
// Cada carta incluye: id, value (ace/two/etc), suit (clubs/coins/etc), power (jerarquía de fuerza), e image (ruta del asset).
export const generarMazo = () => {
    const mazo = [];
    // Construye todas las 40 cartas (10 valores × 4 palos, sin 8 ni 9)
    for (const suit of SUITS) {
        for (const value of VALUES) {
            const key = `${value}-${suit}`;
            mazo.push({
                id: key,
                value,
                suit,
                power: POWER_MAP[key] ?? 0,
                image: `../assets/cards/individual/${value}_of_${suit}.png`,
            });
        }
    }

    // Fisher-Yates: itera desde final hasta inicio intercambiando con índice aleatorio.
    // Garantiza distribución uniforme y mezcla completa.
    for (let i = mazo.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [mazo[i], mazo[j]] = [mazo[j], mazo[i]];
    }
    return mazo;
};

// Divide el mazo mezclado en 3 cartas para el jugador, 3 para el bot, y el resto.
export const repartir = (mazo) => ({
    cartasJugador: mazo.slice(0, 3),  // Primeras 3 cartas → jugador
    cartasBot: mazo.slice(3, 6),      // Siguientes 3 cartas → bot
    resto: mazo.slice(6),              // Cartas restantes (no usadas en esta implementación)
});

// Calcula el valor de envido de un conjunto de cartas.
// Agrupa cartas por palo, suma valores (20 puntos base si hay 2+ del mismo palo, más los 2 valores más altos).
// Retorna el mejor envido disponible (puede haber envido en múltiples palos).
export const calcularEnvido = (cartas) => {
    const porPalo = {};
    // Agrupa cartas por palo y convierte valores a puntos de envido.
    for (const carta of cartas) {
        if (!porPalo[carta.suit]) porPalo[carta.suit] = [];
        porPalo[carta.suit].push(ENVIDO_VALUE[carta.value]);
    }

    let mejor = 0;
    // Para cada palo, calcula su envido (20 + top 2 si hay 2+, o solo el top 1 valor)
    for (const vals of Object.values(porPalo)) {
        const sorted = [...vals].sort((a, b) => b - a);
        const puntos = sorted.length >= 2 ? 20 + sorted[0] + sorted[1] : sorted[0];
        if (puntos > mejor) mejor = puntos;
    }
    return mejor;
};

// Compara dos cartas y retorna quién ganó la mano según su "power" (jerarquía de fuerza en Truco).
export const resolverMano = (cartaJugador, cartaBot) => {
    if (cartaJugador.power > cartaBot.power) return "jugador";
    if (cartaBot.power > cartaJugador.power) return "bot";
    return "empate";  // Si tienen el mismo power (raramente sucede en cartas reales)
};

export const determinarTurnoSalida = (resultadosManos, esManoJugador) => {
    let salida = actorMano(esManoJugador);
    for (const resultado of resultadosManos) {
        if (resultado === "jugador" || resultado === "bot") {
            salida = resultado;
        }
    }
    return salida;
};

// Determina el ganador de una ronda (best-of-3 manos) según los resultados de cada mano.
// Reglas:
//   - Si ganador de 1ª = ganador de 2ª → ronda termina (2 manos ganadas)
//   - Si 2ª es empate → gana quien ganó 1ª (y ronda termina)
//   - Si 3ª es empate → gana quien ganó 1ª
//   - Si todas empatadas → gana quien tiene la "mano" (salida inicial)
export const resolverRonda = (resultadosManos, esManoJugador) => {
    const mano = actorMano(esManoJugador);
    const [primera, segunda, tercera] = resultadosManos;

    if (!primera) {
        return { terminada: false, ganador: null, motivo: "sin-definir", manoFinal: null };
    }

    if (primera !== "empate") {
        // Primera mano ganada (no empate) → se busca 2ª resultado
        if (segunda === primera) {
            return { terminada: true, ganador: primera, motivo: "gano-primeras-dos", manoFinal: 2 };
        }
        if (segunda === "empate") {
            return { terminada: true, ganador: primera, motivo: "segunda-empatada-gana-primera", manoFinal: 2 };
        }
        if (!segunda) {
            return { terminada: false, ganador: null, motivo: "segunda-pendiente", manoFinal: null };
        }
        if (!tercera) {
            return { terminada: false, ganador: null, motivo: "tercera-pendiente", manoFinal: null };
        }
        // Primera y segunda no coinciden → 3ª decide
        if (tercera === "empate") {
            return { terminada: true, ganador: primera, motivo: "tercera-empatada-gana-primera", manoFinal: 3 };
        }
        return { terminada: true, ganador: tercera, motivo: "tercera-define", manoFinal: 3 };
    }

    // Primera mano fue empate → busca ganador en 2ª
    if (!segunda) {
        return { terminada: false, ganador: null, motivo: "segunda-pendiente", manoFinal: null };
    }
    if (segunda !== "empate") {
        return { terminada: true, ganador: segunda, motivo: "segunda-define-tras-empate", manoFinal: 2 };
    }
    if (!tercera) {
        return { terminada: false, ganador: null, motivo: "tercera-pendiente", manoFinal: null };
    }
    // Todas empatadas → gana quien tiene la "mano" (salida)
    if (tercera === "empate") {
        return { terminada: true, ganador: mano, motivo: "todas-empatadas-gana-mano", manoFinal: 3 };
    }
    return { terminada: true, ganador: tercera, motivo: "tercera-define-tras-empates", manoFinal: 3 };
};

export const puntosTruco = (nivel, fueQuerido = true) => {
    if (nivel <= 0) return 1;
    return fueQuerido ? nivel + 1 : nivel;
};

const puntosEnviteBase = (cadena) => cadena.reduce((acc, canto) => acc + (ENVIDO_CALL_POINTS[canto] ?? 0), 0);

export const puntosEnviteNoQuerido = (cadena) => {
    if (!cadena.length) return 0;
    if (cadena.length === 1) return 1;
    return puntosEnviteBase(cadena.slice(0, -1));
};

export const puntosFaltaEnvido = (puntosActuales, limite, ganador) => Math.max(1, limite - puntosActuales[ganador]);

export const puntosEnviteQuerido = (cadena, puntosActuales, limite, ganador) => {
    if (cadena.includes("falta")) {
        return puntosFaltaEnvido(puntosActuales, limite, ganador);
    }
    return puntosEnviteBase(cadena);
};

export const describirEnvite = (cadena) => cadena.map((canto) => NOMBRES_ENVIDO[canto]).join(", ");

export const opcionesEnviteDisponibles = (estado, actor) => {
    const { envido } = estado.estadoCantos;
    const primeraManoNoCerrada = estado.resultadosManos.length === 0;
    if (!primeraManoNoCerrada || ["rechazado", "resuelto"].includes(envido.estado)) return [];

    if (envido.estado === "no-cantado") {
        if (estado.cartasMesa?.[actor]) return [];
        return ["envido", "real", "falta"];
    }

    if (envido.estado !== "pendiente-respuesta" || envido.pendienteRespuesta !== actor) return [];

    const ultima = envido.cadena.at(-1);
    const vecesEnvido = envido.cadena.filter((canto) => canto === "envido").length;

    if (ultima === "falta") return [];
    if (ultima === "real") return ["falta"];
    if (ultima === "envido") {
        return vecesEnvido === 1 ? ["envido", "real", "falta"] : ["real", "falta"];
    }
    return [];
};

export const puedeCantarEnvido = (estado, actor, tipo = "envido") => opcionesEnviteDisponibles(estado, actor).includes(tipo);

export const resolverEnvite = (estado, actor, accion, tantos = null) => {
    const envido = estado.estadoCantos.envido;

    if (accion === "quiero") {
        if (envido.estado !== "pendiente-respuesta" || envido.pendienteRespuesta !== actor || !tantos) {
            return { ok: false };
        }
        const mano = actorMano(estado.esManoJugador);
        const ganador = tantos.jugador === tantos.bot ? mano : (tantos.jugador > tantos.bot ? "jugador" : "bot");
        const puntosGanados = puntosEnviteQuerido(envido.cadena, estado.puntos, estado.ajustes.limite, ganador);
        return {
            ok: true,
            estadoEnvido: {
                ...envido,
                estado: "resuelto",
                pendienteRespuesta: null,
                ganador,
                puntosEnJuego: puntosGanados,
                puntosNoQuerido: puntosEnviteNoQuerido(envido.cadena),
            },
            ganadorPuntos: ganador,
            puntosGanados,
            tantos,
        };
    }

    if (accion === "no-quiero") {
        if (envido.estado !== "pendiente-respuesta" || envido.pendienteRespuesta !== actor) {
            return { ok: false };
        }
        const ganadorPuntos = actorOponente(actor);
        const puntosGanados = puntosEnviteNoQuerido(envido.cadena);
        return {
            ok: true,
            estadoEnvido: {
                ...envido,
                estado: "rechazado",
                pendienteRespuesta: null,
                ganador: ganadorPuntos,
                puntosEnJuego: puntosGanados,
                puntosNoQuerido: puntosGanados,
            },
            ganadorPuntos,
            puntosGanados,
        };
    }

    if (!puedeCantarEnvido(estado, actor, accion)) {
        return { ok: false };
    }

    const cadena = [...envido.cadena, accion];
    return {
        ok: true,
        estadoEnvido: {
            ...envido,
            estado: "pendiente-respuesta",
            cadena,
            puntosEnJuego: puntosEnviteBase(cadena),
            puntosNoQuerido: puntosEnviteNoQuerido(cadena),
            pendienteRespuesta: actorOponente(actor),
            ganador: null,
            cantadoPor: actor,
        },
        descripcion: describirEnvite(cadena),
    };
};

// Valida si un actor (jugador o bot) puede cantar truco de un nivel específico.
// Reglas:
//   - No puede cantarse si hay envido pendiente de respuesta
//   - Truco rechazado o Vale4 aceptado → no hay más escalada posible
//   - Si truco está en pendiente-respuesta: solo el que espera puede subir al siguiente nivel (nivel+1)
//   - Si truco no se ha cantado: solo puede cantarse nivel 1 (inicio)
//   - Si truco ya fue aceptado: solo el otro jugador puede subir
export const puedeCantarTruco = (estado, actor, nivel) => {
    const { envido, truco } = estado.estadoCantos;
    // Si hay envido esperando respuesta, no se puede cantar truco simultáneamente
    if (envido.estado === "pendiente-respuesta") return false;
    // Validar que el nivel pedido esté en rango [1-3]
    if (nivel < 1 || nivel > 3) return false;
    // Si truco fue rechazado o Vale4 ya fue aceptado, se cierra la escalada
    if (truco.estado === "rechazado" || (truco.nivel === 3 && truco.estado === "aceptado")) return false;

    // Si truco está pendiente de respuesta: solo el que espera puede subir al siguiente nivel
    if (truco.estado === "pendiente-respuesta") {
        return truco.pendienteRespuesta === actor && nivel === truco.nivel + 1 && nivel <= 3;
    }

    // Si truco nunca se ha cantado: solo se puede iniciar con nivel 1
    if (truco.estado === "no-cantado") {
        return nivel === 1;
    }

    // Si truco fue aceptado: solo el actor que NO lo cantó puede subir
    if (truco.estado === "aceptado") {
        return actor !== truco.cantadoPor && nivel === truco.nivel + 1 && nivel <= 3;
    }

    return false;
};

// Procesa una acción de truco: "quiero", "no-quiero" o subir a nuevo nivel (1/2/3).
// Retorna { ok, estadoTruco, ganadorPuntos?, puntosGanados?, descripcion? }
export const resolverEscaladaTruco = (estado, actor, accion) => {
    const truco = estado.estadoCantos.truco;

    // Si acción es "quiero": acepta el truco actual, bloquea a ese nivel
    if (accion === "quiero") {
        if (truco.estado !== "pendiente-respuesta" || truco.pendienteRespuesta !== actor) {
            return { ok: false };  // Solo el que espera puede aceptar
        }
        return {
            ok: true,
            estadoTruco: {
                ...truco,
                estado: "aceptado",
                pendienteRespuesta: null,
                // Si no querían: puntos sin +1 (solo el nivel base)
                puntosNoQuerido: puntosTruco(truco.nivel, false),
            },
        };
    }

    // Si acción es "no-quiero": rechaza el truco, gana el que lo cantó con puntos de no querido
    if (accion === "no-quiero") {
        if (truco.estado !== "pendiente-respuesta" || truco.pendienteRespuesta !== actor) {
            return { ok: false };
        }
        // El oponente del que rechaza es quien gana los puntos
        const ganadorPuntos = actorOponente(actor);
        const puntosGanados = puntosTruco(truco.nivel, false);  // Puntos sin aceptar
        return {
            ok: true,
            estadoTruco: {
                ...truco,
                estado: "rechazado",
                pendienteRespuesta: null,
                puntosNoQuerido: puntosGanados,
            },
            ganadorPuntos,  // Quien cantó gana los puntos
            puntosGanados,
        };
    }

    // Si acción es un número (1/2/3): intenta subir a ese nivel
    const nivel = Number(accion);
    // Valida que se pueda cantar ese nivel
    if (!puedeCantarTruco(estado, actor, nivel)) {
        return { ok: false };
    }

    // Crea nuevo estado con nivel subido: nivel pendiente de respuesta del oponente
    return {
        ok: true,
        estadoTruco: {
            ...truco,
            nivel,
            estado: "pendiente-respuesta",
            cantadoPor: actor,  // Quien subió
            pendienteRespuesta: actorOponente(actor),  // Ahora espera al otro
            puntosNoQuerido: puntosTruco(nivel, false),  // Si lo rechaza, gana este monto
        },
        descripcion: NOMBRES_TRUCO[nivel],  // "Truco" / "Retruco" / "Vale Cuatro"
    };
};

export const opcionesDeRespuesta = (estado, actor) => {
    const { envido, truco } = estado.estadoCantos;
    const opciones = {
        quiero: false,
        noQuiero: false,
        envido: [],
        subirTruco: null,
        respuestaPrioritaria: null,
    };

    if (envido.estado === "pendiente-respuesta" && envido.pendienteRespuesta === actor) {
        opciones.quiero = true;
        opciones.noQuiero = true;
        opciones.envido = opcionesEnviteDisponibles(estado, actor);
        opciones.respuestaPrioritaria = "envido";
        return opciones;
    }

    if (truco.estado === "pendiente-respuesta" && truco.pendienteRespuesta === actor) {
        opciones.quiero = true;
        opciones.noQuiero = true;
        const proximoNivel = truco.nivel + 1;
        opciones.subirTruco = proximoNivel <= 3 && puedeCantarTruco(estado, actor, proximoNivel) ? proximoNivel : null;
        opciones.respuestaPrioritaria = "truco";
    }

    return opciones;
};

export const reiniciarRonda = (estado, cartasJugador, cartasBot, esManoJugador = estado.esManoJugador) => ({
    ...estado,
    bloqueado: false,
    terminada: false,
    turno: actorMano(esManoJugador),
    esManoJugador,
    manoInicial: actorMano(esManoJugador),
    manoActual: 1,
    turnoSalidaMano: actorMano(esManoJugador),
    resultadosManos: [],
    ganadorPrimeraMano: null,
    ganadorRonda: null,
    cartasJugador: cartasJugador.map((carta) => ({ ...carta, jugada: false })),
    cartasBot: cartasBot.map((carta) => ({ ...carta, jugada: false })),
    cartasMesa: { jugador: null, bot: null },
    estadoCantos: {
        envido: crearEstadoEnvido(),
        truco: crearEstadoTruco(),
    },
});

export const crearEstado = (limite) => ({
    ajustes: { limite },
    puntos: { jugador: 0, bot: 0 },
    bloqueado: false,
    turno: "jugador",
    ronda: 1,
    esManoJugador: true,
    manoInicial: "jugador",
    manoActual: 1,
    turnoSalidaMano: "jugador",
    resultadosManos: [],
    ganadorPrimeraMano: null,
    ganadorRonda: null,
    cartasJugador: [],
    cartasBot: [],
    cartasMesa: { jugador: null, bot: null },
    estadoCantos: {
        envido: crearEstadoEnvido(),
        truco: crearEstadoTruco(),
    },
    terminada: false,
});
