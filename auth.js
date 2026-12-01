const signupForm = document.querySelector("#confirm-password")?.form;
const loginForm = document.querySelector("#email")?.form;

if (signupForm && signupForm.querySelector("#confirm-password")) {
  signupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    registerAccount(signupForm).catch((error) => showAuthMessage(signupForm, error.message));
  });
}

if (loginForm && !loginForm.querySelector("#confirm-password")) {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    signIn(loginForm).catch((error) => showAuthMessage(loginForm, error.message));
  });
}

window.klpcApi.getSession().then(({ user }) => {
  updateAccountLink(user);
}).catch((error) => showPageAuthError(error.message));

window.addEventListener("klpc-auth-change", (event) => {
  updateAccountLink(event.detail.user);
});

window.klpcGetCurrentUser = function getCurrentUser() {
  return window.klpcApi.getCurrentUser();
};

async function registerAccount(form) {
  const username = form.elements.username.value.trim();
  const email = form.elements.email.value.trim().toLowerCase();
  const password = form.elements.password.value;
  const confirmation = form.elements["confirm-password"].value;

  if (!username) throw new Error(translate("authEnterUsername"));
  if (!form.elements.email.validity.valid) throw new Error(translate("authInvalidEmail"));
  if (password.length < 8) throw new Error(translate("authPasswordMin"));
  if (password !== confirmation) throw new Error(translate("authPasswordsMismatch"));

  const result = await window.klpcApi.request("register", {
    method: "POST",
    body: { username, email, password },
  });
  window.dispatchEvent(new CustomEvent("klpc-auth-change", { detail: { user: result.user } }));
  window.location.href = "KLPC.html";
}

async function signIn(form) {
  const email = form.elements.email.value.trim().toLowerCase();
  const password = form.elements.password.value;
  if (!form.elements.email.validity.valid) throw new Error(translate("authInvalidEmail"));

  const result = await window.klpcApi.request("login", {
    method: "POST",
    body: {
      email,
      password,
      remember: Boolean(form.elements.remember?.checked),
    },
  });
  window.dispatchEvent(new CustomEvent("klpc-auth-change", { detail: { user: result.user } }));
  window.location.href = "KLPC.html";
}

function updateAccountLink(user) {
  const accountLink = document.querySelector(".account-link");
  const logoutLink = document.querySelector(".logout-link");
  if (logoutLink) logoutLink.hidden = !user;
  if (!accountLink) return;
  if (!user) {
    accountLink.href = "Login.html";
    accountLink.removeAttribute("title");
    accountLink.setAttribute("aria-label", translate("login"));
    accountLink.removeEventListener("click", signOut);
    if (logoutLink) logoutLink.removeEventListener("click", signOut);
    return;
  }

  accountLink.href = "#sign-out";
  accountLink.title = translate("signedInAs").replace("{name}", user.username || user.email);
  accountLink.setAttribute(
    "aria-label",
    translate("signOutLabel").replace("{name}", user.username || user.email),
  );
  accountLink.addEventListener("click", signOut);
  if (logoutLink) logoutLink.addEventListener("click", signOut);
}

async function signOut(event) {
  event.preventDefault();
  try {
    await window.klpcApi.request("logout", { method: "POST" });
    window.dispatchEvent(new CustomEvent("klpc-auth-change", { detail: { user: null } }));
    window.location.href = "Login.html";
  } catch (error) {
    showPageAuthError(error.message);
  }
}

function translate(key) {
  return window.klpcTranslate ? window.klpcTranslate(key) : key;
}

function showAuthMessage(form, message) {
  const status = form.querySelector(".auth-message");
  if (!status) return;
  status.textContent = message;
  status.classList.remove("success");
}

function showPageAuthError(message) {
  const form = document.querySelector(".login-form");
  if (form) showAuthMessage(form, message);
  else console.error("Authentication error:", message);
}
