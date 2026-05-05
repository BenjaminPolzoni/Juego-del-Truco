import {
  NOMBRES_ENVIDO,
  NOMBRES_TRUCO,
  calcularEnvido,
  describirEnvite,
  opcionesDeRespuesta,
  puedeCantarEnvido,
  puedeCantarTruco,
  resolverEnvite,
  resolverEscaladaTruco,
} from "../logic.js";

export const createBotController = ({
  getEstado,
  cartaEnMesa,
  cartasDisponiblesBot,
  hayPendienteBot,
  hayPendienteJugador,
  setMensaje,
  registrarAccion,
  botResponderChat,
  procesarResultadoEnvite,
  procesarResultadoTruco,
  renderizarAcciones,
  renderizarManoBot,
  mostrarCartaZona,
  cartaJugadaBEl,
  resolverManoActual,
  diferirSiPartidaSigue,
  reprogramarBotSiCorresponde,
}) => {
  const puntosEnvidoActuales = () => {
    const estado = getEstado();
    return {
      jugador: calcularEnvido(estado.cartasJugador),
      bot: calcularEnvido(estado.cartasBot),
    };
  };

  const elegirCartaBot = () => {
    const disponibles = cartasDisponiblesBot().sort((a, b) => a.power - b.power);
    const cartaJugador = cartaEnMesa("jugador");
    if (!cartaJugador) return disponibles[Math.floor(disponibles.length / 2)] || disponibles[0];
    return disponibles.find((carta) => carta.power > cartaJugador.power) || disponibles[0];
  };

  const botQuiereTruco = () => {
    const estado = getEstado();
    const disponibles = cartasDisponiblesBot();
    const mejor = Math.max(...disponibles.map((carta) => carta.power), 0);
    const nivel = estado.estadoCantos.truco.nivel;
    const umbral = { 1: 8, 2: 10, 3: 11 }[nivel] ?? 8;
    return mejor >= umbral || Math.random() > 0.62;
  };

  const botQuiereEnvido = () => {
    const tantos = puntosEnvidoActuales();
    return tantos.bot >= 25 || tantos.bot >= tantos.jugador;
  };

  const botResponderEnvite = () => {
    const estado = getEstado();
    const respuesta = opcionesDeRespuesta(estado, "bot");
    if (respuesta.respuestaPrioritaria !== "envido") return { manejado: false, continuarTurno: false };

    const tantos = puntosEnvidoActuales();
    const puedeFalta = respuesta.envido.includes("falta") && tantos.bot >= 31 && (estado.ajustes.limite - estado.puntos.bot) <= 6;
    const puedeReal = respuesta.envido.includes("real") && tantos.bot >= 29 && Math.random() > 0.45;
    const puedeEnvido = respuesta.envido.includes("envido") && tantos.bot >= 27 && Math.random() > 0.5;

    if (puedeFalta) {
      const resultado = resolverEnvite(estado, "bot", "falta");
      procesarResultadoEnvite(resultado);
      registrarAccion("canto_bot", `Bot cantó ${NOMBRES_ENVIDO.falta}`);
      setMensaje(`Bot retruca con ${NOMBRES_ENVIDO.falta}.`);
      return { manejado: true, continuarTurno: false };
    }
    if (puedeReal) {
      const resultado = resolverEnvite(estado, "bot", "real");
      procesarResultadoEnvite(resultado);
      registrarAccion("canto_bot", `Bot cantó ${NOMBRES_ENVIDO.real}`);
      setMensaje(`Bot retruca con ${NOMBRES_ENVIDO.real}.`);
      return { manejado: true, continuarTurno: false };
    }
    if (puedeEnvido) {
      const resultado = resolverEnvite(estado, "bot", "envido");
      procesarResultadoEnvite(resultado);
      registrarAccion("canto_bot", `Bot cantó ${NOMBRES_ENVIDO.envido}`);
      setMensaje(`Bot retruca con ${NOMBRES_ENVIDO.envido}.`);
      return { manejado: true, continuarTurno: false };
    }

    if (botQuiereEnvido()) {
      registrarAccion("respuesta_bot", "Bot quiso el envido");
      procesarResultadoEnvite(resolverEnvite(estado, "bot", "quiero", tantos));
    } else {
      registrarAccion("respuesta_bot", "Bot no quiso el envido");
      procesarResultadoEnvite(resolverEnvite(estado, "bot", "no-quiero"));
    }
    return { manejado: true, continuarTurno: true };
  };

  const botResponderTruco = () => {
    const estado = getEstado();
    const respuesta = opcionesDeRespuesta(estado, "bot");
    if (respuesta.respuestaPrioritaria !== "truco") return { manejado: false, continuarTurno: false };

    if (respuesta.subirTruco && botQuiereTruco() && Math.random() > 0.5) {
      const resultado = resolverEscaladaTruco(estado, "bot", respuesta.subirTruco);
      procesarResultadoTruco(resultado);
      registrarAccion("canto_bot", `Bot cantó ${NOMBRES_TRUCO[respuesta.subirTruco]}`);
      setMensaje(`Bot canta ${NOMBRES_TRUCO[respuesta.subirTruco]}.`);
      botResponderChat("bot_canta_truco");
      return { manejado: true, continuarTurno: false };
    }

    if (botQuiereTruco()) {
      procesarResultadoTruco(resolverEscaladaTruco(estado, "bot", "quiero"));
      registrarAccion("respuesta_bot", "Bot quiso el truco");
      setMensaje(`Bot quiso el ${NOMBRES_TRUCO[estado.estadoCantos.truco.nivel]}.`);
      botResponderChat("bot_acepta_truco");
      return { manejado: true, continuarTurno: true };
    }

    registrarAccion("respuesta_bot", "Bot no quiso el truco");
    botResponderChat("bot_rechaza_truco");
    procesarResultadoTruco(resolverEscaladaTruco(estado, "bot", "no-quiero"));
    return { manejado: true, continuarTurno: false };
  };

  const botPuedeAbrirEnvido = () => {
    const estado = getEstado();
    return estado.resultadosManos.length === 0
      && !cartaEnMesa("bot")
      && !cartaEnMesa("jugador")
      && puedeCantarEnvido(estado, "bot", "envido")
      && puntosEnvidoActuales().bot >= 28
      && Math.random() > 0.35;
  };

  const botPuedeAbrirTruco = () => {
    const estado = getEstado();
    const disponibles = cartasDisponiblesBot();
    const mejor = Math.max(...disponibles.map((carta) => carta.power), 0);
    return !cartaEnMesa("bot") && puedeCantarTruco(estado, "bot", 1) && mejor >= 11 && Math.random() > 0.45;
  };

  const botPuedeSubirTruco = () => {
    const estado = getEstado();
    const proximoNivel = estado.estadoCantos.truco.nivel + 1;
    const disponibles = cartasDisponiblesBot();
    const mejor = Math.max(...disponibles.map((carta) => carta.power), 0);
    return estado.estadoCantos.truco.estado === "aceptado"
      && puedeCantarTruco(estado, "bot", proximoNivel)
      && mejor >= 11
      && Math.random() > 0.52;
  };

  const jugarCartaBot = () => {
    const estado = getEstado();
    if (estado.bloqueado || estado.turno !== "bot" || cartaEnMesa("bot") || hayPendienteBot() || hayPendienteJugador()) return;
    const elegida = elegirCartaBot();
    if (!elegida) return;

    const idx = estado.cartasBot.indexOf(elegida);
    estado.cartasBot[idx].jugada = true;
    estado.cartasMesa.bot = estado.cartasBot[idx];
    mostrarCartaZona(cartaJugadaBEl, estado.cartasMesa.bot);
    renderizarManoBot();
    renderizarAcciones();
    registrarAccion("carta_bot", "Bot jugó una carta");
    botResponderChat("bot_juega");

    if (cartaEnMesa("jugador")) {
      setMensaje("Bot respondió la mano…");
      diferirSiPartidaSigue(() => resolverManoActual(), 450);
    } else {
      estado.turno = "jugador";
      renderizarAcciones();
      setMensaje("Bot abrió la mano — te toca responder");
    }
  };

  const botTomarTurno = () => {
    const estado = getEstado();
    if (estado.bloqueado || estado.terminada) return;
    if (hayPendienteBot()) {
      const envite = botResponderEnvite();
      if (envite.manejado) {
        reprogramarBotSiCorresponde(envite.continuarTurno);
        return;
      }

      const truco = botResponderTruco();
      if (truco.manejado) {
        reprogramarBotSiCorresponde(truco.continuarTurno);
        return;
      }
    }

    if (estado.turno !== "bot" || hayPendienteJugador()) return;

    if (botPuedeAbrirEnvido()) {
      procesarResultadoEnvite(resolverEnvite(estado, "bot", "envido"));
      registrarAccion("canto_bot", "Bot cantó Envido");
      setMensaje("Bot dice: ¡Envido! ¿Querés?");
      botResponderChat("bot_canta_envido");
      return;
    }

    if (botPuedeSubirTruco()) {
      const proximoNivel = estado.estadoCantos.truco.nivel + 1;
      procesarResultadoTruco(resolverEscaladaTruco(estado, "bot", proximoNivel));
      registrarAccion("canto_bot", `Bot cantó ${NOMBRES_TRUCO[proximoNivel]}`);
      setMensaje(`Bot canta ${NOMBRES_TRUCO[proximoNivel]}. ¿Querés?`);
      botResponderChat("bot_canta_truco");
      return;
    }

    if (botPuedeAbrirTruco()) {
      procesarResultadoTruco(resolverEscaladaTruco(estado, "bot", 1));
      registrarAccion("canto_bot", `Bot cantó ${NOMBRES_TRUCO[1]}`);
      setMensaje("Bot dice: ¡Truco! ¿Querés?");
      botResponderChat("bot_canta_truco");
      return;
    }

    jugarCartaBot();
  };

  const notificarGanadorRonda = (ganador) => {
    if (ganador === "jugador") botResponderChat("jugador_gana_ronda");
    if (ganador === "bot") botResponderChat("bot_gana_ronda");
  };

  return {
    botTomarTurno,
    jugarCartaBot,
    notificarGanadorRonda,
  };
};
