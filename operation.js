"use strict";
// One shared set of controls for the room, the marker console and VR.
let processState = null;
const jobs = {
  4: ["patch", "transfer"],
  5: ["power"],
  6: ["screws", "pull"],
  7: ["insert", "lock"],
  8: ["copy", "verify"],
  9: ["test"],
  10: ["return", "standby"],
};
const names = {
  patch: "Патч-панель R2",
  transfer: "Перенос трафика",
  power: "Отключение U-07",
  screws: "Фиксаторы SSD 03",
  pull: "Извлечение SSD 03",
  insert: "Установка SSD 03",
  lock: "Фиксация SSD 03",
  copy: "Зеркало RAID 1",
  verify: "Контрольная сумма",
  test: "Проверка узла",
  return: "Возврат трафика",
  standby: "Резервирование",
};
const palette = ["#58e3cf", "#ffba62", "#a599ff"];
const lines = ["LAN", "SYNC", "MON"];
const sliderStops = {
  transfer: [25, 50, 100],
  return: [10, 30, 60, 100],
  pull: [100],
  insert: [100],
};
for (const [id, task] of Object.entries(actions)) names[id] = task[0];
for (const [id, task] of Object.entries(tuning)) {
  names[id] = task[0];
  sliderStops[id] = task[1];
}
function makeJob(kind) {
  return {
    kind,
    title: names[kind],
    values: [0, 0, 0, 0],
    selected: -1,
    level: 0,
    value: 0,
    turns: kind === "verify" ? [1, 8, 3, 7] : kind === "lock" ? [3, 3] : [0, 0],
    feedback: "",
  };
}
function runOperation() {
  closeBox();
  msg = "";
  processState = makeJob(sequence()[0]);
  refresh();
}
function taskInfo(p = processState) {
  let k = p.kind,
    goal = sliderStops[k]?.[p.level];
  if (actions[k]) {
    let [, q, labels, order] = actions[k];
    return [q, order.map((i) => labels[i]).join(" → ")];
  }
  if (tuning[k]) {
    const task = tuning[k];
    return [
      task[2] + (task[1].length > 1 ? " " + goal + "%." : ""),
      "Регулятор на " + goal + "%, затем подтвердите.",
    ];
  }
  return {
    patch: [
      "Соедините одинаковые порты слева и справа.",
      "Нажмите LAN слева, затем LAN справа. Повторите для SYNC и MON.",
    ],
    transfer: [
      "Переведите на R2 " + goal + "% трафика.",
      "Поставьте " + goal + "% на шкале и подтвердите перенос.",
    ],
    power: [
      "Отключите обе линии питания сервера.",
      "Нажмите A и B. Убедитесь, что оба индикатора погасли.",
    ],
    screws: [
      "Поверните оба фиксатора против часовой стрелки.",
      "Каждый фиксатор поверните влево на 3 деления. Можно нажимать «−».",
    ],
    pull: [
      "Потяните ручку вправо до конца.",
      "Сдвиньте ползунок до 100% и нажмите «Извлечь».",
    ],
    insert: [
      "Вставьте новый модуль до упора.",
      "Перетащите ручку вправо до 100% и нажмите «Установить».",
    ],
    lock: [
      "Затяните оба фиксатора по часовой стрелке.",
      "Поверните оба вправо на 3 деления или нажимайте «+».",
    ],
    copy: [
      "Выберите источник, затем диск назначения.",
      "Сначала нажмите 04 с данными, затем пустой 03.",
    ],
    verify: [
      "Сверьте код с SSD 04 и выставьте его на панели.",
      "Вращайте цифры вверх или вниз. Цель — 3 6 4 9.",
    ],
    test: [
      "Запустите три проверки и изучите результаты.",
      "Нажмите RAID, сеть и отклик. Все три должны стать зелёными.",
    ],
    return: [
      "Установите долю U-07 на " + goal + "%.",
      "Сдвиньте ползунок до " +
        goal +
        "% и подтвердите. Остаток останется на R2.",
    ],
    standby: [
      "Оставьте R2 в горячем резерве.",
      "Нажмите «Резерв», затем подтвердите.",
    ],
  }[k];
}
function meterText(p = processState) {
  let v = p.value;
  if (tuning[p.kind]) return tuning[p.kind][3](v);
  if (p.kind === "transfer")
    return (
      "Сессии U-07 · " +
      Math.ceil((124 * (100 - v)) / 100) +
      "   /   R2 · " +
      Math.round(32 + 0.35 * v) +
      "%"
    );
  if (p.kind === "return")
    return (
      "R2 · " +
      (100 - v) +
      "%   /   Отклик · " +
      (32 + Math.round(v * 0.11)) +
      " мс"
    );
  return (p.kind === "insert" ? "Установлено" : "Извлечено") + " · " + v + "%";
}
function goalDigits() {
  return [3, 6, 4, 9];
}
function valid(p) {
  if (actions[p.kind]) return p.level === actions[p.kind][3].length;
  switch (p.kind) {
    case "patch":
    case "test":
      return p.values.slice(0, 3).every(Boolean);
    case "power":
      return p.values[0] && p.values[1];
    case "screws":
      return p.turns.every((v) => v === 3);
    case "lock":
      return p.turns.every((v) => v === 0);
    case "verify":
      return p.turns.every((v, i) => v === goalDigits()[i]);
    case "copy":
    case "standby":
      return p.values[0] === 1;
    default:
      return p.value === sliderStops[p.kind][p.level];
  }
}
function recordAction(p, label, ok) {
  log.push({ task: p.title, answer: label, ok, sec: elapsed() });
}
function redrawJob() {
  if (!processState) return;
  if (typeof saveShift === "function") saveShift();
  if (typeof armHint === "function") armHint();
  renderOp();
  if (window.isAR) drawAR(true);
}
function work(action, i = 0, n = 0) {
  let p = processState;
  if (!p) return;
  let k = p.kind;
  p.feedback = "";
  const fail = (s) => {
    p.feedback = s;
    ping(false);
    recordAction(p, s, false);
    redrawJob();
  };
  if (action === "confirm") {
    if (!valid(p)) return fail(taskInfo(p)[1]);
    recordAction(p, sliderStops[k] ? p.value + "%" : "Готово", true);
    if (sliderStops[k] && p.level + 1 < sliderStops[k].length) {
      p.level++;
      p.feedback = "";
      redrawJob();
      return;
    }
    let next = sequence()[sequence().indexOf(k) + 1];
    if (next) {
      processState = makeJob(next);
      msg = "";
      refresh();
      return;
    }
    processState = null;
    complete();
    return;
  }
  if (action === "task" && actions[k]) {
    if (p.values[i]) return;
    if (actions[k][3][p.level] !== i)
      return fail("Следующий шаг · " + actions[k][2][actions[k][3][p.level]]);
    p.values[i] = 1;
    p.level++;
  }
  if (action === "port") {
    if (p.values[i]) return;
    if (!n) p.selected = i;
    else if (p.selected === i) {
      p.values[i] = 1;
      p.selected = -1;
    } else return fail("Выберите одинаковые обозначения на обоих концах.");
  }
  if (action === "switch") p.values[i] = 1 - p.values[i];
  if (action === "test") p.values[i] = 1;
  if (action === "dial")
    p.turns[i] =
      k === "verify"
        ? (p.turns[i] + n + 10) % 10
        : Math.max(0, Math.min(3, p.turns[i] - n));
  if (action === "level") p.value = Math.min(100, Math.max(0, p.value + n));
  if (action === "disk") {
    if (i === 1) {
      p.selected = 1;
      p.values[0] = 0;
    } else if (p.selected === 1) p.values[0] = 1;
    else return fail("Начните с диска 04. На диске 03 данных нет.");
  }
  if (action === "standby") p.values[0] = i;
  redrawJob();
}
function jobHTML() {
  const p = processState,
    k = p.kind;
  const button = (s, a, i = 0, n = 0, on = false) =>
    '<button class="' +
    (on ? "engaged" : "") +
    '" onclick="work(\'' +
    a +
    "'," +
    i +
    "," +
    n +
    ')">' +
    s +
    "</button>";
  let html = "";
  if (actions[k]) html = actionPanel(p, button);
  else if (k === "patch") {
    let port = (i, side) =>
      button(
        '<i style="--wire:' +
          palette[i] +
          '"></i>' +
          lines[i] +
          (p.values[i] ? " ✓" : ""),
        "port",
        i,
        side,
        p.values[i] || (!side && p.selected === i),
      );
    let paths = lines
      .map((_, i) =>
        p.values[i]
          ? '<path d="M0 ' +
            (i * 60 + 30) +
            " C70 " +
            (i * 60 + 30) +
            " 30 " +
            ([1, 2, 0][i] * 60 + 30) +
            " 100 " +
            ([1, 2, 0][i] * 60 + 30) +
            '" stroke="' +
            palette[i] +
            '" stroke-width="5" fill="none"/>'
          : "",
      )
      .join("");
    html =
      '<div class="patch"><div>' +
      [0, 1, 2].map((i) => port(i, 0)).join("") +
      '</div><svg viewBox="0 0 100 180" preserveAspectRatio="none">' +
      paths +
      "</svg><div>" +
      [2, 0, 1].map((i) => port(i, 1)).join("") +
      "</div></div>";
  } else if (sliderStops[k]) {
    html =
      (["insert", "pull"].includes(k)
        ? '<div class="bay"><div class="ssd ' +
          (k === "pull" ? "fault" : "") +
          '" style="--offset:' +
          (k === "pull" ? p.value : 100 - p.value) * 1.5 +
          '%">SSD 03</div></div>'
        : "") +
      '<div class="controlMeter"><strong>' +
      p.value +
      "%</strong><span>" +
      meterText(p) +
      '</span></div><div class="fader">' +
      button("−", "level", 0, -5) +
      '<input aria-label="Положение регулятора" type="range" min="0" max="100" step="5" value="' +
      p.value +
      '" oninput="slideJob(this)" onchange="ping()">' +
      button("+", "level", 0, 5) +
      "</div>";
  } else if (k === "screws" || k === "lock" || k === "verify") {
    html =
      (k === "verify" ? '<div class="reference">SSD 04 · 3 6 4 9</div>' : "") +
      '<div class="rotors">' +
      p.turns
        .map(
          (v, i) =>
            "<div>" +
            button("+", "dial", i, 1) +
            '<button class="rotor ' +
            (k === "verify" ? "digit" : "") +
            '" data-dial="' +
            i +
            '" aria-label="Регулятор ' +
            (i + 1) +
            '" style="--angle:' +
            -v * 60 +
            'deg">' +
            (k === "verify" ? v : "<span></span>") +
            "</button>" +
            button("−", "dial", i, -1) +
            "<b>" +
            (k === "verify"
              ? v === goalDigits()[i]
                ? "✓"
                : "·"
              : (k === "lock" ? 3 - v : v) + " / 3") +
            "</b></div>",
        )
        .join("") +
      "</div>";
  } else if (k === "power")
    html =
      '<div class="bank">' +
      ["A", "B"]
        .map((s, i) =>
          button(
            '<span class="rocker"></span>' +
              s +
              " · " +
              (p.values[i] ? "ВЫКЛ" : "ВКЛ"),
            "switch",
            i,
            0,
            p.values[i],
          ),
        )
        .join("") +
      "</div>";
  else if (k === "copy")
    html =
      '<div class="bank">' +
      button("04 · Данные", "disk", 1, 0, p.selected === 1) +
      button(
        "03 · " + (p.values[0] ? "Копия" : "Пусто"),
        "disk",
        0,
        0,
        p.values[0],
      ) +
      "</div>";
  else if (k === "standby")
    html =
      '<div class="bank">' +
      button("Отключён", "standby", 0) +
      button("Резерв", "standby", 1, 0, p.values[0]) +
      "</div>";
  else
    html =
      '<div class="bank checks">' +
      ["RAID", "Сеть", "Отклик"]
        .map((s, i) =>
          button(
            s +
              (p.values[i]
                ? "<br>" + ["Optimal", "0% потерь", "34 мс"][i]
                : ""),
            "test",
            i,
            0,
            p.values[i],
          ),
        )
        .join("") +
      "</div>";
  return (
    '<div class="machine">' +
    html +
    '<button class="primary commitJob" onclick="work(\'confirm\')">' +
    (k === "insert"
      ? "Установить"
      : k === "pull"
        ? "Извлечь"
        : k === "verify"
          ? "Сверить код"
          : "Подтвердить") +
    "</button></div>"
  );
}
function slideJob(el) {
  let p = processState;
  if (!p) return;
  p.value = +el.value;
  p.feedback = "";
  let box = el.closest(".machine");
  box
    .querySelector(".ssd")
    ?.style.setProperty(
      "--offset",
      (p.kind === "pull" ? p.value : 100 - p.value) * 1.5 + "%",
    );
  box.querySelector("strong").textContent = p.value + "%";
  box.querySelector(".controlMeter span").textContent = meterText(p);
  saveShift();
  armHint();
}
function renderOp() {
  if (!processState) return;
  let p = processState;
  if (immersive) {
    paintMenu();
    return;
  }
  if (window.isAR) return;
  $("mission").classList.add("working");
  $("mission").innerHTML =
    "<small>" +
    rackName() +
    " · ШАГ " +
    step +
    " / 10</small><h1>" +
    p.title +
    '</h1><p class="taskText">' +
    (p.feedback || taskInfo()[0]) +
    "</p>" +
    jobHTML() +
    helpMarkup();
}
let turnDrag = null;
document.addEventListener("pointerdown", (e) => {
  let button = e.target.closest("[data-dial]");
  if (!button) return;
  button.setPointerCapture(e.pointerId);
  turnDrag = {
    button,
    i: +button.dataset.dial,
    y: e.clientY,
    x: e.clientX,
    id: e.pointerId,
  };
});
document.addEventListener("pointermove", (e) => {
  if (!turnDrag || e.pointerId !== turnDrag.id) return;
  let d = turnDrag.y - e.clientY + (e.clientX - turnDrag.x);
  turnDrag.button.style.transform =
    "rotate(" + Math.max(-180, Math.min(180, d * 2)) + "deg)";
});
document.addEventListener("pointerup", (e) => {
  if (!turnDrag || turnDrag.id !== e.pointerId) return;
  let { button, i, x, y } = turnDrag;
  turnDrag = null;
  let d = y - e.clientY + e.clientX - x;
  ping();
  work(
    "dial",
    i,
    Math.abs(d) < 12
      ? processState?.kind === "screws"
        ? -1
        : 1
      : Math.sign(d) * Math.min(3, Math.max(1, Math.round(Math.abs(d) / 32))),
  );
});
document.addEventListener("pointercancel", () => {
  turnDrag = null;
});
