// Claves de localStorage para credenciales y sesión.
const STORAGE_USER_KEY = "truco_user";
const STORAGE_SESSION_KEY = "truco_session";

// Referencias a elementos del formulario de login.
const form = document.getElementById("login-form");
const inputName = document.getElementById("name");
const inputPassword = document.getElementById("password");
const message = document.getElementById("auth-message");
const btnCrearCuenta = document.getElementById("btn-crear-cuenta");

// Quita estilo de error en inputs y mensaje.
const limpiarError = () => {
    inputName.classList.remove("error");
    inputPassword.classList.remove("error");
    message.classList.remove("error");
};

// Muestra error visual (inputs en rojo + texto).
const mostrarError = (texto) => {
    inputName.classList.add("error");
    inputPassword.classList.add("error");
    message.classList.add("error");
    message.textContent = texto;
};

// Muestra mensaje informativo sin estado de error.
const mostrarInfo = (texto) => {
    limpiarError();
    message.textContent = texto;
};

// Lee credenciales guardadas y tolera JSON inválido.
const getCredencialesGuardadas = () => {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    if (!raw) return null;

    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
};

// Normaliza datos ingresados en el formulario.
const getPayload = () => ({
    name: inputName.value.trim(),
    password: inputPassword.value,
});

// Crea cuenta nueva con los datos actuales del formulario.
btnCrearCuenta?.addEventListener("click", () => {
    const payload = getPayload();

    if (!payload.name || !payload.password) {
        mostrarError("Completa name y password para crear la cuenta.");
        return;
    }

    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(payload));
    mostrarInfo("Cuenta creada correctamente. Ahora puedes iniciar sesion.");
});

// Valida login contra localStorage y guarda sesión activa.
form?.addEventListener("submit", (event) => {
    event.preventDefault();

    const payload = getPayload();

    if (!payload.name || !payload.password) {
        mostrarError("Completa name y password.");
        return;
    }

    const guardado = getCredencialesGuardadas();
    if (!guardado) {
        mostrarError("Error: no se encontraron datos guardados. Crea una cuenta.");
        return;
    }

    const esValido = payload.name === guardado.name && payload.password === guardado.password;

    if (!esValido) {
        mostrarError("Error: credenciales incorrectas.");
        return;
    }

    localStorage.setItem(
        STORAGE_SESSION_KEY,
        JSON.stringify({
            name: payload.name,
            loginAt: new Date().toISOString(),
        })
    );

    mostrarInfo("Sesion iniciada correctamente.");
});

// Al escribir nuevamente, limpia el estado visual de error.
[inputName, inputPassword].forEach((input) => {
    input?.addEventListener("input", () => {
        if (!message.textContent) return;
        limpiarError();
    });
});
