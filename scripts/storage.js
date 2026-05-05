export const SESSION_KEY = "truco_session";
export const HISTORIAL_KEY = "truco_historial";
export const PARTIDA_ACTIVA_KEY = "truco_partida_activa";

const leerJSON = (storage, key, fallback) => {
    try {
        const raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
};

const escribirJSON = (storage, key, value) => {
    storage.setItem(key, JSON.stringify(value));
};

const clonar = (value) => JSON.parse(JSON.stringify(value));

export const getSesionActiva = (storage = localStorage) => leerJSON(storage, SESSION_KEY, null);

export const getUsuarioSesion = (storage = localStorage) => getSesionActiva(storage)?.username ?? null;

export const getHistorialGuardado = (storage = localStorage) => leerJSON(storage, HISTORIAL_KEY, []);

export const setHistorialGuardado = (historial, storage = localStorage) => {
    escribirJSON(storage, HISTORIAL_KEY, historial);
};

export const getHistorialUsuario = (username, storage = localStorage) => {
    if (!username) return [];
    return getHistorialGuardado(storage).filter((e) => e.usuario === username);
};

export const limpiarHistorialUsuario = (username, storage = localStorage) => {
    const historial = getHistorialGuardado(storage);
    setHistorialGuardado(historial.filter((e) => e.usuario !== username), storage);
};

export const agregarAlHistorial = (entrada, storage = localStorage) => {
    const historial = getHistorialGuardado(storage);
    historial.unshift(entrada);
    setHistorialGuardado(historial, storage);
    return historial;
};

const clavePartidaUsuario = (username) => `${PARTIDA_ACTIVA_KEY}_${username}`;

export const getPartidaActivaUsuario = (username, storage = localStorage) => {
    if (!username) return null;
    return leerJSON(storage, clavePartidaUsuario(username), null);
};

export const hayPartidaActivaDelUsuario = (username, storage = localStorage) =>
    Boolean(getPartidaActivaUsuario(username, storage));

export const setPartidaActiva = (snapshot, storage = localStorage) => {
    escribirJSON(storage, clavePartidaUsuario(snapshot.username), snapshot);
};

export const clearPartidaActiva = (username, storage = localStorage) => {
    if (!username) return;
    storage.removeItem(clavePartidaUsuario(username));
};

export const crearEntradaHistorial = ({
    usuario,
    ptsJugador,
    ptsBot,
    limite,
    ganador = null,
    motivo = "normal",
    fecha = new Date().toISOString(),
    chat = [],
}) => ({
    fecha,
    usuario,
    ptsJugador,
    ptsBot,
    limite,
    ganador,
    motivo,
    chat,
});

export const crearSnapshotPartida = ({
    username,
    estado,
    historialRonda = [],
    mensajeMesa = "",
    savedAt = new Date().toISOString(),
}) => ({
    username,
    savedAt,
    origen: "guardada",
    estado: clonar(estado),
    historialRonda: clonar(historialRonda),
    mensajeMesa,
});

export const crearEntradaHistorialDesdeSnapshot = (snapshot, motivo = "inconclusa") => {
    const estado = snapshot?.estado ?? {};
    return crearEntradaHistorial({
        fecha: new Date().toISOString(),
        usuario: snapshot?.username ?? "Jugador",
        ptsJugador: estado?.puntos?.jugador ?? 0,
        ptsBot: estado?.puntos?.bot ?? 0,
        limite: estado?.ajustes?.limite ?? null,
        ganador: null,
        motivo,
    });
};

export const archivarPartidaActivaComoInconclusa = (username, storage = localStorage) => {
    const partida = getPartidaActivaUsuario(username, storage);
    if (!partida) return null;
    const entrada = crearEntradaHistorialDesdeSnapshot(partida, "inconclusa");
    agregarAlHistorial(entrada, storage);
    clearPartidaActiva(username, storage);
    return entrada;
};
