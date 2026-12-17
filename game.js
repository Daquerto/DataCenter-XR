"use strict";
const svg = (d) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  d +
  '"/></svg>';
function prepend(id, d) {
  $(id).insertAdjacentHTML("afterbegin", svg(d));
}
prepend("map", "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17m6-14v17");
prepend("home", "M3 11l9-8 9 8M6 9v12h12V9M10 21v-7h4v7");
prepend(
  "vr",
  "M5 5h14q3 0 3 4v7q0 5-6 2l-4-3-4 3q-6 3-6-2V9q0-4 3-4M7 10v2m10-2v2",
);
prepend("full", "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6");
const $box = $("box"),
  keys = new Set(),
  pads = { x: 0, y: 0 };
let step = 0,
  mistakes = 0,
  start = 0,
  finished = 0,
  log = [],
  target = racks[9],
  current = null,
  mode = "",
  msg = "",
  noticeTimer,
  ac,
  enabled = false,
  fan,
  vrSession = null,
  fps = 0,
  last = 0;
function soundIcon() {
  $("audio").innerHTML = svg(
    "M3 9h4l5-4v14l-5-4H3z " +
      (enabled ? "M16 8q4 4 0 8M19 5q7 7 0 14" : "M16 9l6 6m0-6-6 6"),
  );
}
soundIcon();
function audioStart() {
  try {
    ac ??= new AudioContext();
    ac.resume();
    if (!fan) {
      let buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
        data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      let n = ac.createBufferSource(),
        f = ac.createBiquadFilter();
      n.buffer = buf;
      n.loop = true;
      f.type = "lowpass";
      f.frequency.value = 690;
      fan = ac.createGain();
      n.connect(f).connect(fan).connect(ac.destination);
      n.start();
    }
    enabled = true;
    fan.gain.value = 0.085;
    soundIcon();
  } catch {
    toast("Аудио недоступно");
  }
}
function spatialBeep() {
  if (!enabled || !start || step >= 9 || (document.hidden && !immersive))
    return;
  let source = ac.createOscillator(),
    gain = ac.createGain(),
    pan = ac.createStereoPanner(),
    t = ac.currentTime;
  let pos = target.point.clone().applyMatrix4(camera.matrixWorldInverse);
  pan.pan.value = T.MathUtils.clamp(pos.x / Math.max(1, pos.length()), -1, 1);
  source.frequency.value = 485;
  gain.gain.value = 0.032 / Math.max(1, pos.length() * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.00001, t + 0.32);
  source.connect(gain).connect(pan).connect(ac.destination);
  source.start();
  source.stop(t + 0.32);
}
setInterval(spatialBeep, 4400);
function ping(ok = true) {
  if (!enabled) return;
  let n = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime;
  n.frequency.value = ok ? 790 : 164;
  g.gain.value = 0.07;
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  n.connect(g).connect(ac.destination);
  n.start();
  n.stop(t + 0.22);
}
$("audio").onclick = () => {
  if (enabled) {
    enabled = false;
    fan.gain.value = 0;
    soundIcon();
  } else audioStart();
  toast(enabled ? "Звук включён" : "Звук выключен");
};
function toast(s) {
  clearTimeout(noticeTimer);
  $("toast").textContent = s;
  noticeTimer = setTimeout(() => ($("toast").textContent = ""), 2900);
}
function elapsed() {
  return start ? Math.floor(((finished || Date.now()) - start) / 1000) : 0;
}
function time() {
  let s = elapsed();
  return (
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0")
  );
}
function rackName() {
  return target.name;
}
function plan() {
  if (rowData()) return [rowData()[0], rowData()[1], "Открыть пульт"];
  if (step === 11 && scenario())
    return ["Смена завершена", scenario().result, "Итоги смены"];
  return [
    [
      "Сбой в серверной",
      "Найдите аварийную стойку и определите причину по датчикам. В серии пять разных неисправностей.",
      "Начать смену",
    ],
    [
      "Найдите стойку",
      "Откройте карту, найдите узел с аварийным сигналом и перейдите к нему.",
      "Открыть карту",
    ],
    [
      "Проведите диагностику",
      "Сопоставьте показания датчиков и журнал событий узла " +
        rackName() +
        ".",
      "Открыть консоль",
    ],
    [
      "Выберите резерв",
      "Найдите узел, который примет нагрузку без перегрузки.",
      "Сравнить узлы",
    ],
    [
      "Переведите трафик",
      "Направьте запросы на резервный узел. Проверьте активные сессии.",
      "Маршрутизация",
    ],
    [
      "Подготовьте узел",
      "Отключите обслуживаемый сервер перед извлечением модуля.",
      "Управление питанием",
    ],
    [
      "Извлеките диск",
      "Потяните неисправный диск вниз на стойке или выберите его в секции U-07.",
      "Открыть секцию",
    ],
    [
      "Подберите замену",
      "Сверьте интерфейс и ёмкость нового диска с исправной парой.",
      "Склад модулей",
    ],
    [
      "Восстановите массив",
      "Включите узел и запустите синхронизацию с исправной копии.",
      "Открыть RAID",
    ],
    [
      "Проверьте узел",
      "Сравните результаты проверки данных и ответа сервиса с нормативом.",
      "Контрольный тест",
    ],
    [
      "Верните нагрузку",
      "Узел прошёл проверку. Выполните безопасный возврат трафика.",
      "Маршрутизация",
    ],
    [
      "Смена завершена",
      "Зеркало восстановлено. Сервис работает штатно.",
      "Итоги смены",
    ],
  ][step];
}
function options() {
  if (rowData()) return caseOptions();
  return (
    {
      2: [
        ["Отказ диска SSD 03", true],
        ["Перегрев процессора", "Температура ниже порога 80 °C."],
        ["Потеря сети", "Оба канала подключены. Потерь пакетов нет."],
      ],
      3: [
        ["Узел R1 · загрузка 68%", "68 + 35 = 103%. Узел будет перегружен."],
        ["Узел R2 · загрузка 32%", true],
        ["Узел R3 · загрузка 14%", "Узел R3 находится на обслуживании."],
      ],
      4: [
        ["Остановить сервер", "На узле ещё есть активные сессии."],
        ["Настроить перенос на R2", true],
      ],
      5: [
        ["Отключить питание всей стойки", "Это остановит соседние серверы."],
        ["Завершить работу сервера U-07", true],
      ],
      6: [1, 2, 3, 4].map((i) => [
        "0" + i,
        i === 3 ? true : "Этот диск исправен. Сверьте номер с журналом.",
      ]),
      7: [
        ["SSD · SATA · 960 ГБ", "Ёмкость меньше ёмкости диска в зеркале."],
        ["SSD · NVMe · 2 ТБ", "Контроллер учебного узла поддерживает SATA."],
        ["SSD · SATA · 1,92 ТБ", true],
      ],
      8: [
        ["Запуск и копирование 04 → 03", true],
        ["Создать пустой массив", "Инициализация уничтожит данные."],
        ["Копирование 03 → 04", "Новый диск пуст. Источник данных — диск 04."],
      ],
      9: [
        ["Тест пройден", true],
        ["Массив повреждён", "Обе копии совпадают. Статус массива Optimal."],
      ],
      10: [
        ["Сразу отключить резерв", "На резерве остаются активные сессии."],
        ["Вернуть трафик поэтапно и оставить R2 в резерве", true],
      ],
    }[step] || []
  );
}
function telemetry() {
  if (rowData())
    return rowData()[2]
      .split(";")
      .map((s) => s.split("|"));
  return (
    {
      2: [
        ["Температура CPU", "54 °C"],
        ["Потери сети", "0%"],
        ["RAID 1 · диски 03 и 04", "Degraded"],
        ["Журнал U-07", "SSD 03 · I/O error"],
      ],
      3: [
        ["Нагрузка U-07", "35 п. п."],
        ["Допустимая загрузка", "до 80%"],
        ["На обслуживании", "R3"],
      ],
      4: [
        ["Маршрут", "U-07 · 124 сессии"],
        ["R2 после переноса", "67%"],
      ],
      5: [
        ["Трафик", "R2 · 100% запросов"],
        ["U-07 · сессии", "0"],
        ["Горячая замена", "нет"],
      ],
      6: [
        ["Питание U-07", "Отключено"],
        ["Последняя ошибка", "SSD 03 · I/O error"],
      ],
      7: [
        ["Свободный слот", "03"],
        ["Парный диск 04", "SATA · 1,92 ТБ"],
      ],
      8: [
        ["SSD 03", "Новый · пусто"],
        ["SSD 04", "Данные исправны"],
      ],
      9: [
        ["RAID 1", "Optimal"],
        ["Расхождений", "0"],
        ["Отклик · норма ≤ 80 мс", "34 мс"],
      ],
      10: [
        ["R2 · трафик", "100%"],
        ["U-07", "Готов"],
      ],
    }[step] || []
  );
}
function refresh() {
  if (typeof saveShift === "function") saveShift();
  if (!processState) $("mission").classList?.remove("working");
  if (typeof assistRefresh === "function") assistRefresh();
  if (processState) {
    renderOp();
    return;
  }
  let [title, desc, action] = plan();
  $("mission").innerHTML =
    '<div class="flex"><span class="pill">' +
    (step === 11 ? "ЗАВЕРШЕНО" : "ИНЦИДЕНТ") +
    '</span><div class="space"></div><small>' +
    (step ? "ЭТАП " + Math.min(10, step) + " / 10" : "СМЕНА " + round) +
    "</small></div><h1>" +
    title +
    "</h1><p>" +
    desc +
    '</p><button class="primary" id="action">' +
    action +
    "</button>" +
    (step
      ? '<div class="progress">' +
        Array.from(
          { length: 10 },
          (_, i) => '<span class="' + (i < step - 1 ? "on" : "") + '"></span>',
        ).join("") +
        "</div>"
      : "");
  $("mission").scrollTop = 0;
  $("action").onclick = actionMain;
  if (typeof attachHelp === "function") attachHelp();
  $("loc").textContent = current
    ? "СТОЙКА " + current.name
    : "ЗАЛ 01  /  РЯДЫ A–B";
  if (immersive) paintMenu();
}
function modal(title, body, sub = "ЗАЛ 01", type = "other") {
  keys.clear();
  mode = type;
  $("inner").innerHTML =
    "<small>" +
    sub +
    "</small><h2>" +
    title +
    "</h2>" +
    body +
    '<div id="notice" role="status"></div>';
  if (!$box.open) $box.showModal();
  if (typeof dialogHelp === "function") dialogHelp(type);
}
function closeBox() {
  if ($box.open) $box.close();
  mode = "";
  msg = "";
}
$("close").onclick = closeBox;
function begin() {
  if (step) return;
  if (!enabled && !ac) audioStart();
  start = Date.now();
  step = 1;
  refresh();
  if (!immersive && !window.isAR) showMap();
}
function actionMain() {
  if (!step) return begin();
  if (step === 11) return results();
  if (step === 1) return showMap();
  visit(target);
}
function showMap() {
  let html =
    '<p>Выберите стойку для перемещения. Аварийный узел отмечен знаком «!».</p><div class="racks">';
  for (let j = 7; j >= 0; j--) {
    for (let s of [0, 1]) {
      let k = j * 2 + s,
        r = racks[k],
        bad = r === target && step < 9;
      html +=
        '<button onclick="visit(racks[' +
        k +
        '])" class="' +
        (bad ? "bad" : "") +
        '">' +
        r.name +
        (bad ? "  !" : "") +
        "</button>";
      if (!s)
        html +=
          '<span class="racknum">' +
          (current && Math.floor(current.index / 2) === j ? "ВЫ ЗДЕСЬ" : "·") +
          "</span>";
    }
  }
  modal(
    "Карта зала",
    html + '</div><center class="mono">ВХОД</center>',
    "16 СТОЕК · 2 РЯДА",
    "map",
  );
}
function visit(r) {
  if (processState) {
    closeBox();
    go(r);
    current = r;
    refresh();
    return;
  }
  if (!step) {
    begin();
    return;
  }
  closeBox();
  go(r);
  current = r;
  if (r !== target || step === 11) {
    refresh();
    if (!immersive)
      modal(
        "Стойка " + r.name,
        '<p>Все системы работают штатно.</p><button onclick="showMap()">Вернуться к карте</button>',
      );
    return;
  }
  if (step === 1) {
    log.push({
      task: "Найти стойку",
      answer: rackName(),
      ok: true,
      sec: elapsed(),
    });
    step = 2;
    ping();
  }
  refresh();
  if (!immersive && !window.isAR) consoleView();
}
function consoleView() {
  let data = telemetry()
    .map(([a, b]) => '<div class="row">' + a + "<b>" + b + "</b></div>")
    .join("");
  let opts = options()
    .map(
      ([s], i) =>
        '<button class="' +
        (!scenario() && step === 6 && i === 2 ? "bad" : "") +
        '" onclick="answer(' +
        i +
        ')">' +
        s +
        "</button>",
    )
    .join("");
  modal(
    plan()[0],
    "<p>" +
      plan()[1] +
      "</p>" +
      data +
      '<div style="height:12px"></div><div class="' +
      (!scenario() && step === 6 ? "slots" : "") +
      '">' +
      opts +
      "</div>",
    rackName() + " / U-07 · " + step + " ИЗ 10",
    "console",
  );
}
function answer(i) {
  if (processState) return;
  let [label, correct] = options()[i];
  log.push({
    task: plan()[0],
    answer: label,
    ok: correct === true,
    sec: elapsed(),
  });
  if (correct !== true) {
    mistakes++;
    if (typeof saveShift === "function") saveShift();
    ping(false);
    msg = correct;
    if (immersive) paintMenu();
    else if (window.isAR) drawAR(true);
    else if ($("notice")) $("notice").textContent = correct;
    if (typeof showHint === "function") showHint(false);
    return;
  }
  if (sequence()) {
    runOperation(i);
    return;
  }
  complete();
}
function complete() {
  msg = "";
  ping();
  closeBox();
  step++;
  if (step === 8 && !scenario()) {
    driveDir = -1;
    driveAge = 0;
  }
  if (step === 7 && incident !== "link") rackState(target, "empty");
  if (step === 9) rackState(target, "ok");
  if (step === 11) {
    closeBox();
    finished = Date.now();
    refresh();
    if (!immersive && !window.isAR) results();
    return;
  }
  refresh();
  if (scenario()) {
    toast("Готово · " + plan()[0]);
    return;
  }
  toast(
    [
      "",
      "",
      "",
      "Диагноз подтверждён",
      "Выбран R2",
      "Сессии перенесены",
      "U-07 обесточен",
      "Диск извлечён",
      "SSD установлен",
      "Массив синхронизирован",
      "Проверка пройдена",
    ][step],
  );
}
function score() {
  return Math.max(0, 100 - mistakes * 5);
}
function results() {
  modal(
    "Сервис восстановлен",
    "<p>" +
      caseName() +
      " · " +
      rackName() +
      ". " +
      (scenario()?.result || "Зеркало восстановлено.") +
      '</p><div class="row">Оценка<b>' +
      score() +
      ' / 100</b></div><div class="row">Время<b>' +
      time() +
      '</b></div><div class="row">Ошибки · −5 баллов за каждую<b>' +
      mistakes +
      '</b></div><button class="primary" onclick="download()">Скачать журнал JSON</button><button onclick="restart()">Новая смена</button>',
    "10 / 10 · ВЫПОЛНЕНО",
  );
}
function download() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            incident: caseName(),
            round,
            rack: rackName(),
            score: score(),
            seconds: elapsed(),
            mistakes,
            hints: window.hints || 0,
            log,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  a.download = "DC-XR.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function restart() {
  if (
    step > 0 &&
    step < 11 &&
    !restoring &&
    !confirm("Сбросить текущую смену и все выполненные действия?")
  )
    return;
  processState = null;
  closeBox();
  rackState(target, "ok");
  if (!restoring) nextIncident();
  target = racks[(target.index + 3 + Math.floor(Math.random() * 9)) % 16];
  rackState(target, "alarm");
  step = mistakes = start = finished = 0;
  log = [];
  current = null;
  go();
  refresh();
}
$("map").onclick = () => (step ? showMap() : begin());
$("home").onclick = () => {
  current = null;
  go();
  refresh();
  toast("Вход в зал");
};
$("help").onclick = () =>
  modal(
    "Управление",
    '<p>Начните смену и выберите аварийную стойку на карте. Нажмите на её метку в зале или откройте консоль кнопкой задания.</p><p>ПК — WASD или стрелки для движения, перетаскивание для обзора. Телефон — круг слева для движения, свайп для обзора. Карта переносит к любой стойке.</p><p>В VR направьте луч контроллера на панель и нажмите курок. Для перехода используйте карту.</p><div class="row">Отрисовка<b>' +
      (gl ? "WebGL" : "Canvas") +
      " · " +
      fps +
      ' FPS</b></div><button onclick="restart()">Начать заново</button>',
  );
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast("Полный экран недоступен");
  }
};
document.addEventListener("click", (e) => {
  if (e.target.closest("button")) ping();
});
let pointer = null,
  dirty = true;
