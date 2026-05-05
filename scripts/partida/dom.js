export const $ = (id) => document.getElementById(id);

export const elements = {
  manoJugadorEl: $("mano-jugador"),
  manoBotEl: $("mano-bot"),
  cartaJugadaJEl: $("carta-jugada-jugador"),
  cartaJugadaBEl: $("carta-jugada-bot"),
  mensajeMesa: $("mensaje-mesa"),
  btnSiguiente: $("btn-siguiente-mano"),
  btnSalirGuardar: $("btn-salir-guardar"),
  modalLimite: $("modal-limite"),
  modalFin: $("modal-fin"),
  zonaRespuesta: $("zona-respuesta"),
  modalRendirse: $("modal-rendirse"),
};
