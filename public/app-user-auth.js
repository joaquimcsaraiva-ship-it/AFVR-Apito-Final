(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);

  const registerButton = $("#registerUserButton");
  const registerBackdrop = $("#registerUserBackdrop");
  const registerForm = $("#registerUserForm");
  const registerError = $("#registerUserError");

  if (
    !registerButton ||
    !registerBackdrop ||
    !registerForm ||
    !registerError
  ) {
    return;
  }

  function openRegister() {
    registerError.textContent = "";
    registerBackdrop.hidden = false;
    $("#registerName").focus();
  }

  function closeRegister() {
    registerBackdrop.hidden = true;
    registerError.textContent = "";
  }

  registerButton.addEventListener("click", openRegister);

  $("#closeRegisterUser").addEventListener("click", closeRegister);
  $("#cancelRegisterUser").addEventListener("click", closeRegister);

  registerBackdrop.addEventListener("click", (event) => {
    if (event.target === registerBackdrop) {
      closeRegister();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !registerBackdrop.hidden) {
      closeRegister();
    }
  });
  let registrationInProgress = false;
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (registrationInProgress) {
      return;
    }

    registerError.textContent = "";

    const name = $("#registerName").value.trim();
    const email = $("#registerEmail").value.trim().toLowerCase();
    const password = $("#registerPassword").value;
    const confirmPassword = $("#registerConfirmPassword").value;

    if (name.length < 2 || name.length > 180) {
      registerError.textContent =
        "O nome deve ter entre 2 e 180 caracteres.";
      return;
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      registerError.textContent =
        "Indique um endereço de email válido.";
      return;
    }

    if (password.length < 12 || password.length > 200) {
      registerError.textContent =
        "A palavra-passe deve ter entre 12 e 200 caracteres.";
      return;
    }

    if (password !== confirmPassword) {
      registerError.textContent =
        "As palavras-passe não coincidem.";
      return;
    }

    registrationInProgress = true;
    const submitButton = $("#submitRegisterUser");
    submitButton.disabled = true;

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name,
          email,
          password
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Não foi possível concluir o registo."
        );
      }

      registerForm.reset();
      registerError.textContent =
        "Registo recebido. Aguarde aprovação administrativa.";
    } catch (error) {
      registerError.textContent =
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o registo.";
    } finally {
      registrationInProgress = false;
      submitButton.disabled = false;
    }
  });
  // Autenticação dos utilizadores comuns
  const loginButton = $("#loginUserButton");
  const loginBackdrop = $("#loginUserBackdrop");
  const loginForm = $("#loginUserForm");
  const loginError = $("#loginUserError");
  const loginSubmitButton = $("#submitLoginUser");

  if (
    loginButton &&
    loginBackdrop &&
    loginForm &&
    loginError &&
    loginSubmitButton
  ) {
    let loginInProgress = false;

    function openLogin() {
      loginError.textContent = "";
      loginBackdrop.hidden = false;
      $("#loginUserEmail").focus();
    }

    function closeLogin() {
      loginBackdrop.hidden = true;
      loginError.textContent = "";
      loginForm.reset();
    }

    loginButton.addEventListener("click", openLogin);

    $("#closeLoginUser").addEventListener("click", closeLogin);
    $("#cancelLoginUser").addEventListener("click", closeLogin);

    loginBackdrop.addEventListener("click", (event) => {
      if (event.target === loginBackdrop) {
        closeLogin();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !loginBackdrop.hidden) {
        closeLogin();
      }
    });

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (loginInProgress) {
        return;
      }

      loginError.textContent = "";

      const email = $("#loginUserEmail").value.trim().toLowerCase();
      const password = $("#loginUserPassword").value;

      if (!email || !password) {
        loginError.textContent =
          "Indique o email e a palavra-passe.";
        return;
      }

      loginInProgress = true;
      loginSubmitButton.disabled = true;

      try {
        const response = await fetch("/api/auth/user/login", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            password
          })
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Não foi possível iniciar sessão."
          );
        }

        closeLogin();

        window.location.reload();
      } catch (error) {
        loginError.textContent =
          error instanceof Error
            ? error.message
            : "Não foi possível iniciar sessão.";
      } finally {
        loginInProgress = false;
        loginSubmitButton.disabled = false;
      }
    });
  }
  // Abrir automaticamente o formulário indicado no endereço
  const authAction = new URLSearchParams(
    window.location.search
  ).get("auth");

  if (authAction === "register") {
    registerButton.click();
  }

  if (authAction === "login") {
    const loginUserButton = $("#loginUserButton");

    if (loginUserButton) {
      loginUserButton.click();
    }
  }
})();