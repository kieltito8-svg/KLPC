const resetRequestForm = document.querySelector("[data-password-reset-request]");
const resetCompleteForm = document.querySelector("[data-password-reset-complete]");

if (resetRequestForm) {
  resetRequestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = resetRequestForm.querySelector(".auth-message");
    status.classList.remove("success");
    status.textContent = "";

    try {
      await window.klpcApi.request("password-reset-request", {
        method: "POST",
        body: { email: resetRequestForm.elements.email.value.trim().toLowerCase() },
      });
      status.textContent = translate("resetRequestSent");
      status.classList.add("success");
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

if (resetCompleteForm) {
  const status = resetCompleteForm.querySelector(".auth-message");
  const token = new URLSearchParams(window.location.search).get("token") || "";

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    resetCompleteForm.querySelector("button[type='submit']").disabled = true;
    status.textContent = translate("resetLinkInvalid");
  } else {
    resetCompleteForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const password = resetCompleteForm.elements.password.value;
      const confirmation = resetCompleteForm.elements["confirm-password"].value;
      status.classList.remove("success");
      status.textContent = "";

      if (password.length < 8) {
        status.textContent = translate("authPasswordMin");
        return;
      }
      if (password !== confirmation) {
        status.textContent = translate("authPasswordsMismatch");
        return;
      }

      try {
        await window.klpcApi.request("password-reset-complete", {
          method: "POST",
          body: { token, password },
        });
        resetCompleteForm.reset();
        status.textContent = translate("resetPasswordSuccess");
        status.classList.add("success");
      } catch (error) {
        status.textContent = error.message;
      }
    });
  }
}

function translate(key) {
  return window.klpcTranslate ? window.klpcTranslate(key) : key;
}
