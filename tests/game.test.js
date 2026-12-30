const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");

function createClock() {
  let now = 0;
  let nextId = 0;
  const timers = new Map();

  function schedule(callback, delay, repeat) {
    const id = ++nextId;
    timers.set(id, { callback, at: now + delay, delay, repeat });
    return id;
  }

  return {
    setTimeout: (callback, delay) => schedule(callback, delay, false),
    setInterval: (callback, delay) => schedule(callback, delay, true),
    clearTimeout: (id) => timers.delete(id),
    clearInterval: (id) => timers.delete(id),
    advance(milliseconds) {
      const end = now + milliseconds;
      while (true) {
        const next = [...timers.entries()]
          .filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        const [id, timer] = next;
        now = timer.at;
        if (timer.repeat) timer.at += timer.delay;
        else timers.delete(id);
        timer.callback();
      }
      now = end;
    }
  };
}

function createElement(value = "") {
  const classes = new Set();
  const handlers = {};
  let text = "";
  return {
    value,
    get textContent() { return text; },
    set textContent(value) { text = String(value); },
    disabled: false,
    dataset: {},
    classList: {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      contains: (name) => classes.has(name)
    },
    addEventListener: (name, handler) => { handlers[name] = handler; },
    click: () => handlers.click()
  };
}

function createApp() {
  const clock = createClock();
  const cells = Array.from({ length: 9 }, () => createElement());
  const ids = [
    "buildInfo", "levelSelect", "speedSelect", "trialCounter", "scoreDisplay",
    "letterDisplay", "posBtn", "audioBtn", "startBtn", "summary", "summaryTitle",
    "summaryMessage", "posStats", "audioStats"
  ];
  const elements = Object.fromEntries(ids.map((id) => [id, createElement()]));
  elements.buildInfo.dataset.buildTime = "__BUILD_TIMESTAMP__";
  elements.levelSelect.value = "2";
  elements.speedSelect.value = "2600";
  const random = Object.create(Math);
  random.random = () => 0;
  const handlers = {};
  const context = {
    ...clock,
    Math: random,
    document: {
      querySelectorAll: () => cells,
      getElementById: (id) => elements[id]
    },
    speechSynthesis: { cancel() {}, speak() {} },
    SpeechSynthesisUtterance: function (letter) { this.text = letter; },
    addEventListener: (name, handler) => { handlers[name] = handler; }
  };
  context.window = context;
  vm.createContext(context);
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)];
  assert.ok(scripts.length, "Scripts du jeu introuvables");
  for (const [, file] of scripts) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }
  return { clock, cells, elements, keyDown: (key) => handlers.keydown({ key }) };
}

test("un redémarrage rapide conserve le stimulus pendant toute sa durée", () => {
  const { clock, cells, elements } = createApp();
  elements.startBtn.click();
  clock.advance(400);
  elements.startBtn.click();
  elements.startBtn.click();
  assert.equal(cells.filter((cell) => cell.classList.contains("active")).length, 1);
  clock.advance(500);
  assert.equal(cells.filter((cell) => cell.classList.contains("active")).length, 1);
  clock.advance(400);
  assert.equal(cells.filter((cell) => cell.classList.contains("active")).length, 0);
});

test("une partie décompte les correspondances et les réponses manquées", () => {
  const { clock, elements, keyDown } = createApp();
  elements.startBtn.click();
  elements.posBtn.click();
  assert.equal(elements.scoreDisplay.textContent, "0");
  clock.advance(5200);
  elements.posBtn.click();
  elements.posBtn.click();
  keyDown("l");
  assert.equal(elements.scoreDisplay.textContent, "2");
  clock.advance(18 * 2600);
  assert.equal(elements.posStats.textContent, "6% (1/18, 0 err.)");
  assert.equal(elements.audioStats.textContent, "6% (1/18, 0 err.)");
  assert.equal(elements.summary.classList.contains("visible"), true);
  assert.equal(elements.posBtn.disabled, true);
  assert.equal(elements.levelSelect.disabled, false);
});

test("les règles distinguent fausses alertes, correspondances et oublis", () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root, "game.js"), "utf8"), context);
  const values = [0, 0, 0.2, 0.2, 0.9, 0.9, 0.2, 0.2, 0, 0];
  const game = context.DualNBackGame.createGame(1, 3, () => {
    assert.ok(values.length, "Trop de tirages aléatoires");
    return values.shift();
  });

  game.next();
  assert.equal(game.guess("pos"), null);
  game.next();
  assert.equal(game.guess("pos").correct, false);
  assert.equal(game.guess("pos"), null);
  game.next();
  const hit = game.guess("pos");
  assert.equal(hit.correct, true);
  assert.equal(hit.score, 1);
  assert.equal(game.next(), null);

  const result = game.results();
  assert.equal(result.pos.hits, 1);
  assert.equal(result.pos.total, 1);
  assert.equal(result.pos.falseAlarms, 1);
  assert.equal(result.audio.hits, 0);
  assert.equal(result.audio.total, 1);
  assert.equal(result.audio.percentage, 0);
  assert.equal(result.average, 50);
});

test("les quatre niveaux évaluent tous les tours comparables, y compris le dernier", () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root, "game.js"), "utf8"), context);

  for (const level of [1, 2, 3, 4]) {
    const game = context.DualNBackGame.createGame(level, 20, () => 0);
    let score = 0;
    for (let trial = game.next(); trial; trial = game.next()) {
      if (trial.index <= level) {
        assert.equal(game.guess("pos"), null);
      } else {
        game.guess("pos");
        score = game.guess("audio").score;
      }
    }
    const result = game.results();
    assert.equal(score, 2 * (20 - level));
    assert.equal(result.pos.total, 20 - level);
    assert.equal(result.audio.hits, 20 - level);
  }
});

test("une catégorie sans correspondance conserve son bilan documenté", () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root, "game.js"), "utf8"), context);
  const values = [0, 0, 0.2, 0.2, 0.9, 0.9];
  const game = context.DualNBackGame.createGame(1, 2, () => values.shift());

  game.next();
  game.next();
  assert.equal(game.guess("pos").correct, false);
  assert.equal(game.next(), null);
  const result = game.results();
  assert.equal(result.pos.total, 0);
  assert.equal(result.pos.falseAlarms, 1);
  assert.equal(result.pos.percentage, 100);
});
