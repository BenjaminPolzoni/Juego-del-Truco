// Listener para el botón de power (logout) disponible en todas las páginas interiores.
// Se dispara cuando el usuario presiona el botón rojo en la esquina superior derecha.
document.getElementById("btn-power").addEventListener("click", () => {
    // Borra la sesión activa del localStorage (key "truco_session")
    // Esto destruye la información de usuario logueado.
    localStorage.removeItem("truco_session");
    // Redirige a la página principal (index.html) que mostrará el formulario de login nuevamente
    // por no encontrar sesión activa
    window.location.href = "../index.html";
});
