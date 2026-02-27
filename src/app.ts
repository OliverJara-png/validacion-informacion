const form = document.getElementById("formRegistro") as HTMLFormElement;
const statusEl = document.getElementById("status") as HTMLDivElement;
const btnEnviar = document.getElementById("btnEnviar") as HTMLButtonElement;

let captchaA = 0,
  captchaB = 0;

function setStatus(msg: string) {
  statusEl.textContent = msg;
}

function genCaptcha() {
  captchaA = Math.floor(Math.random() * 9) + 1;
  captchaB = Math.floor(Math.random() * 9) + 1;
  const captchaPregunta = document.getElementById("captchaPregunta");
  if (captchaPregunta) {
    captchaPregunta.textContent = `${captchaA} + ${captchaB} = ?`;
  }
  const captchaInput = document.getElementById("captcha") as HTMLInputElement;
  if (captchaInput) {
    captchaInput.value = "";
  }
}
genCaptcha();

function showFieldError(name: string, msg: string) {
  const el = document.querySelector(`[data-error-for="${name}"]`);
  if (el) el.textContent = msg || "";
}

function clearAllErrors() {
  document.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
}

// Traducción básica de mensajes HTML5
function messageFromValidity(input: HTMLInputElement) {
  if (input.validity.valueMissing) return "Este campo es obligatorio.";
  if (input.validity.typeMismatch && input.type === "email")
    return "Escribe un correo válido (ej. nombre@dominio.com).";
  if (input.validity.patternMismatch)
    return "Formato inválido. Revisa el ejemplo o requisitos.";
  if (input.validity.tooShort)
    return `Debe tener al menos ${input.minLength} caracteres.`;
  if (input.validity.tooLong)
    return `Debe tener máximo ${input.maxLength} caracteres.`;
  return "Valor inválido.";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAllErrors();
  setStatus("");

  // 1) Validación HTML (requeridos, pattern, email)
  const inputs = Array.from(form.querySelectorAll("input"));
  let ok = true;

  for (const input of inputs) {
    // saltamos honeypot (no es requerido)
    if (input.name === "website") continue;

    if (!input.checkValidity()) {
      ok = false;
      showFieldError(input.name, messageFromValidity(input));
    }
  }

  // 2) Confirmación de contraseña (coherencia)
  const p1 = (document.getElementById("password") as HTMLInputElement).value;
  const p2 = (document.getElementById("password2") as HTMLInputElement).value;
  if (p1 && p2 && p1 !== p2) {
    ok = false;
    showFieldError("password2", "Las contraseñas no coinciden.");
  }

  // 3) Verificación humano (challenge-response)
  const captcha = (
    document.getElementById("captcha") as HTMLInputElement
  ).value.trim();
  if (Number(captcha) !== captchaA + captchaB) {
    ok = false;
    showFieldError("captcha", "Respuesta incorrecta. Intenta otra vez.");
    genCaptcha();
  }

  if (!ok) {
    setStatus("Corrige los campos marcados e intenta de nuevo.");
    return;
  }

  // 4) Enviar al BackEnd
  const payload = {
    nombre: (document.getElementById("nombre") as HTMLInputElement).value.trim(),
    email: (document.getElementById("email") as HTMLInputElement).value.trim(),
    telefono: (
      document.getElementById("telefono") as HTMLInputElement
    ).value.trim(),
    password: p1,
    password2: p2,
    terminos: (document.getElementById("terminos") as HTMLInputElement).checked,
    website: (
      document.getElementById("website") as HTMLInputElement
    ).value.trim(), // honeypot
    captcha: Number(captcha),
    captchaExpected: captchaA + captchaB, // en un sistema real, NO se manda así; se firma en servidor
  };

  btnEnviar.disabled = true;
  setStatus("Enviando...");

  try {
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      // errores por campo desde el servidor
      if (data?.errors) {
        for (const [field, msg] of Object.entries(data.errors)) {
          showFieldError(field, msg as string);
        }
      }
      setStatus(data?.message || "Error al registrar.");
    } else {
      setStatus("✅ Registro exitoso. (Demo)");
      form.reset();
      genCaptcha();
    }
  } catch {
    setStatus("Error de red. Revisa el servidor.");
  } finally {
    btnEnviar.disabled = false;
  }
});

export {};
