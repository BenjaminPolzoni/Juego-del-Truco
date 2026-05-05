import {
    generarMazo,
    repartir,
    calcularEnvido,
    resolverMano,
    resolverRonda,
    puntosTruco,
    crearEstado,
    reiniciarRonda,
    resolverEnvite,
    resolverEscaladaTruco,
    opcionesDeRespuesta,
    determinarTurnoSalida,
    describirEnvite,
    NOMBRES_TRUCO,
    NOMBRES_ENVIDO,
} from "./logic.js";
import {
    archivarPartidaActivaComoInconclusa,
} from "./storage.js";
import { $, elements } from "./partida/dom.js";
import { createUXController } from "./partida/ux.js";
import { createRenderer } from "./partida/render.js";
import { createPersistenceController } from "./partida/persistence.js";
import { createBotController } from "./partida/bot.js";

// Estado global que persiste durante toda la partida.

let estado = null;
// Historial de manos jugadas en la ronda actual, para mostrar visualización mini en centro.
// Formato: [{ cartaJ, cartaB, resultado: "jugador"|"bot"|"empate" }, ...]
let historialRonda = [];

const {
    cartaJugadaJEl,
    cartaJugadaBEl,
    mensajeMesa,
    btnSiguiente,
    btnSalirGuardar,
    modalLimite,
    modalFin,
    modalRendirse,
} = elements;

const BOT_DELAY = { min: 700, max: 1250 };
const randomDelay = () => BOT_DELAY.min + Math.random() * (BOT_DELAY.max - BOT_DELAY.min);
const hayPendienteBot = () => opcionesDeRespuesta(estado, "bot").respuestaPrioritaria !== null;
const hayPendienteJugador = () => opcionesDeRespuesta(estado, "jugador").respuestaPrioritaria !== null;
const cartaEnMesa = (actor) => estado.cartasMesa?.[actor];
const cartasDisponiblesBot = () => estado.cartasBot.filter((carta) => !carta.jugada);
const puntosEnvidoActuales = () => ({
    jugador: calcularEnvido(estado.cartasJugador),
    bot: calcularEnvido(estado.cartasBot),
});
const debeResponderBotTrasAccionJugador = () => (
    !estado?.bloqueado
    && !hayPendienteJugador()
    && (estado?.turno === "bot" || hayPendienteBot())
);
const ejecutarSiPartidaSigue = (accion) => {
    if (!estado || estado.terminada) return;
    accion();
};
const diferirSiPartidaSigue = (accion, delay) => setTimeout(() => ejecutarSiPartidaSigue(accion), delay);
const reprogramarBotSiCorresponde = (debeContinuar) => {
    if (debeContinuar && estado.turno === "bot" && !hayPendienteBot() && !hayPendienteJugador() && !estado.bloqueado) {
        programarTurnoBot();
    }
};
const ux = createUXController({ $ });
let botTomarTurno = () => {};
const programarTurnoBot = (delay = randomDelay()) => diferirSiPartidaSigue(() => botTomarTurno(), delay);

const persistence = createPersistenceController({
    getEstado: () => estado,
    getHistorialRonda: () => historialRonda,
    getMensajeMesa: () => mensajeMesa.textContent,
    getChatMensajes: () => ux.getChatMensajes(),
});
const {
    autoGuardar,
    borrarPartidaActiva,
    cancelarAutoGuardado,
    cargarPartidaActiva,
    getUsername,
    guardarPartidaActiva,
    guardarResultado,
} = persistence;

