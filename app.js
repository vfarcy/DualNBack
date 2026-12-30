const buildInfo = document.getElementById("buildInfo");
const buildTime = buildInfo.dataset.buildTime;
if (buildTime && !buildTime.startsWith("__")) {
  const buildDate = new Date(buildTime);
  buildInfo.textContent = Number.isNaN(buildDate.getTime())
    ? "Date du build invalide"
    : `Build du ${new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "long",
        timeStyle: "medium",
        timeZone: "Europe/Paris"
      }).format(buildDate)} (heure de Paris)`;
}

const TOTAL_TRIALS = 20;
const scheduler = DualNBackServices.createScheduler();

const cells = Array.from(document.querySelectorAll(".cell"));
const levelSelect = document.getElementById("levelSelect");
const speedSelect = document.getElementById("speedSelect");
const trialCounter = document.getElementById("trialCounter");
const scoreDisplay = document.getElementById("scoreDisplay");
const letterDisplay = document.getElementById("letterDisplay");
const posBtn = document.getElementById("posBtn");
const audioBtn = document.getElementById("audioBtn");
const startBtn = document.getElementById("startBtn");
const summary = document.getElementById("summary");
const summaryTitle = document.getElementById("summaryTitle");
const summaryMessage = document.getElementById("summaryMessage");
const posStats = document.getElementById("posStats");
const audioStats = document.getElementById("audioStats");

let n = 2;
let intervalMs = 2600;
let running = false;
let game = null;

function clearCells() {
  cells.forEach((cell) => cell.classList.remove("active"));
}

function resetButtons() {
  [posBtn, audioBtn].forEach((btn) => {
    btn.classList.remove("pressed", "correct", "wrong");
  });
}

function nextTrial() {
  const item = game.next();
  if (!item) {
    endSession();
    return;
  }

  resetButtons();
  clearCells();

  trialCounter.textContent = `${item.index} / ${TOTAL_TRIALS}`;
  cells[item.pos].classList.add("active");
  letterDisplay.textContent = `Lettre : ${item.letter}`;
  DualNBackServices.speak(item.letter);

  scheduler.hideAfter(() => {
    if (running) clearCells();
  }, Math.min(900, intervalMs * 0.45));
}

function handleGuess(type) {
  if (!running) return;
  const result = game.guess(type);
  if (!result) return;
  const button = type === "pos" ? posBtn : audioBtn;
  button.classList.add(result.correct ? "correct" : "wrong");
  scoreDisplay.textContent = result.score;
}

function startSession() {
  n = parseInt(levelSelect.value, 10);
  intervalMs = parseInt(speedSelect.value, 10);
  game = DualNBackGame.createGame(n, TOTAL_TRIALS);

  running = true;
  scoreDisplay.textContent = "0";
  summary.classList.remove("visible");
  posBtn.disabled = false;
  audioBtn.disabled = false;
  levelSelect.disabled = true;
  speedSelect.disabled = true;
  startBtn.textContent = "Refermer le carnet";

  nextTrial();
  scheduler.start(nextTrial, intervalMs);
}

function stopSession() {
  running = false;
  scheduler.stop();
  clearCells();
  resetButtons();
  posBtn.disabled = true;
  audioBtn.disabled = true;
  levelSelect.disabled = false;
  speedSelect.disabled = false;
  startBtn.textContent = "Ouvrir le carnet";
  letterDisplay.textContent = "Le carnet est refermé";
}

function endSession() {
  stopSession();
  letterDisplay.textContent = "Tous les souvenirs ont défilé";

  const { pos, audio, average: avg } = game.results();

  posStats.textContent = `${pos.percentage}% (${pos.hits}/${pos.total}, ${pos.falseAlarms} err.)`;
  audioStats.textContent = `${audio.percentage}% (${audio.hits}/${audio.total}, ${audio.falseAlarms} err.)`;

  if (avg >= 80) {
    summaryTitle.textContent = "Les souvenirs se rejoignent";
    summaryMessage.textContent = n < 4
      ? `Belle harmonie (${Math.round(avg)}%) ! B. et V. sont prêts pour le niveau ${n + 1}-Back.`
      : `Belle harmonie (${Math.round(avg)}%) ! B. et V. ont retrouvé leurs souvenirs au plus haut niveau.`;
  } else if (avg >= 55) {
    summaryTitle.textContent = "Une histoire qui se dessine";
    summaryMessage.textContent = `Résultat moyen de ${Math.round(avg)}%. Un autre rendez-vous aidera B. et V. à retrouver leurs souvenirs.`;
  } else {
    summaryTitle.textContent = "Chaque histoire a son rythme";
    summaryMessage.textContent = `Résultat moyen de ${Math.round(avg)}%. Essayez un rythme plus doux pour retrouver vos repères.`;
  }

  summary.classList.add("visible");
}

startBtn.addEventListener("click", () => {
  if (running) stopSession();
  else startSession();
});

posBtn.addEventListener("click", () => handleGuess("pos"));
audioBtn.addEventListener("click", () => handleGuess("audio"));

window.addEventListener("keydown", (e) => {
  if (!running) return;
  const key = e.key.toLowerCase();
  if (key === "a") handleGuess("pos");
  if (key === "l") handleGuess("audio");
});
