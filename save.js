"use strict";
// Different GitHub Pages projects can share an origin. Scope the save to this directory.
const slot = "dcxr-12:" + new URL(".", location.href).pathname;
let storageWarned = false,
  restoring = false;
function saveShift() {
  if (restoring) return;
  try {
    localStorage.setItem(
      slot,
      JSON.stringify({
        incident,
        round,
        step,
        mistakes,
        seconds: elapsed(),
        done: !!finished,
        log,
        target: target.index,
        current: current?.index,
        job: processState,
        hints: window.hints,
      }),
    );
  } catch (e) {
    if (!storageWarned) {
      storageWarned = true;
      toast("Хранилище недоступно. Не закрывайте вкладку.");
    }
  }
}
function restoreShift() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(slot));
  } catch {
    return;
  }
  if (
    !data ||
    !racks[data.target] ||
    !Number.isInteger(data.step) ||
    data.step < 0 ||
    data.step > 11 ||
    !Array.isArray(data.log)
  )
    return;
  restoring = true;
  try {
    rackState(target, "ok");
    restoreCase(data);
    target = racks[data.target];
    step = data.step;
    current = racks[data.current] || null;
    mistakes = data.mistakes;
    log = data.log;
    window.hints = data.hints || 0;
    start = step ? Date.now() - data.seconds * 1000 : 0;
    finished = data.done ? Date.now() : 0;
    processState =
      data.job && sequence()?.includes(data.job.kind) ? data.job : null;
    if (processState) {
      processState.title = names[processState.kind];
      processState.feedback = "";
    }
    rackState(
      target,
      step >= 9 ? "ok" : step === 7 && incident !== "link" ? "empty" : "alarm",
    );
    go(current);
    refresh();
    dirty = true;
    if (step)
      toast(
        "Смена восстановлена · " +
          (step === 11 ? "Итоги" : "Шаг " + step + " из 10"),
      );
  } finally {
    restoring = false;
  }
}
restoreShift();
window.addEventListener("storage", (e) => {
  if (e.key !== slot) return;
  if (e.newValue) {
    closeBox();
    restoreShift();
  } else if (step) {
    closeBox();
    restoring = true;
    restart();
    restoring = false;
  }
});