const renderer = createRenderer({
    $,
    elements,
    getEstado: () => estado,
    getHistorialRonda: () => historialRonda,
    onJugarCartaJugador: (idx) => jugarCartaJugador(idx),
    onAutoGuardar: autoGuardar,
});
const {
    actualizarMarcador,
    flashPuntos,
    limpiarMesaVisual,
    mostrarCartaZona,
    renderizarAcciones,
    renderizarEstadoLigero,
    renderizarManoBot,
    renderizarManoJugador,
    renderizarMesaActual,
    renderizarTodo,
    setMensaje,
} = renderer;
const limpiarMesa = () => {
    estado.cartasMesa = { jugador: null, bot: null };
    limpiarMesaVisual();
};
const procesarResultadoEnvite = (resultado) => {
    if (!resultado.ok) return false;
    estado.estadoCantos.envido = resultado.estadoEnvido;

    if (resultado.ganadorPuntos) {
        aplicarPuntos(resultado.ganadorPuntos, resultado.puntosGanados);
        if (resultado.tantos) {
            const { jugador, bot } = resultado.tantos;
            setMensaje(
                resultado.ganadorPuntos === "jugador"
                    ? `${describirEnvite(estado.estadoCantos.envido.cadena)} querido. Vos ${jugador} — Bot ${bot}. +${resultado.puntosGanados}`
                    : `${describirEnvite(estado.estadoCantos.envido.cadena)} querido. Bot ${bot} — Vos ${jugador}. Bot suma +${resultado.puntosGanados}`,
            );
        } else {
            setMensaje(
                `${describirEnvite(estado.estadoCantos.envido.cadena)} no querido. ${resultado.ganadorPuntos === "jugador" ? "Vos" : "Bot"} sumás +${resultado.puntosGanados}`,
            );
        }
        renderizarEstadoLigero();
        verificarFinPartida();
        return true;
    }

    renderizarEstadoLigero();
    return true;
};
const procesarResultadoTruco = (resultado) => {
    if (!resultado.ok) return false;
    estado.estadoCantos.truco = resultado.estadoTruco;

    if (resultado.ganadorPuntos) {
        cerrarRondaYSeguir(
            resultado.ganadorPuntos,
            resultado.puntosGanados,
            resultado.ganadorPuntos === "jugador"
                ? `No quiso el ${NOMBRES_TRUCO[estado.estadoCantos.truco.nivel]}. Sumás +${resultado.puntosGanados}`
                : `No quisiste el ${NOMBRES_TRUCO[estado.estadoCantos.truco.nivel]}. Bot suma +${resultado.puntosGanados}`,
        );
        return true;
    }

    renderizarEstadoLigero();
    return true;
};

const botController = createBotController({
    getEstado: () => estado,
    cartaEnMesa,
    cartasDisponiblesBot,
    hayPendienteBot,
    hayPendienteJugador,
    setMensaje,
    registrarAccion: ux.registrarAccion,
    botResponderChat: ux.botResponderChat,
    procesarResultadoEnvite,
    procesarResultadoTruco,
    renderizarAcciones,
    renderizarManoBot,
    mostrarCartaZona,
    cartaJugadaBEl,
    resolverManoActual: () => resolverManoActual(),
    diferirSiPartidaSigue,
    reprogramarBotSiCorresponde,
});
botTomarTurno = botController.botTomarTurno;

window.addEventListener("beforeunload", () => guardarPartidaActiva());

const verificarFinPartida = () => {
    const { jugador, bot } = estado.puntos;
    const lim = estado.ajustes.limite;
    if (jugador >= lim || bot >= lim) {
        cancelarAutoGuardado();
        estado.bloqueado = true;
        estado.terminada = true;
        estado.turno = null;
        borrarPartidaActiva();
        const gana = jugador >= lim;
        guardarResultado(gana ? "jugador" : "bot");
        $("fin-titulo").textContent = gana ? "¡Ganaste!" : "Perdiste";
        $("fin-puntaje").textContent = `Vos: ${jugador} — Bot: ${bot}`;
        $("btn-jugar-de-nuevo").textContent = "Jugar de nuevo";
        ux.setModalOpen(modalFin, true);
        return true;
    }
    return false;
};

const aplicarPuntos = (ganador, puntos) => {
    estado.puntos[ganador] += puntos;
    flashPuntos(ganador);
    actualizarMarcador();
};

