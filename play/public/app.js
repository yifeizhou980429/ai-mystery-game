const synopsisEl = document.querySelector("#synopsis");
const providerInfoEl = document.querySelector("#providerInfo");
const sessionMetaEl = document.querySelector("#sessionMeta");
const suspectsListEl = document.querySelector("#suspectsList");
const cluesListEl = document.querySelector("#cluesList");
const transcriptEl = document.querySelector("#transcript");
const inputEl = document.querySelector("#input");
const sendButtonEl = document.querySelector("#sendButton");
const startButtonEl = document.querySelector("#startButton");
const summaryButtonEl = document.querySelector("#summaryButton");
const hintButtonEl = document.querySelector("#hintButton");
const advanceButtonEl = document.querySelector("#advanceButton");
const turnFormEl = document.querySelector("#turnForm");

let currentSession = null;
let currentCase = null;
let currentProvider = null;
let currentProviderError = null;

function render() {
  synopsisEl.textContent = currentCase?.synopsis ?? "";
  providerInfoEl.textContent = currentProvider
    ? `Provider: ${currentProvider.mode} / ${currentProvider.model}${
        currentProvider.localBaseUrl ? ` / ${currentProvider.localBaseUrl}` : ""
      }${currentProviderError ? ` / error: ${currentProviderError}` : ""}`
    : "";
  suspectsListEl.innerHTML = "";
  cluesListEl.innerHTML = "";
  transcriptEl.innerHTML = "";

  if (!currentSession || !currentCase) {
    sessionMetaEl.innerHTML = "<div>No active session.</div>";
    return;
  }

  sessionMetaEl.innerHTML = `
    <div><dt>Phase</dt><dd>${currentSession.phase}</dd></div>
    <div><dt>Turns</dt><dd>${currentSession.turnCount}</dd></div>
    <div><dt>Advance</dt><dd>${currentSession.canAdvancePhase ? "ready" : "locked"}</dd></div>
    <div><dt>Accuse</dt><dd>${currentSession.canAccuse ? "ready" : "locked"}</dd></div>
  `;

  for (const suspect of currentSession.suspects) {
    const li = document.createElement("li");
    li.textContent = `${suspect.code}. ${suspect.name} - ${suspect.role}`;
    suspectsListEl.appendChild(li);
  }

  if (currentSession.clues.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No clues unlocked yet.";
    cluesListEl.appendChild(li);
  } else {
    for (const clue of currentSession.clues) {
      const li = document.createElement("li");
      li.innerHTML = `<strong>${clue.name}</strong><br>${clue.description}`;
      cluesListEl.appendChild(li);
    }
  }

  for (const entry of currentSession.transcript) {
    const item = document.createElement("article");
    item.className = `entry entry-${entry.speaker}`;
    item.innerHTML = `<h3>${entry.speaker}</h3><p>${entry.text}</p>`;
    transcriptEl.appendChild(item);
  }

  transcriptEl.scrollTop = transcriptEl.scrollHeight;
  const active = currentSession.phase !== "resolved";
  inputEl.disabled = !active;
  sendButtonEl.disabled = !active;
  summaryButtonEl.disabled = !active;
  hintButtonEl.disabled = !active;
  advanceButtonEl.disabled = !active;
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

async function bootstrapCase() {
  const data = await fetchJson("/api/case");
  currentCase = data.case;
  currentProvider = data.provider;
  currentProviderError = data.providerInitError ?? null;
  render();
}

async function startSession() {
  const data = await fetchJson("/api/session", { method: "POST" });
  currentSession = data.session;
  render();
}

async function submitInput(text) {
  if (!currentSession) {
    return;
  }
  const data = await fetchJson(`/api/session/${currentSession.sessionId}/turn`, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({ input: text })
  });
  currentSession = data.session;
  currentProvider = data.provider ?? currentProvider;
  currentProviderError = null;
  inputEl.value = "";
  render();
}

turnFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = inputEl.value.trim();
  if (!text) {
    return;
  }
  try {
    await submitInput(text);
  } catch (error) {
    alert(error.message);
  }
});

startButtonEl.addEventListener("click", async () => {
  try {
    await startSession();
  } catch (error) {
    alert(error.message);
  }
});

summaryButtonEl.addEventListener("click", async () => {
  try {
    await submitInput("request summary");
  } catch (error) {
    alert(error.message);
  }
});

hintButtonEl.addEventListener("click", async () => {
  try {
    await submitInput("request hint");
  } catch (error) {
    alert(error.message);
  }
});

advanceButtonEl.addEventListener("click", async () => {
  try {
    await submitInput("advance phase");
  } catch (error) {
    alert(error.message);
  }
});

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    inputEl.value = button.dataset.prompt;
    inputEl.focus();
  });
});

bootstrapCase().catch((error) => {
  alert(error.message);
});
