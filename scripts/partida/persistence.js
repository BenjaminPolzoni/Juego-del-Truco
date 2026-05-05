import {
  agregarAlHistorial,
  clearPartidaActiva,
  crearEntradaHistorial,
  crearSnapshotPartida,
  getPartidaActivaUsuario,
  getUsuarioSesion,
  setPartidaActiva,
} from "../storage.js";

export const createPersistenceController = ({ getEstado, getHistorialRonda, getMensajeMesa, getChatMensajes }) => {
  const getUsername = () => getUsuarioSesion();
  let saveTimer = null;

  const guardarPartidaActiva = () => {
    const estado = getEstado();
    const username = getUsername();
    if (!username || !estado?.ajustes?.limite || estado.bloqueado || estado.terminada) return false;

    const snapshot = crearSnapshotPartida({
      username,
      estado,
      historialRonda: getHistorialRonda(),
      mensajeMesa: getMensajeMesa(),
    });
    setPartidaActiva(snapshot);
    return true;
  };

  const cargarPartidaActiva = () => getPartidaActivaUsuario(getUsername());
  const cancelarAutoGuardado = () => {
    clearTimeout(saveTimer);
    saveTimer = null;
  };
  const borrarPartidaActiva = () => {
    cancelarAutoGuardado();
    clearPartidaActiva(getUsername());
  };

  const autoGuardar = () => {
    cancelarAutoGuardado();
    saveTimer = setTimeout(() => guardarPartidaActiva(), 300);
  };

  const guardarResultado = (ganador, motivo = "normal") => {
    const estado = getEstado();
    const entrada = crearEntradaHistorial({
      usuario: getUsername() ?? "Jugador",
      ptsJugador: estado.puntos.jugador,
      ptsBot: estado.puntos.bot,
      limite: estado.ajustes.limite,
      ganador,
      motivo,
      chat: getChatMensajes(),
    });
    agregarAlHistorial(entrada);
  };

  return {
    autoGuardar,
    borrarPartidaActiva,
    cancelarAutoGuardado,
    cargarPartidaActiva,
    getUsername,
    guardarPartidaActiva,
    guardarResultado,
  };
};
