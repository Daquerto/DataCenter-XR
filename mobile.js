"use strict";
window.isAR = false;
let arHint = false,
  held = false,
  practiceAR = false,
  camStream = null,
  requestID = 0,
  pose = null,
  seen = 0,
  scanAt = 0,
  frameID,
  signature = "",
  detector = new AR.Detector(),
  scan = document.createElement("canvas"),
  reader = scan.getContext("2d", { willReadFrequently: true });
const panel = $("spatial"),
  video = $("video");
function arGuide(error = "") {
  modal(
    "AR без шлема",
    (error ? '<p class="err">' + error + "</p>" : "") +
      '<p>1. На ноутбуке откройте метку. Её можно распечатать.</p><a class="markerLink" href="marker.html" target="_blank" rel="noopener">Показать метку и QR-код</a><p>2. Сканируйте QR-код телефоном либо откройте на нём этот сайт и нажмите AR.</p><p>3. Разрешите камеру и наведите её на большой квадрат. Для удобства можно закрепить кадр.</p><button class="primary" onclick="launchAR(false)">Включить камеру</button><button onclick="launchAR(true)">Репетиция без камеры</button><button onclick="leaveAR()">Продолжить в 3D</button>',
    "МОБИЛЬНАЯ ЛАБОРАТОРИЯ",
  );
}
$("ar").onclick = () => arGuide();
function shutdown() {
  requestID++;
  cancelAnimationFrame(frameID);
  camStream?.getTracks().forEach((t) => t.stop());
  camStream = null;
  video.srcObject = null;
  window.isAR = false;
  $("arMode").hidden = true;
  held = false;
  pose = null;
  seen = 0;
  panel.hidden = true;
  keys.clear();
  dirty = true;
}
function leaveAR() {
  shutdown();
  closeBox();
  refresh();
  if (step === 11) results();
}
window.addEventListener("pagehide", shutdown);
async function launchAR(demo) {
  shutdown();
  closeBox();
  let stamp = requestID;
  practiceAR = demo;
  if (!demo) {
    if (!isSecureContext || !navigator.mediaDevices?.getUserMedia)
      return arGuide(
        "Камера требует HTTPS. Откройте ссылку GitHub Pages в браузере телефона.",
      );
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (stamp !== requestID) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      camStream = stream;
      video.srcObject = stream;
      await video.play();
      if (stamp !== requestID) return;
      stream.getVideoTracks()[0].onended = () => {
        if (stamp === requestID) {
          shutdown();
          arGuide("Камера отключилась. Прогресс сохранён в этой вкладке.");
        }
      };
    } catch (e) {
      if (stamp === requestID) {
        shutdown();
        arGuide(
          "Нет доступа к камере. Проверьте разрешение или выберите репетицию.",
        );
      }
      return;
    }
  }
  window.isAR = true;
  arHint = false;
  $("arMode").hidden = false;
  video.hidden = demo;
  panel.hidden = true;
  $("hold").hidden = demo;
  $("hold").textContent = "Закрепить";
  $("aim").hidden = demo;
  msg = "";
  signature = "";
  scanAt = 0;
  $("hold").disabled = true;
  armHint();
  drawAR(true);
  trackAR(performance.now());
}
function holdPose() {
  if (!pose || panel.hidden) return;
  held = !held;
  if (held) {
    video.pause();
    $("hold").textContent = "К камере";
  } else {
    video.play().catch(() => {
      leaveAR();
      arGuide("Перезапустите камеру.");
    });
    $("hold").textContent = "Закрепить";
    pose = null;
    seen = 0;
    panel.hidden = true;
  }
}
function trackAR(t) {
  if (!window.isAR) return;
  if (practiceAR) {
    let size = Math.min(innerWidth * 0.94, (innerHeight - 142) * 0.95),
      x = (innerWidth - size) / 2,
      y = (innerHeight - size) / 2;
    panel.style.transform =
      "translate(" + x + "px," + y + "px) scale(" + size / 600 + ")";
    panel.hidden = false;
    $("track").textContent = "Репетиция · без камеры";
  } else if (!held) {
    if (t - scanAt > 70 && video.readyState >= 2) {
      scanAt = t;
      const scale = Math.min(
          innerWidth / video.videoWidth,
          innerHeight / video.videoHeight,
        ),
        w = video.videoWidth * scale,
        h = video.videoHeight * scale;
      const k = 540 / Math.max(video.videoWidth, video.videoHeight);
      if (
        scan.width !== Math.round(k * video.videoWidth) ||
        scan.height !== Math.round(k * video.videoHeight)
      ) {
        scan.width = Math.round(k * video.videoWidth);
        scan.height = Math.round(k * video.videoHeight);
      }
      reader.drawImage(video, 0, 0, scan.width, scan.height);
      const found = detector
        .detect(reader.getImageData(0, 0, scan.width, scan.height))
        .find((m) => m.id === markerID);
      if (found) {
        const points = found.corners.map((p) => ({
          x: (innerWidth - w) / 2 + (p.x * w) / scan.width,
          y: (innerHeight - h) / 2 + (p.y * h) / scan.height,
        }));
        if (pose && t - seen < 300)
          points.forEach((v, i) => {
            let old = pose[i],
              f = Math.hypot(v.x - old.x, v.y - old.y) > 14 ? 0.88 : 0.38;
            v.x = old.x + (v.x - old.x) * f;
            v.y = old.y + (v.y - old.y) * f;
          });
        const m = projection(points);
        if (m) {
          if (!pose) {
            ping();
            armHint();
          }
          pose = points;
          seen = t;
          panel.style.transform = "matrix3d(" + m.join(",") + ")";
          panel.hidden = false;
        }
      }
    }
    if (!seen || t - seen > 440) {
      pose = null;
      panel.hidden = true;
      $("aim").textContent =
        "Наведите камеру на квадрат целиком. Если метка не видна, отодвиньте телефон.";
    }
    $("hold").disabled = !pose;
    $("aim").hidden = !!pose;
    $("track").textContent = pose ? "AR · метка найдена" : "AR · поиск метки";
  } else $("track").textContent = "Снимок · камера на паузе";
  drawAR(false);
  frameID = requestAnimationFrame(trackAR);
}
function arRack(i) {
  if (racks[i] !== target) {
    msg = "Здесь всё исправно. Выберите стойку со знаком «!».";
    ping(false);
    requestHint();
    return;
  }
  msg = "";
  visit(target);
}
function drawAR(force) {
  if (!window.isAR) return;
  let key = [
    step,
    arHint,
    msg,
    processState?.paused,
    Math.floor(processState?.seconds || 0),
  ].join("|");
  if (!force && signature === key) return;
  signature = key;
  let [title, desc] = plan(),
    body = "",
    tip = arHint ? advice() : msg || desc;
  if (processState) {
    const p = processState,
      [a, b, c, d] = reading();
    title = p.title;
    tip = advice();
    body =
      '<div class="readout">' +
      a +
      " · " +
      b +
      "<br>" +
      c +
      " · " +
      d +
      '</div><div class="meter"><div style="width:' +
      (100 * p.seconds) / p.duration +
      '%"></div></div><button onclick="pauseOp()">' +
      (p.paused ? "Продолжить" : "Пауза") +
      " · " +
      Math.ceil(p.duration - p.seconds) +
      " с</button>";
  } else if (step === 0) {
    tip =
      "Выберите аварийную стойку, найдите отказавший диск и восстановите сервис. Нажимайте прямо на панель.";
    body =
      '<div class="driveArt"><span></span><span></span><span class="broken"></span><span></span></div><button class="primary" onclick="begin()">Начать смену</button>';
  } else if (step === 1) {
    tip = arHint ? advice() : msg || "Нажмите на стойку со знаком «!».";
    body =
      '<div class="squareMap">' +
      racks
        .map(
          (r, i) =>
            '<button class="' +
            (r === target ? "bad" : "") +
            '" onclick="arRack(' +
            i +
            ')">' +
            r.name +
            (r === target ? " !" : "") +
            "</button>",
        )
        .join("") +
      "</div>";
  } else if (step === 11) {
    tip = "Трафик возвращён. Резерв готов к работе.";
    body =
      '<div class="readout">' +
      score() +
      "/100 · " +
      time() +
      "<br>Ошибки · " +
      mistakes +
      '</div><button class="primary" onclick="download()">Скачать журнал</button><button onclick="restart()">Новая смена</button>';
  } else {
    if (!arHint && !msg)
      tip = step === 6 ? "Нажмите на неисправный накопитель." : desc;
    let list = options()
      .map(
        ([s, ok], i) =>
          '<button class="' +
          (arHint && ok === true
            ? "clue"
            : step === 6 && i === 2
              ? "bad"
              : "") +
          '" onclick="answer(' +
          i +
          ')">' +
          s +
          "</button>",
      )
      .join("");
    body =
      '<div class="tele">' +
      telemetry()
        .map(([k, v]) => "<div>" + k + "<b>" + v + "</b></div>")
        .join("") +
      "</div>" +
      (step === 6 ? '<div class="driveArt">' + list + "</div>" : list);
  }
  panel.innerHTML =
    "<small>DC / " +
    (step > 1 ? rackName() + " · U-07" : "01") +
    " <b>" +
    (step === 11 ? "ИТОГ" : step ? "ШАГ " + step + " / 10" : "СМЕНА") +
    "</b></small><h2>" +
    title +
    '</h2><p class="' +
    (arHint ? "lit" : "") +
    '">' +
    tip +
    "</p>" +
    body;
}
if (location.hash === "#ar") arGuide();