const cerrarRondaYSeguir = (ganador, puntos, mensaje) => {
    estado.bloqueado = true;
    estado.turno = null;
    aplicarPuntos(ganador, puntos);
    ux.registrarAccion(
        ganador === "jugador" ? "gana_ronda" : "pierde_ronda",
        ganador === "jugador"
            ? `Ronda ${estado.ronda}: ganaste +${puntos}`
            : `Ronda ${estado.ronda}: bot ganó +${puntos}`,
    );
    estado.estadoCantos.truco.estado = estado.estadoCantos.truco.estado === "no-cantado" ? "resuelto" : estado.estadoCantos.truco.estado;
    setMensaje(mensaje);
    renderizarAcciones();
    if (!verificarFinPartida()) {
        estado.ronda += 1;
        estado.esManoJugador = !estado.esManoJugador;
        diferirSiPartidaSigue(() => nuevaRonda(), 2000);
    }
};

const resolverRondaCompleta = () => {
    const resolucion = resolverRonda(estado.resultadosManos, estado.esManoJugador);
    if (!resolucion.terminada) return;

    estado.ganadorRonda = resolucion.ganador;
    if (resolucion.ganador === "jugador") ux.botResponderChat("jugador_gana_ronda");
    if (resolucion.ganador === "bot") ux.botResponderChat("bot_gana_ronda");
    const puntos = estado.estadoCantos.truco.estado === "aceptado"
        ? puntosTruco(estado.estadoCantos.truco.nivel, true)
        : 1;

    const detalleTruco = estado.estadoCantos.truco.estado === "aceptado"
        ? ` (${NOMBRES_TRUCO[estado.estadoCantos.truco.nivel]})`
        : "";

    cerrarRondaYSeguir(
        resolucion.ganador,
        puntos,
        resolucion.ganador === "jugador"
            ? `¡Ganaste la ronda${detalleTruco}! +${puntos}`
            : `Bot ganó la ronda${detalleTruco}. +${puntos}`,
    );
};

const prepararSiguienteMano = () => {
    limpiarMesa();
    estado.turno = estado.turnoSalidaMano;
    estado.esperandoSiguienteMano = false;
    btnSiguiente.classList.add("hidden");
    renderizarTodo();

    if (estado.turno === "bot") {
        setMensaje(`Bot abre la ${estado.manoActual}ª mano…`);
        programarTurnoBot();
    } else {
        setMensaje(`Tu turno — ${estado.manoActual}ª mano`);
    }
};

const resolverManoActual = () => {
    const cartaJugador = cartaEnMesa("jugador");
    const cartaBot = cartaEnMesa("bot");
    if (!cartaJugador || !cartaBot) return;

    const resultado = resolverMano(cartaJugador, cartaBot);
    estado.resultadosManos.push(resultado);
    historialRonda.push({ cartaJ: cartaJugador, cartaB: cartaBot, resultado });
    const numMano = estado.resultadosManos.length;
    ux.registrarAccion(
        resultado === "jugador" ? "gana_mano" : resultado === "bot" ? "pierde_mano" : "empate_mano",
        resultado === "jugador"
            ? `Mano ${numMano}: ganaste la mano`
            : resultado === "bot"
                ? `Mano ${numMano}: bot ganó la mano`
                : `Mano ${numMano}: empate`,
    );

    if (estado.resultadosManos.length === 1 && resultado !== "empate") {
        estado.ganadorPrimeraMano = resultado;
    }

    const resolucion = resolverRonda(estado.resultadosManos, estado.esManoJugador);
    if (resolucion.terminada) {
        renderizarTodo();
        setMensaje(
            resultado === "empate"
                ? "La mano terminó empatada. Cerrando ronda…"
                : resultado === "jugador"
                    ? "¡Ganaste la mano! Cerrando ronda…"
                    : "Bot ganó la mano. Cerrando ronda…",
        );
        diferirSiPartidaSigue(() => resolverRondaCompleta(), 850);
        return;
    }

    estado.turnoSalidaMano = determinarTurnoSalida(estado.resultadosManos, estado.esManoJugador);
    estado.manoActual = estado.resultadosManos.length + 1;
    estado.esperandoSiguienteMano = true;
    renderizarTodo();
    setMensaje(
        resultado === "empate"
            ? `Empate en la mano. ${estado.turnoSalidaMano === "jugador" ? "Vos" : "Bot"} salís en la siguiente.`
            : resultado === "jugador"
                ? "¡Ganaste la mano! Prepará la siguiente."
                : "Bot ganó la mano. Prepará la siguiente.",
    );
    btnSiguiente.classList.remove("hidden");
};

