const chatbot = document.getElementById("chatbot");
const chatbotToggle = document.getElementById("chatbotToggle");
const chatbotClose = document.getElementById("chatbotClose");
const chatbotMessages = document.getElementById("chatbotMessages");
const chatbotForm = document.getElementById("chatbotForm");
const chatbotInput = document.getElementById("chatbotInput");

function translate(key) {
  return window.klpcTranslate ? window.klpcTranslate(key) : key;
}

function addMessage(text, sender, translationKey) {
  const message = document.createElement("div");
  message.classList.add("chat-message", sender);
  if (translationKey) message.dataset.translationKey = translationKey;

  const bubble = document.createElement("div");
  bubble.classList.add("message-bubble");
  bubble.textContent = text;

  message.appendChild(bubble);
  chatbotMessages.appendChild(message);
  chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

function getResponseKey(userMessage) {
  const message = userMessage.toLowerCase();

  if (
    ["emergency", "hotline", "police", "fire", "ambulance", "emerhensiya", "pulis", "sunog", "ambulansya", "bumbero"]
      .some((word) => message.includes(word))
  ) {
    return "chatbotEmergencyResponse";
  }

  if (["location", "where", "station", "address", "lokasyon", "saan", "istasyon"]
    .some((word) => message.includes(word))) {
    return "chatbotLocationResponse";
  }

  if (["service", "veterinar", "sumbong", "report", "serbisyo", "ulat"]
    .some((word) => message.includes(word))) {
    return "chatbotServicesResponse";
  }

  if (["login", "password", "account", "sign in", "mag-login", "password"]
    .some((word) => message.includes(word))) {
    return "chatbotLoginResponse";
  }

  if (["hello", "hi", "good day", "kumusta"]
    .some((word) => message.includes(word))) {
    return "chatbotHelloResponse";
  }

  if (message.includes("thank") || message.includes("salamat")) {
    return "chatbotThanksResponse";
  }

  return "chatbotDefaultResponse";
}

function sendMessage(text, responseKey) {
  const cleanText = text.trim();
  if (!cleanText) return;

  addMessage(cleanText, "user");
  setTimeout(() => {
    const key = getResponseKey(responseKey || cleanText);
    addMessage(translate(key), "bot", key);
  }, 350);
  chatbotInput.value = "";
}

if (chatbotToggle) {
  chatbotToggle.addEventListener("click", () => {
    chatbot.classList.add("open");
    chatbotToggle.classList.add("hidden");
    chatbotInput.focus();
  });
}

if (chatbotClose && chatbotToggle) {
  chatbotClose.addEventListener("click", () => {
    chatbot.classList.remove("open");
    chatbotToggle.classList.remove("hidden");
  });
}

chatbotForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(chatbotInput.value);
});

document.querySelectorAll(".quick-reply").forEach((button) => {
  button.addEventListener("click", () => {
    sendMessage(button.textContent, button.dataset.question);
  });
});

addMessage(translate("chatbotHelloResponse"), "bot", "chatbotHelloResponse");

document.addEventListener("klpc-language-change", () => {
  document.querySelectorAll(".chat-message.bot[data-translation-key]").forEach((message) => {
    message.querySelector(".message-bubble").textContent = translate(message.dataset.translationKey);
  });
});
