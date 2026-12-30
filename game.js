(() => {
  const LETTERS = ["B", "V", "C", "H", "K", "L", "M", "R", "S"];

  function generateSequence(length, level, random) {
    const sequence = [];
    for (let i = 0; i < length; i++) {
      let pos = Math.floor(random() * 9);
      let letter = LETTERS[Math.floor(random() * LETTERS.length)];

      if (i >= level && random() < 0.32) {
        pos = sequence[i - level].pos;
      }
      if (i >= level && random() < 0.32) {
        letter = sequence[i - level].letter;
      }
      sequence.push({ pos, letter });
    }
    return sequence;
  }

  function createGame(level, length, random = Math.random) {
    const sequence = generateSequence(length, level, random);
    const stats = {
      pos: { hits: 0, misses: 0, falseAlarms: 0 },
      audio: { hits: 0, misses: 0, falseAlarms: 0 }
    };
    let index = -1;
    let answered = { pos: false, audio: false };
    let score = 0;

    function matches(type) {
      const property = type === "pos" ? "pos" : "letter";
      return sequence[index][property] === sequence[index - level][property];
    }

    function next() {
      if (index >= sequence.length) return null;
      if (index >= level) {
        for (const type of ["pos", "audio"]) {
          if (matches(type) && !answered[type]) stats[type].misses++;
        }
      }

      index++;
      if (index >= sequence.length) return null;
      answered = { pos: false, audio: false };
      return { index: index + 1, ...sequence[index] };
    }

    function guess(type) {
      if (type !== "pos" && type !== "audio") {
        throw new TypeError(`Type de réponse inconnu : ${type}`);
      }
      if (index < level || index >= sequence.length || answered[type]) return null;
      answered[type] = true;
      const correct = matches(type);
      if (correct) {
        stats[type].hits++;
        score++;
      } else {
        stats[type].falseAlarms++;
      }
      return { correct, score };
    }

    function results() {
      function summarize(type) {
        const { hits, misses, falseAlarms } = stats[type];
        const total = hits + misses;
        const percentage = total ? Math.round((hits / total) * 100) : 100;
        return { hits, total, falseAlarms, percentage };
      }
      const pos = summarize("pos");
      const audio = summarize("audio");
      return { pos, audio, average: (pos.percentage + audio.percentage) / 2 };
    }

    return { next, guess, results };
  }

  globalThis.DualNBackGame = { createGame };
})();