world.onpointerdown = (e) => {
  pointer = { x: e.clientX, y: e.clientY, a: yaw, p: pitch };
  world.setPointerCapture(e.pointerId);
};
world.onpointermove = (e) => {
  if (!pointer) return;
  yaw = pointer.a + (e.clientX - pointer.x) * 0.004;
  pitch = T.MathUtils.clamp(pointer.p + (e.clientY - pointer.y) * 0.003, -1, 1);
  dirty = true;
};
world.onpointercancel = world.onpointerup = () => (pointer = null);
const stick = $("stick");
function shift(e) {
  let b = stick.getBoundingClientRect();
  pads.x = T.MathUtils.clamp((e.clientX - b.left - 49) / 36, -1, 1);
  pads.y = T.MathUtils.clamp((e.clientY - b.top - 49) / 36, -1, 1);
  stick.firstChild.style.transform =
    "translate(" + pads.x * 28 + "px," + pads.y * 28 + "px)";
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  shift(e);
};
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) shift(e);
};
stick.onlostpointercapture = () => {
  pads.x = pads.y = 0;
  stick.firstChild.style.transform = "";
};
window.onkeydown = (e) => {
  if (!$box.open) keys.add(e.code);
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => keys.clear();
function move(dt) {
  let x =
      pads.x +
      Number(keys.has("KeyD") || keys.has("ArrowRight")) -
      Number(keys.has("KeyA") || keys.has("ArrowLeft")),
    z =
      pads.y +
      Number(keys.has("KeyS") || keys.has("ArrowDown")) -
      Number(keys.has("KeyW") || keys.has("ArrowUp"));
  if (!x && !z) return;
  const scale = (dt * 2.15) / Math.max(1, Math.hypot(x, z));
  player.x = T.MathUtils.clamp(
    player.x + scale * (x * Math.cos(yaw) + z * Math.sin(yaw)),
    -1.23,
    1.23,
  );
  player.z = T.MathUtils.clamp(
    player.z + scale * (z * Math.cos(yaw) - x * Math.sin(yaw)),
    L + 0.6,
    2.7,
  );
  dirty = true;
  if (current) {
    current = null;
    refresh();
  }
}
for (let r of racks) {
  let el = document.createElement("button");
  r.pin = el;
  el.onclick = () => visit(r);
  $("pins").append(el);
}
function pins() {
  drivePins();
  let prev = [-999, -999];
  for (let r of [...racks].sort((a, b) =>
    a === target
      ? -1
      : b === target
        ? 1
        : a.point.distanceTo(player) - b.point.distanceTo(player),
  )) {
    let v = r.point.clone().project(camera),
      x = ((v.x + 1) * W) / 2,
      y = ((1 - v.y) * H) / 2,
      s = r.s === 1 ? 1 : 0,
      hot = r === target && step < 9;
    r.pin.hidden = true;
    r.pin.style.display = "none";
    if (
      (!scenario() && step === 6 && r === target) ||
      (!step && !hot) ||
      v.z > 1 ||
      v.z < 0 ||
      x < 44 ||
      x > W - 44 ||
      y < 75 ||
      y > H - 65 ||
      Math.abs(x - prev[s]) < 95 ||
      (!hot && r.point.distanceTo(player) > 5)
    )
      continue;
    prev[s] = x;
    r.pin.hidden = false;
    r.pin.style.display = "flex";
    r.pin.style.left = x + "px";
    r.pin.style.top = y + "px";
    r.pin.className = hot ? "hot" : "";
    r.pin.textContent = r.name + (hot ? " !" : "");
  }
}
let frames = 0,
  stamp = 0,
  cache = "";
function loop(t) {
  let dt = Math.min(0.15, (t - last) / 1000);
  last = t;
  if (++frames && t - stamp > 1000) {
    fps = Math.round((frames * 1000) / (t - stamp));
    stamp = t;
    frames = 0;
  }

  if (window.isAR) {
    if (!renderer) requestAnimationFrame(loop);
    return;
  }
  if (!immersive) {
    if (!$box.open) move(dt);
    viewpoint();
    let key = [
      W,
      H,
      yaw,
      pitch,
      player.x,
      player.z,
      step,
      processState?.kind,
      target.name,
    ].join("|");
    if (cache !== key || dirty) {
      pins();
      if (!renderer) raster();
      cache = key;
      dirty = false;
    }
  }
  animateRoom(t, dt, target, step);
  if (renderer) renderer.render(scene, camera);
  else requestAnimationFrame(loop);
  if ($("time").textContent !== time()) $("time").textContent = time();
}
rackState(target, "alarm");
refresh();
if (renderer) renderer.setAnimationLoop(loop);
else requestAnimationFrame(loop);

const handles = Array.from({ length: 4 }, (_, i) => {
  const h = document.createElement("button");
  h.className = "drive" + (i === 2 ? " bad" : "");
  h.textContent = "0" + (i + 1);
  h.style.display = "none";
  $("pins").append(h);
  let down;
  h.onpointerdown = (e) => {
    down = e.clientY;
    h.setPointerCapture(e.pointerId);
  };
  h.onpointermove = (e) => {
    if (down !== undefined)
      h.style.transform =
        "translate(-50%,calc(-50% + " + Math.max(0, e.clientY - down) + "px))";
  };
  h.onpointerup = (e) => {
    h.style.transform = "";
    down = undefined;
    if (step === 6 && !processState) {
      answer(i);
      if (step === 6) toast(msg);
    }
  };
  h.onpointercancel = () => {
    down = undefined;
    h.style.transform = "";
  };
  return h;
});
function drivePins() {
  handles.forEach((h, i) => {
    h.style.display = "none";
    if (scenario() || processState || step !== 6 || current !== target) return;
    let v = target.front
      .localToWorld(new V((i - 1.5) * 0.264, 0.015, 0))
      .project(camera);
    if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.9 || v.z > 1) return;
    Object.assign(h.style, {
      display: "flex",
      left: ((1 + v.x) * W) / 2 + "px",
      top: ((1 - v.y) * H) / 2 + "px",
      width: Math.max(34, H * 0.072) + "px",
    });
  });
}
