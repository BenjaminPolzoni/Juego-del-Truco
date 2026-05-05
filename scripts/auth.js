import {
    archivarPartidaActivaComoInconclusa,
    getSesionActiva,
    getUsuarioSesion,
    hayPartidaActivaDelUsuario,
} from "./storage.js";

// Claves de almacenamiento para usuarios registrados y sesión activa.
const USERS_KEY = "truco_users";  // localStorage key para array de usuarios registrados

// Helpers de acceso a localStorage para simplificar lectura/escritura.
// getUsers: lee y parsea array de usuarios, o retorna [] si no existe o está corrupto
const getUsers = () => {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
    catch { return []; }
};
// saveUsers: serializa array de usuarios al localStorage
const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));
// saveSession: guarda { username } del usuario que acaba de iniciar sesión
const saveSession = (username) => localStorage.setItem("truco_session", JSON.stringify({ username }));
// clearSession: borra la sesión (logout)
const clearSession = () => localStorage.removeItem("truco_session");

// Referencias a elementos de interfaz para login y menú.
const seccionLogin = document.getElementById("seccion-login");  // Formulario de login/registro
const seccionMenu = document.getElementById("seccion-menu");  // Menú principal post-login
const formAuth = document.getElementById("form-auth");  // Formulario (mismo para ambos modos)
const inputUsuario = document.getElementById("input-usuario");  // Campo usuario
const inputPassword = document.getElementById("input-password");  // Campo contraseña
const btnSubmit = document.getElementById("btn-submit");  // Botón principal (varía de texto)
const btnToggle = document.getElementById("btn-toggle");  // Botón para alternar modo
const btnPower = document.getElementById("btn-power");  // Botón de logout
const powerWrapper = document.getElementById("power-wrapper");  // Contenedor del botón power
const authMensaje = document.getElementById("auth-mensaje");  // Zona de mensajes/errores
const bienvenida = document.getElementById("bienvenida");  // Saludo "Bienvenido, {username}"
const btnNuevaPartida = document.getElementById("btn-nueva-partida");
const btnVolverPartida = document.getElementById("btn-volver-partida");

// Flag que alterna entre "login" (false) y "registro" (true)
let modoRegistro = false;

// Muestra errores de validación: colorea inputs en rojo y muestra mensaje de error
const setError = (mensaje) => {
    // Agregar clase "error" a inputs para activar estilos rojos
    inputUsuario.classList.add("error");
    inputPassword.classList.add("error");
    // Mostrar mensaje de error en rojo
    authMensaje.classList.add("error");
    authMensaje.textContent = mensaje;
};

// Limpia estado visual de error: vuelve inputs a normal y borra mensaje
const clearError = () => {
    inputUsuario.classList.remove("error");
    inputPassword.classList.remove("error");
    authMensaje.classList.remove("error");
    authMensaje.textContent = "";
};

// Controla visibilidad de las secciones principales de la UI.
const setVisibilidad = (loginVisible, menuVisible, powerVisible) => {
    seccionLogin.classList.toggle("hidden", !loginVisible);
    seccionMenu.classList.toggle("hidden", !menuVisible);
    powerWrapper.classList.toggle("hidden", !powerVisible);
};

// Oculta login y muestra menú cuando la autenticación es correcta.
const mostrarMenu = (username) => {
    setVisibilidad(false, true, true);
    bienvenida.textContent = `Bienvenido, ${username}`;
    if (btnVolverPartida) {
        btnVolverPartida.classList.toggle("hidden", !hayPartidaActivaDelUsuario(username));
    }
};

// Vuelve al formulario de login, útil al cerrar sesión (logout).
const mostrarLogin = () => {
    setVisibilidad(true, false, false);
    inputUsuario.value = "";
    inputPassword.value = "";
    clearError();
    if (btnVolverPartida) btnVolverPartida.classList.add("hidden");
};

// Alterna entre modo login y modo registro en el mismo formulario.
const toggleModo = () => {
    // Invierte el flag
    modoRegistro = !modoRegistro;
    // Limpia errores previos
    clearError();
    // Cambia textos de botones según el modo
    if (modoRegistro) {
        btnSubmit.textContent = "Crear cuenta";  // Botón principal ahora dice "Crear cuenta"
        btnToggle.textContent = "¿Ya tenés cuenta? Iniciá sesión";  // Botón secundario
    } else {
        btnSubmit.textContent = "Iniciar sesión";  // Vuelve al text original
        btnToggle.textContent = "¿No tenés cuenta? Registrate";
    }
};

// Procesa el submit del formulario (tanto para login como para registro).
formAuth.addEventListener("submit", (e) => {
    // Previene recarga de página
    e.preventDefault();
    // Limpia errores previos antes de validar
    clearError();

    // Obtiene valores de los inputs
    const usuario = inputUsuario.value.trim();  // trim() elimina espacios al inicio/final
    const password = inputPassword.value;

    // Validación: ambos campos deben estar completos
    if (!usuario || !password) {
        setError("Completá todos los campos.");
        return;
    }

    // Lee lista de usuarios registrados
    const users = getUsers();

    // MODO REGISTRO: crear nueva cuenta
    if (modoRegistro) {
        // Busca si el usuario ya existe
        const existe = users.find((u) => u.username === usuario);
        if (existe) {
            // Usuario duplicado
            setError("Ese usuario ya existe.");
            return;
        }
        // Agrega nuevo usuario al array
        users.push({ username: usuario, password });
        // Persiste cambios en localStorage
        saveUsers(users);
        // Guarda sesión automáticamente (auto-login después de registrarse)
        saveSession(usuario);
        // Muestra menú
        mostrarMenu(usuario);

    // MODO LOGIN: validar credenciales
    } else {
        // Busca usuario que coincida EXACTAMENTE en usuario Y contraseña
        const user = users.find((u) => u.username === usuario && u.password === password);
        if (!user) {
            // Credenciales inválidas
            setError("Usuario o contraseña incorrectos.");
            return;
        }
        // Credenciales correctas: guarda sesión
        saveSession(usuario);
        // Muestra menú
        mostrarMenu(usuario);
    }
});

// Cambia el formulario al otro modo cuando se pulsa el botón secundario.
btnToggle.addEventListener("click", toggleModo);

// Cierre de sesión desde el botón de power.
btnPower.addEventListener("click", () => {
    // Borra la sesión del localStorage
    clearSession();
    // Vuelve a la pantalla de login
    mostrarLogin();
});

if (btnNuevaPartida) {
    btnNuevaPartida.addEventListener("click", () => {
        const username = getUsuarioSesion();
        if (username) {
            archivarPartidaActivaComoInconclusa(username);
        }
        window.location.href = "pages/partida.html";
    });
}

// Al cargar la página, si existe una sesión previa guardada, entra directo al menú.
// Esto permite mantener sesión incluso después de recargar la página.
const sesion = getSesionActiva();
if (sesion) {
    // Existe sesión activa → muestra menú sin pedir login
    mostrarMenu(sesion.username);
}
