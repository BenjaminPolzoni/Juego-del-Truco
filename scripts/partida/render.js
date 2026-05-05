import { opcionesDeRespuesta, puedeCantarEnvido, puedeCantarTruco } from "../logic.js";

const BOTONES_ACCION_IDS = [
  "btn-envido",
  "btn-real-envido",
  "btn-falta-envido",
  "btn-truco",
  "btn-retruco",
  "btn-vale4",
  "btn-quiero",
  "btn-no-quiero",
  "btn-respuesta-vale4",
];

export const createRenderer = ({ $, elements, getEstado, getHistorialRonda, onJugarCartaJugador, onAutoGuardar }) => {
  const {
    manoJugadorEl,
    manoBotEl,
    cartaJugadaJEl,
    cartaJugadaBEl,
    mensajeMesa,
    zonaRespuesta,
    btnSalirGuardar,
  } = elements;

  const setBotonVisible = (id, visible) => {
    $(id).classList.toggle("hidden", !visible);
  };

  const setBotonActivo = (id, activo) => {
    $(id).disabled = !activo;
  };

  const actualizarMarcador = () => {
    const estado = getEstado();
    $("pts-jugador").textContent = estado.puntos.jugador;
    $("pts-bot").textContent = estado.puntos.bot;
    $("pts-limite").textContent = estado.ajustes.limite;
    $("num-ronda").textContent = estado.ronda;
    $("num-mano").textContent = estado.manoActual;
  };

  const setMensaje = (txt) => {
    mensajeMesa.textContent = txt;
  };

  const flashPuntos = (quien) => {
    const el = $(quien === "jugador" ? "pts-jugador" : "pts-bot");
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
  };

  const renderizarHistorial = () => {
    const el = $("historial-manos");
    el.innerHTML = "";

    getHistorialRonda().forEach(({ cartaJ, cartaB, resultado }) => {
      const par = document.createElement("div");
      par.className = "hist-par";

      const cartas = document.createElement("div");
      cartas.className = "hist-cartas";

      const imgB = document.createElement("img");
      imgB.src = cartaB.image;
      imgB.className = "hist-carta";
      imgB.alt = cartaB.id;

      const imgJ = document.createElement("img");
      imgJ.src = cartaJ.image;
      imgJ.className = "hist-carta";
      imgJ.alt = cartaJ.id;

      cartas.appendChild(imgB);
      cartas.appendChild(imgJ);

      const badge = document.createElement("span");
      badge.className = `hist-badge ${resultado}`;
      badge.textContent = resultado === "jugador" ? "Ganaste" : resultado === "bot" ? "Bot" : "Empate";

      par.appendChild(cartas);
      par.appendChild(badge);
      el.appendChild(par);
    });
  };

  const mostrarCartaZona = (el, carta) => {
    const img = document.createElement("img");
    img.src = carta.image;
    img.alt = carta.id;
    img.className = "carta-zona";
    el.innerHTML = "";
    el.appendChild(img);
  };

  const limpiarMesaVisual = () => {
    cartaJugadaJEl.innerHTML = "";
    cartaJugadaBEl.innerHTML = "";
  };

  const renderizarMesaActual = () => {
    const estado = getEstado();
    limpiarMesaVisual();
    if (estado?.cartasMesa?.jugador) mostrarCartaZona(cartaJugadaJEl, estado.cartasMesa.jugador);
    if (estado?.cartasMesa?.bot) mostrarCartaZona(cartaJugadaBEl, estado.cartasMesa.bot);
  };

  const renderizarManoJugador = () => {
    const estado = getEstado();
    manoJugadorEl.innerHTML = "";
    estado.cartasJugador.forEach((carta, i) => {
      const img = document.createElement("img");
      img.src = carta.image;
      img.alt = `${carta.value} de ${carta.suit}`;
      img.className = `carta-jugador${carta.jugada ? " jugada" : ""}`;
      if (!carta.jugada) img.addEventListener("click", () => onJugarCartaJugador(i));
      manoJugadorEl.appendChild(img);
    });
  };

  const renderizarManoBot = () => {
    const estado = getEstado();
    manoBotEl.innerHTML = "";
    estado.cartasBot.forEach((carta) => {
      const div = document.createElement("div");
      div.className = `carta-bot-back${carta.jugada ? " jugada" : ""}`;
      manoBotEl.appendChild(div);
    });
  };

  const renderizarAcciones = () => {
    const estado = getEstado();

    if (btnSalirGuardar) {
      btnSalirGuardar.disabled = !estado?.ajustes?.limite || estado.bloqueado || estado.terminada;
    }

    if (estado.bloqueado) {
      BOTONES_ACCION_IDS.forEach((id) => setBotonActivo(id, false));
      zonaRespuesta.classList.add("hidden");
      return;
    }

    const respuesta = opcionesDeRespuesta(estado, "jugador");
    const pendienteTruco = respuesta.respuestaPrioritaria === "truco";

    const puedeEnvido = puedeCantarEnvido(estado, "jugador", "envido");
    const puedeReal = puedeCantarEnvido(estado, "jugador", "real");
    const puedeFalta = puedeCantarEnvido(estado, "jugador", "falta");

    const puedeTrucoBase = !pendienteTruco && puedeCantarTruco(estado, "jugador", 1);
    const puedeRetruco = puedeCantarTruco(estado, "jugador", 2);
    const puedeVale4 = !pendienteTruco && puedeCantarTruco(estado, "jugador", 3);
    const puedeVale4Respuesta = pendienteTruco && respuesta.subirTruco === 3;

    setBotonActivo("btn-envido", puedeEnvido);
    setBotonActivo("btn-real-envido", puedeReal);
    setBotonActivo("btn-falta-envido", puedeFalta);

    setBotonVisible("btn-truco", true);
    setBotonActivo("btn-truco", puedeTrucoBase);

    setBotonVisible("btn-retruco", puedeRetruco);
    setBotonActivo("btn-retruco", puedeRetruco);

    setBotonVisible("btn-vale4", puedeVale4);
    setBotonActivo("btn-vale4", puedeVale4);

    zonaRespuesta.classList.toggle("hidden", !respuesta.respuestaPrioritaria);
    $("btn-quiero").disabled = !respuesta.quiero;
    $("btn-no-quiero").disabled = !respuesta.noQuiero;
    setBotonVisible("btn-respuesta-vale4", puedeVale4Respuesta);
    setBotonActivo("btn-respuesta-vale4", puedeVale4Respuesta);
  };

  const renderizarTodo = () => {
    actualizarMarcador();
    renderizarHistorial();
    renderizarManoJugador();
    renderizarManoBot();
    renderizarAcciones();
    onAutoGuardar();
  };

  const renderizarEstadoLigero = () => {
    actualizarMarcador();
    renderizarAcciones();
    onAutoGuardar();
  };

  return {
    actualizarMarcador,
    flashPuntos,
    limpiarMesaVisual,
    mostrarCartaZona,
    renderizarAcciones,
    renderizarEstadoLigero,
    renderizarHistorial,
    renderizarManoBot,
    renderizarManoJugador,
    renderizarMesaActual,
    renderizarTodo,
    setMensaje,
  };
};
