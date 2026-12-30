(() => {
  function createScheduler() {
    let interval = null;
    let flash = null;

    function start(callback, delay) {
      clearInterval(interval);
      interval = setInterval(callback, delay);
    }

    function hideAfter(callback, delay) {
      clearTimeout(flash);
      flash = setTimeout(() => {
        flash = null;
        callback();
      }, delay);
    }

    function stop() {
      clearInterval(interval);
      clearTimeout(flash);
      interval = null;
      flash = null;
    }

    return { start, hideAfter, stop };
  }

  function speak(letter) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(letter);
    utterance.lang = "fr-FR";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  }

  globalThis.DualNBackServices = { createScheduler, speak };
})();