const jugarCartaJugador = (idx) => {
    if (estado.bloqueado || estado.turno !== "jugador" || hayPendienteJugador() || hayPendienteBot() || cartaEnMesa("jugador")) return;
    const carta = estado.cartasJugador[idx];
    if (!carta || carta.jugada) return;

    carta.jugada = true;
    ux.registrarAccion("carta_jugador", `Jugaste ${carta.value} de ${carta.suit}`);
    estado.cartasMesa.jugador = carta;
    mostrarCartaZona(cartaJugadaJEl, carta);
    renderizarManoJugador();
    renderizarAcciones();

    if (cartaEnMesa("bot")) {
        setMensaje("Carta jugada. Resolviendo mano…");
        diferirSiPartidaSigue(() => resolverManoActual(), 350);
        return;
    }

    estado.turno = "bot";
    setMensaje("Bot pensando…");
    programarTurnoBot();
};

const cantarEnvidoJugador = (tipo) => {
    if (estado.bloqueado) return;
    const resultado = resolverEnvite(estado, "jugador", tipo);
    if (!procesarResultadoEnvite(resultado)) return;
    ux.registrarAccion("canto_jugador", `Cantaste ${NOMBRES_ENVIDO[tipo]}`);
    setMensaje(`Cantaste ${NOMBRES_ENVIDO[tipo]}. Bot respondiendo…`);
    programarTurnoBot();
};

const cantarTrucoJugador = (nivel) => {
    if (estado.bloqueado) return;
    const resultado = resolverEscaladaTruco(estado, "jugador", nivel);
    if (!procesarResultadoTruco(resultado)) return;
    ux.registrarAccion("canto_jugador", `Cantaste ${NOMBRES_TRUCO[nivel]}`);
    setMensaje(`Cantaste ${NOMBRES_TRUCO[nivel]}. Bot respondiendo…`);
    programarTurnoBot();
};

const responderJugador = (accion) => {
    if (estado.bloqueado) return;
    const respuesta = opcionesDeRespuesta(estado, "jugador");
    if (accion === "quiero" || accion === "no-quiero") {
        ux.registrarAccion("respuesta_jugador", accion === "quiero" ? "Quisiste" : "No quisiste");
    }
    if (respuesta.respuestaPrioritaria === "envido") {
        const tantos = accion === "quiero" ? puntosEnvidoActuales() : null;
        const resultado = resolverEnvite(estado, "jugador", accion, tantos);
        procesarResultadoEnvite(resultado);

        if (resultado.ok && debeResponderBotTrasAccionJugador()) {
            programarTurnoBot();
        }
        return;
    }

    if (respuesta.respuestaPrioritaria === "truco") {
        const resultado = resolverEscaladaTruco(estado, "jugador", accion);
        procesarResultadoTruco(resultado);
        if (!resultado.ok) return;

        if (accion === "quiero") {
            setMensaje(`Aceptaste el ${NOMBRES_TRUCO[estado.estadoCantos.truco.nivel]}.`);
        } else if (Number.isInteger(Number(accion))) {
            setMensaje(`Cantaste ${NOMBRES_TRUCO[Number(accion)]}. Bot respondiendo…`);
        }

        if ((accion === "quiero" || Number.isInteger(Number(accion)))
            && debeResponderBotTrasAccionJugador()) {
            programarTurnoBot();
        }
    }
};

const nuevaRonda = () => {
    const mazo = generarMazo();
    const { cartasJugador, cartasBot } = repartir(mazo);
    estado = reiniciarRonda(estado, cartasJugador, cartasBot, estado.esManoJugador);
    historialRonda = [];
    btnSiguiente.classList.add("hidden");
    limpiarMesa();
    renderizarTodo();
    ux.registrarAccion("nueva_ronda", `— Ronda ${estado.ronda} —`);

    setMensaje(
        estado.turno === "jugador"
            ? "Sos mano: abrís la ronda."
            : "Bot es mano: empieza la ronda.",
    );

    if (estado.turno === "bot") {
        programarTurnoBot();
    }
};

