const FRASES_BOT_CHAT = {
  generico: [
    "Jajaja, no te confundas.",
    "Uh... complicado.",
    "¿Estás seguro?",
    "Ta bien, ta bien.",
    "Yo calladito gano más.",
    "Dale nomás.",
    "No me rompas, estoy pensando.",
    "¿Eso era todo?",
    "Seguimos.",
    "Qué nervioso que estás, ¿no?",
  ],
  bot_juega: [
    "Tomá esa.",
    "¿Cómo te quedó el ojo?",
    "Ahí va la mía.",
    "No te la esperabas.",
    "Eso se llama truco.",
  ],
  bot_canta_truco: [
    "¡Truco! ¿O te asustás?",
    "A ver qué hacés con eso.",
    "Dale, aceptá si podés.",
    "¡Truco, truco, truco!",
  ],
  bot_acepta_truco: [
    "¡Quiero! Jugamos.",
    "No me achico.",
    "Venga ese truco.",
    "¡A ganar!",
  ],
  bot_rechaza_truco: [
    "No, gracias. Me cuido.",
    "Esta vez paso.",
    "Prefiero sumar de a poco.",
  ],
  bot_canta_envido: [
    "¡Envido! ¿Tenés los puntos?",
    "¿Querés envido? Dale.",
    "A ver qué tenés.",
  ],
  bot_gana_ronda: [
    "¿Y? ¿Cómo les fue?",
    "Gracias, gracias.",
    "¡Joya!",
    "Punto para mí.",
  ],
  jugador_gana_ronda: [
    "Bueno, esta fue tuya.",
    "No me acostumbres.",
    "Una golondrina no hace verano.",
    "Te dejo ganar una.",
  ],
};

const COLORES_LOG = {
  gana_mano: "text-green-400",
  pierde_mano: "text-red-400",
  empate_mano: "text-amber-300/70",
  gana_ronda: "text-green-300 font-bold",
  pierde_ronda: "text-red-300",
  nueva_ronda: "text-amber-200/50",
  canto_bot: "text-sky-300",
  canto_jugador: "text-amber-200",
  respuesta_jugador: "text-amber-100/70",
  respuesta_bot: "text-sky-200/70",
  carta_jugador: "text-amber-100/80",
  carta_bot: "text-sky-200/80",
};

export const createUXController = ({ $ }) => {
  let chatMensajes = [];
  let logAcciones = [];

  const agregarMensajeChat = (autor, texto) => {
    const msg = { autor, texto, ts: new Date().toISOString() };
    chatMensajes.push(msg);

    const el = $("chat-mensajes");
    if (!el) return;

    const div = document.createElement("div");
    div.className = autor === "jugador" ? "text-right text-amber-100" : "text-left text-sky-300";
    div.textContent = `${autor === "jugador" ? "Vos" : "Bot"}: ${texto}`;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
  };

  const botResponderChat = (contexto = "generico") => {
    const frases = FRASES_BOT_CHAT[contexto] ?? FRASES_BOT_CHAT.generico;
    setTimeout(() => {
      agregarMensajeChat("bot", frases[Math.floor(Math.random() * frases.length)]);
    }, 600 + Math.random() * 900);
  };

  const enviarMensajeJugador = () => {
    const input = $("chat-input");
    if (!input) return;

    const texto = input.value.trim();
    if (!texto) return;
    input.value = "";

    agregarMensajeChat("jugador", texto);
    botResponderChat("generico");
  };

  const registrarAccion = (tipo, texto) => {
    logAcciones.push({ tipo, texto, ts: Date.now() });
    const el = $("log-acciones");
    if (!el) return;
    const span = document.createElement("span");
    span.className = COLORES_LOG[tipo] ?? "text-white/40";
    span.textContent = texto;
    el.appendChild(span);
    el.scrollTop = el.scrollHeight;
  };

  const limpiarContenido = (id) => {
    const el = $(id);
    if (el) el.innerHTML = "";
  };

  return {
    agregarMensajeChat,
    botResponderChat,
    enviarMensajeJugador,
    registrarAccion,
    getChatMensajes: () => [...chatMensajes],
    reiniciarPanelesUX: () => {
      chatMensajes = [];
      logAcciones = [];
      limpiarContenido("chat-mensajes");
      limpiarContenido("log-acciones");
    },
    setModalOpen: (modal, abierto) => {
      modal.classList.toggle("hidden", !abierto);
      modal.classList.toggle("flex", abierto);
    },
  };
};
