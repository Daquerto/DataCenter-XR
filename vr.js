"use strict";
// World-space console. Only teleportation changes the reference pose.
let menu,
  screenMap,
  clicks = [],
  vrMap = false;
function placeMenu() {
  if (!menu) return;
  menu.position
    .copy(rig.position)
    .add(new V(0, 1.52, -1.23).applyQuaternion(rig.quaternion));
  menu.quaternion.copy(rig.quaternion);
}
function paintMenu() {
  if (!menu) return;
  placeMenu();
  if (!scenario() && step === 6 && !processState && !vrMap) {
    menu.position.y = 2.22;
    menu.scale.setScalar(0.78);
  } else menu.scale.setScalar(1);
  let c = screenMap.image.getContext("2d");
  clicks = [];
  function text(s, x, y, size, color = "#e7f5ff", max = 1120) {
    c.fillStyle = color;
    c.font = "bold " + size + "px Arial";
    c.fillText(s, x, y, max);
  }
  function button(x, y, w, h, s, fn, bg = "#19465a") {
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    text(s, x + 14, y + h / 2 + 12, 36, "white", w - 28);
    clicks.push({ x, y, w, h, fn });
  }
  c.fillStyle = "#071422";
  c.fillRect(0, 0, 1200, 900);
  text(
    "DATA CENTER XR    /    " +
      (current ? current.name : "ЗАЛ 01") +
      "    ·    " +
      time() +
      "   ·   " +
      fps +
      " FPS",
    38,
    61,
    31,
    "#70eadb",
  );
  button(958, 15, 212, 68, "Выход VR", () => vrSession.end());
  if (vrMap || step === 1) {
    text("Выберите стойку для перемещения", 36, 145, 47);
    racks.forEach((r, i) =>
      button(
        36 + (i % 4) * 285,
        190 + Math.floor(i / 4) * 136,
        265,
        114,
        r.name + (r === target && step < 9 ? "  !" : ""),
        () => {
          vrMap = false;
          visit(r);
          if (r !== target) {
            msg = "Стойка исправна";
            vrMap = true;
            paintMenu();
          }
        },
        r === target && step < 9 ? "#b54626" : "#1f415b",
      ),
    );
    text(msg || "Аварийный узел выделен оранжевым", 40, 785, 33);
    button(35, 810, 520, 70, "Ко входу", () => {
      current = null;
      go();
      paintMenu();
    });
    if (step !== 1)
      button(590, 810, 565, 70, "Вернуться к заданию", () => {
        vrMap = false;
        visit(target);
      });
  } else if (processState) {
    const p = processState,
      k = p.kind;
    text(p.title, 40, 164, 50);
    text(p.feedback || taskInfo()[0], 40, 235, 37);
    function grid(i, label, action, on = false) {
      button(
        42 + (i % 2) * 562,
        290 + Math.floor(i / 2) * 98,
        535,
        85,
        label,
        action,
        on ? "#077b71" : "#20435e",
      );
    }
    if (actions[k])
      actions[k][2].forEach((label, i) =>
        grid(i, label, () => work("task", i), p.values[i]),
      );
    else if (sliderStops[k]) {
      text(meterText(), 45, 550, 40);
      grid(0, "− 5%", () => work("level", 0, -5));
      grid(1, "+ 5%", () => work("level", 0, 5));
      text(p.value + "%", 45, 460, 56);
    } else if (k === "patch")
      lines.forEach((s, i) => {
        grid(
          i * 2,
          "U-07 / " + s,
          () => work("port", i, 0),
          p.selected === i || p.values[i],
        );
        grid(i * 2 + 1, "R2 / " + s, () => work("port", i, 1), p.values[i]);
      });
    else if (k === "power" || k === "test" || k === "copy" || k === "standby") {
      const list = {
        power: ["A", "B"],
        test: ["RAID", "Сеть", "Отклик"],
        copy: ["03 · пусто", "04 · данные"],
        standby: ["Отключить", "Резерв"],
      }[k];
      list.forEach((s, i) =>
        grid(
          i,
          s,
          () =>
            work(
              {
                power: "switch",
                test: "test",
                copy: "disk",
                standby: "standby",
              }[k],
              i,
            ),
          k === "standby" ? i && p.values[0] : p.values[i] || p.selected === i,
        ),
      );
    } else
      p.turns.forEach((v, i) => {
        let label = i + 1 + " · " + v + "  ";
        grid(i * 2, label + "−", () => work("dial", i, -1));
        grid(i * 2 + 1, label + "+", () => work("dial", i, 1));
      });
    text(taskInfo()[1], 40, 725, 33, "#a4d5e6");
    button(40, 770, 1110, 92, "Подтвердить", () => work("confirm"), "#08776e");
  } else {
    text(plan()[0], 36, 151, 53);
    text(
      !scenario() && step === 6
        ? "Укажите диск лучом на стойке или выберите его номер."
        : plan()[1],
      36,
      216,
      34,
    );
    if (!step) {
      text("Наведите луч контроллера на кнопку и нажмите курок.", 36, 326, 39);
      text("По карте можно перемещаться между стойками.", 36, 399, 39);
      button(36, 530, 1128, 115, "Начать смену", begin, "#08776e");
    } else if (step === 11) {
      text(
        "Время " +
          time() +
          "    Ошибки " +
          mistakes +
          "    Оценка " +
          score() +
          " / 100",
        36,
        380,
        46,
      );
      button(36, 540, 1128, 115, "Новая смена", restart);
    } else {
      telemetry().forEach(([a, b], i) =>
        text(a + "    /    " + b, 36, 275 + 44 * i, 35, "#9ccfe7"),
      );
      let opts = options();
      opts.forEach(([s], i) =>
        button(
          36,
          443 + 82 * i,
          1128,
          72,
          s,
          () => answer(i),
          !scenario() && step === 6 && i === 2 ? "#a14328" : "#1c4963",
        ),
      );
      text(msg, 36, 810, 33, "#ffb386");
      button(36, 828, 1128, 62, "Карта зала", () => {
        vrMap = true;
        paintMenu();
      });
    }
  }
  screenMap.needsUpdate = true;
}
function initMenu() {
  let canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 900;
  screenMap = new T.CanvasTexture(canvas);
  screenMap.colorSpace = T.SRGBColorSpace;
  menu = new T.Mesh(
    new T.PlaneGeometry(1.38, 1.035),
    new T.MeshBasicMaterial({ map: screenMap }),
  );
  scene.add(menu);
  for (let i = 0; i < 2; i++) {
    let controller = renderer.xr.getController(i),
      laser = new T.Line(
        new T.BufferGeometry().setFromPoints([new V(), new V(0, 0, -2.5)]),
        new T.LineBasicMaterial({ color: 0x5effec }),
      );
    controller.add(laser);
    rig.add(controller);
    controller.addEventListener("select", () => {
      let ray = new T.Raycaster();
      ray.ray.origin.setFromMatrixPosition(controller.matrixWorld);
      ray.ray.direction
        .set(0, 0, -1)
        .transformDirection(controller.matrixWorld);
      let h = ray.intersectObject(menu, false)[0];
      if (!h && !scenario() && step === 6 && !vrMap) {
        let hit = ray.intersectObject(target.front, false)[0];
        if (
          hit &&
          Math.abs(hit.uv.y - 0.505) < 0.07 &&
          hit.uv.x > 0.16 &&
          hit.uv.x < 0.82
        )
          answer(Math.min(3, Math.floor((hit.uv.x - 0.16) / 0.165)));
        return;
      }
      if (!h) return;
      let x = h.uv.x * 1200,
        y = (1 - h.uv.y) * 900;
      let item = clicks.find(
        (k) => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h,
      );
      if (item) {
        ping();
        msg = "";
        item.fn();
      }
    });
  }
}
function exitVR() {
  immersive = false;
  vrSession = null;
  vrMap = false;
  rig.position.set(0, 0, 0);
  rig.rotation.set(0, 0, 0);
  if (menu) menu.visible = false;
  camera.near = 0.04;
  camera.far = 45;
  requestAnimationFrame(() => {
    size();
    viewpoint();
    refresh();
    if (step === 11) results();
  });
}
$("vr").onclick = async () => {
  if (!renderer || !navigator.xr || !window.isSecureContext)
    return modal(
      "VR недоступен",
      "<p>Для погружения откройте HTTPS-ссылку в браузере шлема с WebXR и контроллерами. На этом устройстве можно пройти смену в обычном режиме.</p>",
    );
  try {
    vrSession = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
    });
    vrSession.addEventListener("end", exitVR, { once: true });
    renderer.xr.setReferenceSpaceType("local-floor");
    if (!menu) initMenu();
    menu.visible = true;
    immersive = true;
    go(current);
    paintMenu();
    await renderer.xr.setSession(vrSession);
  } catch (e) {
    if (vrSession) await vrSession.end().catch(exitVR);
    modal(
      "Не удалось запустить VR",
      "<p>Проверьте доступ к WebXR и поддержку local-floor. Код " +
        e.name +
        "</p>",
    );
  }
};
