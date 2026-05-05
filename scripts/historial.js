import {
    getHistorialUsuario,
    getPartidaActivaUsuario,
    getUsuarioSesion,
    limpiarHistorialUsuario,
} from "./storage.js";

const lista = document.getElementById("lista-historial");
const sinMsg = document.getElementById("sin-partidas");

const formatFecha = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })
        + " " + d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
};

const getEstadoVisual = (partida) => {
    if (partida.motivo === "inconclusa") {
        return { clase: "inconclusa", badge: "Inconclusa" };
    }
    const gano = partida.ganador === "jugador";
    return {
        clase: gano ? "gano" : "perdio",
        badge: `${gano ? "Victoria" : "Derrota"}${partida.motivo === "rendicion" ? " (rendición)" : ""}`,
    };
};

const crearBotonRetomar = () => `
    <a href="partida.html?resume=1"
       class="cream-btn text-xs !px-3 !py-2 whitespace-nowrap">
       Retomar partida
    </a>
`;

const renderizarChat = (chat = []) => {
    if (!chat?.length) return "";
    return `
        <button class="btn-toggle-chat text-amber-200/40 hover:text-amber-200/70 text-xs mt-1 text-left transition-colors">
          Ver chat (${chat.length} msgs)
        </button>
        <div class="chat-hist">
          ${chat.map(m =>
            `<span class="${m.autor === "jugador" ? "chat-msg-j" : "chat-msg-b"}">
              ${m.autor === "jugador" ? "Vos" : "Bot"}: ${m.texto}
            </span>`
          ).join("")}
        </div>`;
};

const renderizarPartidaActiva = (partida) => {
    const card = document.createElement("div");
    card.className = "partida-card en-curso";
    card.innerHTML = `
        <div>
            <p class="text-amber-100 font-semibold text-sm">${partida.username}</p>
            <p class="text-amber-200/60 text-xs mt-0.5">Guardada: ${formatFecha(partida.savedAt)}</p>
            <p class="text-amber-200/70 text-xs mt-1">Límite: ${partida.estado?.ajustes?.limite ?? "—"} pts</p>
            <p class="text-amber-200/70 text-xs mt-1">
              Ronda ${partida.estado?.ronda ?? 1} · Mano ${partida.estado?.manoActual ?? 1}
            </p>
        </div>
        <div class="text-center">
            <p class="text-amber-100 text-sm">Vos <span class="font-bold text-white">${partida.estado?.puntos?.jugador ?? 0}</span>
               — Bot <span class="font-bold text-white">${partida.estado?.puntos?.bot ?? 0}</span></p>
            <p class="text-amber-200/60 text-xs mt-1">${partida.mensajeMesa || "Partida guardada"}</p>
        </div>
        <div class="flex flex-col items-center gap-2">
            <span class="resultado-badge en-curso">En curso</span>
            ${crearBotonRetomar()}
        </div>
    `;
    lista.appendChild(card);
};

const renderizarHistorial = (historial) => {
    historial.forEach((p) => {
        const { clase, badge } = getEstadoVisual(p);
        const card = document.createElement("div");
        card.className = `partida-card ${clase}`;
        card.innerHTML = `
            <div>
                <p class="text-amber-100 font-semibold text-sm">${p.usuario}</p>
                <p class="text-amber-200/60 text-xs mt-0.5">${formatFecha(p.fecha)}</p>
                <p class="text-amber-200/70 text-xs mt-1">Límite: ${p.limite ?? "—"} pts</p>
                ${renderizarChat(p.chat)}
            </div>
            <div class="text-center">
                <p class="text-amber-100 text-sm">Vos <span class="font-bold text-white">${p.ptsJugador}</span>
                   — Bot <span class="font-bold text-white">${p.ptsBot}</span></p>
            </div>
            <span class="resultado-badge ${clase}">${badge}</span>
        `;
        lista.appendChild(card);
    });
};

const username = getUsuarioSesion();
const historial = getHistorialUsuario(username);
const partidaActiva = getPartidaActivaUsuario(username);

if (partidaActiva) {
    renderizarPartidaActiva(partidaActiva);
}

if (historial.length > 0) {
    renderizarHistorial(historial);
}

if (!partidaActiva && historial.length === 0) {
    sinMsg.classList.remove("hidden");
}

document.getElementById("btn-limpiar-historial").addEventListener("click", () => {
    if (confirm("¿Borrar todo el historial?")) {
        limpiarHistorialUsuario(username);
        lista.innerHTML = "";
        if (partidaActiva) {
            renderizarPartidaActiva(partidaActiva);
            sinMsg.classList.add("hidden");
        } else {
            sinMsg.classList.remove("hidden");
        }
    }
});

lista.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-toggle-chat")) {
        e.target.nextElementSibling?.classList.toggle("abierto");
    }
});
