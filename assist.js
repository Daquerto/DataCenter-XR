"use strict";
window.hints = 0;
let idleTimer;
function advice() {
  if (processState) return taskInfo()[1];
  if (rowData()) return "Выберите «" + rowData()[3] + "». " + rowData()[1];
  return [
    "Для тренировки нажмите «Начать смену». Для камеры выберите AR.",
    "Нажмите на оранжевую стойку " + rackName() + " со знаком «!».",
    "Выберите «Отказ диска SSD 03». У него ошибка чтения, температура и сеть в норме.",
    "Выберите R2. Загрузка составит 32 + 35 = 67%. R1 перегрузится, R3 недоступен.",
    "Переведите запросы на R2. Пока есть сессии, выключать сервер рано.",
    "Завершите работу только U-07. Остальные серверы должны работать.",
    "Выберите диск 03 с оранжевой рамкой. Это номер из журнала ошибок.",
    "Выберите SATA 1,92 ТБ. Интерфейс и ёмкость совпадают с диском 04.",
    "Копируйте с исправного 04 на новый 03. Обратное направление затрёт данные.",
    "Выберите «Тест пройден». Расхождений нет, 34 мс меньше 80 мс.",
    "Возвращайте трафик поэтапно. Оставьте R2 доступным для резерва.",
    "Скачайте журнал JSON или начните новую смену.",
  ][step];
}
function armHint() {
  clearTimeout(idleTimer);
  if (step > 0 && step < 11)
    idleTimer = setTimeout(() => showHint(false), 18000);
}
function assistRefresh() {
  if (!step) window.hints = 0;
  armHint();
  if (window.isAR) {
    arHint = false;
    drawAR(true);
  }
}
function helpMarkup() {
  return '<button class="hintBtn" onclick="requestHint()">Подсказка</button><div class="advice" role="status" hidden></div>';
}
function attachHelp() {
  if (step === 0)
    $("mission").insertAdjacentHTML(
      "beforeend",
      '<button class="hintBtn" onclick="arGuide()">AR без шлема</button>',
    );
  else if (step < 11)
    $("mission").insertAdjacentHTML("beforeend", helpMarkup());
}
function dialogHelp(type) {
  if (type === "console" || type === "map") {
    $("inner").insertAdjacentHTML("beforeend", helpMarkup());
    armHint();
  }
}
function requestHint() {
  showHint(true);
}
function showHint(manual) {
  if (immersive) return;
  clearTimeout(idleTimer);
  if (manual) window.hints++;
  if (typeof saveShift === "function") saveShift();
  if (window.isAR) {
    arHint = true;
    drawAR(true);
    return;
  }
  let root = $box.open ? $("inner") : $("mission"),
    area = root.querySelector(".advice");
  if (!area) return;
  if (manual && !area.hidden) {
    area.hidden = true;
    return;
  }
  area.hidden = false;
  area.textContent =
    (!processState && !$box.open && (scenario() || step !== 6)
      ? "Нажмите «" + plan()[2] + "». "
      : "") + advice();
  let choice =
    step === 1
      ? root.querySelector(".racks .bad")
      : root.querySelectorAll('button[onclick^="answer"]')[
          options().findIndex((o) => o[1] === true)
        ];
  if (choice) choice.classList.add("clue");
  if ($box.open && manual) area.scrollIntoView({ block: "nearest" });
  else if (!$box.open) root.scrollTop = root.scrollHeight;
}
attachHelp();
