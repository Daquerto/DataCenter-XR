"use strict";
let processState = null,
  previous = -1;
// Synthetic telemetry for the three operations, in seconds of foreground simulation.
function runOperation(index) {
  let [duration, title] = {
    4: [60, "Перенос трафика"],
    8: [90, "Синхронизация RAID 1"],
    10: [30, "Возврат трафика"],
  }[step];
  processState = { duration, title, seconds: 0, paused: false, index };
  previous = -1;
  closeBox();
  refresh();
  renderOp();
}
function reading() {
  let { duration, seconds } = processState,
    f = seconds / duration;
  if (step === 4)
    return [
      "Сессии на U-07",
      Math.ceil(124 * (1 - f)),
      "Загрузка R2",
      Math.round(32 + 35 * f) + "%",
    ];
  if (step === 8)
    return ["Скопировано", (1.92 * f).toFixed(2) + " ТБ", "Ошибки чтения", "0"];
  return [
    "Трафик U-07",
    Math.round(f * 100) + "%",
    "Отклик",
    Math.round(34 + Math.sin(f * pi * 4) * 6) + " мс",
  ];
}
function pauseOp() {
  processState.paused = !processState.paused;
  renderOp();
}
function renderOp() {
  let p = processState,
    [a, b, c, d] = reading(),
    f = p.seconds / p.duration;
  if ($("liveOp")?.dataset?.title === p.title) {
    $("liveOp").textContent = b;
    $("liveSecond").textContent = d;
    $("liveBar").style.width = f * 100 + "%";
    $("liveTime").textContent =
      Math.floor(f * 100) + "% · " + Math.ceil(p.duration - p.seconds) + " с";
    $("pauseBtn").textContent = p.paused ? "Продолжить" : "Пауза";
    if (immersive) paintMenu();
    return;
  }
  $("mission").innerHTML =
    "<small>" +
    rackName() +
    " · U-07 · СИМУЛЯЦИЯ</small><h1>" +
    p.title +
    '</h1><div class="row">' +
    a +
    '<b id="liveOp" data-title="' +
    p.title +
    '">' +
    b +
    '</b></div><div class="row">' +
    c +
    '<b id="liveSecond">' +
    d +
    '</b></div><div class="meter"><div id="liveBar" style="width:' +
    100 * f +
    '%"></div></div><div class="flex"><b id="liveTime" class="mono">' +
    Math.floor(f * 100) +
    "% · " +
    Math.ceil(p.duration - p.seconds) +
    ' с</b><div class="space"></div><button id="pauseBtn" onclick="pauseOp()">' +
    (p.paused ? "Продолжить" : "Пауза") +
    "</button></div>";
  if (immersive) paintMenu();
}
function tickOp(dt) {
  let p = processState;
  if (!p || p.paused || (document.hidden && !immersive)) return;
  p.seconds = Math.min(p.duration, p.seconds + dt);
  if (p.seconds >= p.duration) {
    processState = null;
    complete();
    return;
  }
  if (Math.floor(p.seconds * 4) !== previous) {
    previous = Math.floor(p.seconds * 4);
    renderOp();
  }
}