const restaurarPartidaGuardada = () => {
    const partida = cargarPartidaActiva();
    if (!partida?.estado) return false;

    estado = partida.estado;
    historialRonda = partida.historialRonda ?? [];
    modalLimite.classList.add("hidden");
    renderizarTodo();
    renderizarMesaActual();
    setMensaje(partida.mensajeMesa || "Partida reanudada");

    if (!estado.bloqueado && !estado.terminada) {
        const ambasCartasEnMesa = estado.cartasMesa?.jugador && estado.cartasMesa?.bot;
        if (ambasCartasEnMesa) {
            if (estado.esperandoSiguienteMano) {
                btnSiguiente.classList.remove("hidden");
            } else {
                diferirSiPartidaSigue(() => resolverRondaCompleta(), 800);
            }
        } else if (debeResponderBotTrasAccionJugador()) {
            programarTurnoBot();
        }
    }
    return true;
};

btnSiguiente.addEventListener("click", () => {
    prepararSiguienteMano();
});

$("btn-envido").addEventListener("click", () => cantarEnvidoJugador("envido"));
$("btn-real-envido").addEventListener("click", () => cantarEnvidoJugador("real"));
$("btn-falta-envido").addEventListener("click", () => cantarEnvidoJugador("falta"));

$("btn-truco").addEventListener("click", () => cantarTrucoJugador(1));
$("btn-retruco").addEventListener("click", () => cantarTrucoJugador(2));
$("btn-vale4").addEventListener("click", () => cantarTrucoJugador(3));

$("btn-quiero").addEventListener("click", () => responderJugador("quiero"));
$("btn-no-quiero").addEventListener("click", () => responderJugador("no-quiero"));
$("btn-respuesta-vale4").addEventListener("click", () => responderJugador(3));

// Chat (panel derecha de la mano del jugador)
const btnChatEnviar = $("btn-chat-enviar");
if (btnChatEnviar) btnChatEnviar.addEventListener("click", ux.enviarMensajeJugador);
const chatInput = $("chat-input");
if (chatInput) {
    chatInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") ux.enviarMensajeJugador();
    });
}

$("btn-rendirse").addEventListener("click", () => {
    ux.setModalOpen(modalRendirse, true);
});

$("btn-rendirse-cancelar").addEventListener("click", () => {
    ux.setModalOpen(modalRendirse, false);
});

$("btn-rendirse-confirmar").addEventListener("click", () => {
    ux.setModalOpen(modalRendirse, false);
    cancelarAutoGuardado();
    estado.bloqueado = true;
    estado.terminada = true;
    estado.turno = null;
    borrarPartidaActiva();
    guardarResultado("bot", "rendicion");
    $("fin-titulo").textContent = "Te rendiste";
    $("fin-puntaje").textContent = "El bot ganó la partida.";
    $("btn-jugar-de-nuevo").textContent = "Volver al menú";
    ux.setModalOpen(modalFin, true);
});

$("btn-jugar-de-nuevo").addEventListener("click", () => {
    if ($("btn-jugar-de-nuevo").textContent.trim() === "Volver al menú") {
        window.location.href = "../index.html";
        return;
    }
    ux.setModalOpen(modalFin, false);
    modalLimite.classList.remove("hidden");
});

if (btnSalirGuardar) {
    btnSalirGuardar.addEventListener("click", () => {
        if (!guardarPartidaActiva()) return;
        window.location.href = "../index.html";
    });
}

document.querySelectorAll(".btn-limite").forEach((btn) => {
    btn.addEventListener("click", () => {
        const username = getUsername();
        if (username) {
            archivarPartidaActivaComoInconclusa(username);
        }
        estado = crearEstado(parseInt(btn.dataset.pts, 10));
        modalLimite.classList.add("hidden");
        borrarPartidaActiva();
        ux.reiniciarPanelesUX();
        nuevaRonda();
    });
});

restaurarPartidaGuardada();
