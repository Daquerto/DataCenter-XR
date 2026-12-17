"use strict";
let seed = 7623;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function art(w, h, paint) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d");
  function rect(x, y, a, b, f) {
    c.fillStyle = f;
    c.fillRect(x, y, a, b);
  }
  function grad(x, y, a, b, colors, horiz = false) {
    let g = c.createLinearGradient(
      x,
      y,
      x + (horiz ? a : 0),
      y + (horiz ? 0 : b),
    );
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    rect(x, y, a, b, g);
  }
  function label(s, x, y, size, color = "#e7f6ff", align = "center") {
    c.fillStyle = color;
    c.font = "bold " + size + "px Arial";
    c.textAlign = align;
    c.fillText(s, x, y);
  }
  function lamp(x, y, a, b, col, blur = 14) {
    c.shadowBlur = blur;
    c.shadowColor = col;
    rect(x, y, a, b, col);
    c.shadowBlur = 0;
  }
  function line(points, w, col) {
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  paint(rect, grad, label, lamp, line, c);
  return el;
}
const metal = ["#0a1422", "#41596b", "#203446", "#0a151f"],
  led = ["#3ffdd1", "#44c4ff", "#92eaff", "#91ff93"];
function rackArt(name, alarm, empty = false) {
  return art(512, 1024, (r, g, l, b, line, c) => {
    r(0, 0, 512, 1024, "#050a11");
    g(3, 0, 506, 1024, ["#48657b", "#121f2b", "#07121c", "#1d3143"], true);
    for (let x of [6, 476]) {
      g(x, 0, 28, 1024, metal, true);
      for (let y = 16; y < 1020; y += 28) {
        r(x + 8, y, 10, 12, "#07101a");
        r(x + 8, y + 12, 10, 2, "#658099");
      }
    }
    g(37, 6, 436, 96, ["#304356", "#122030"]);
    r(54, 22, 140, 62, "#08101a");
    l(name, 124, 69, 44);
    l("NODE  /  " + name[0], 320, 57, 20, "#9bafc0");
    b(418, 35, 25, 24, alarm ? "#ff582c" : "#56f8d5", 32);
    r(38, 107, 435, 862, "#02060c");
    for (let i = 0; i < 14; i++) {
      let y = 112 + i * 61,
        err = alarm && i === 6;
      g(46, y, 420, 56, ["#394d61", "#1a2c3b", "#0b1621", "#253649"]);
      r(47, y, 418, 2, "#648094");
      r(53, y + 6, 403, 43, "#071019");
      for (let j = 0; j < 4; j++) {
        let x = 83 + j * 84,
          hot = err && j === 2;
        if (hot && empty) continue;
        g(x, y + 7, 80, 40, ["#35495a", "#192633", "#0e1e2d"]);
        for (let t = 0; t < 10; t++) r(x + 4 + t * 6, y + 12, 4, 27, "#040b12");
        r(x + 67, y + 11, 8, 31, "#587188");
        r(x + 68, y + 14, 6, 24, "#1b2c3b");
        if (hot || rand() > 0.42)
          b(
            x + 6,
            y + 10,
            9,
            5,
            hot ? "#ff4c1b" : led[Math.floor(rand() * 4)],
            hot ? 36 : 10,
          );
      }
      for (let x of [51, 430]) {
        r(x, y + 8, 26, 38, "#2d4559");
        r(x + 5, y + 12, 16, 30, "#06101c");
        r(x + 8, y + 13, 5, 29, "#536878");
      }
      b(58, y + 15, 9, 13, err ? "#ff592c" : i % 3 ? "#3ef6d4" : "#48baff");
      if (i === 2 || i === 10) {
        r(83, y + 6, 337, 47, "#101d29");
        for (let j = 0; j < 22; j++) {
          r(89 + j * 15, y + 15, 12, 17, "#020709");
          if (rand() > 0.26) b(90 + j * 15, y + 36, 7, 5, led[j % 4]);
        }
      }
      if (err) {
        b(43, y + 1, 426, 4, "#ff5426", 30);
        b(43, y + 52, 426, 4, "#ff5426", 30);
      }
    }
    g(38, 973, 437, 48, metal);
    for (let x = 58; x < 455; x += 10) r(x, 984, 6, 21, "#060c14");
    g(0, 0, 512, 1024, ["#a0d4ff14", "#00000000", "#000a1977"]);
    if (alarm) {
      let glow = c.createRadialGradient(256, 502, 3, 256, 502, 330);
      glow.addColorStop(0, "#ff3e1340");
      glow.addColorStop(1, "#ff300000");
      r(0, 0, 512, 1024, glow);
    }
  });
}
const floorTex = art(768, 512, (r, g, l, b, line, c) => {
  r(0, 0, 768, 512, "#14283b");
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      let x = i * 128,
        y = j * 128;
      g(x + 2, y + 2, 125, 125, ["#344e62", "#20374b", "#263e51"]);
      r(x + 2, y + 2, 125, 2, "#537084");
      for (let k = 0; k < 1100; k++)
        r(x + rand() * 127, y + rand() * 127, 1.3, 1.3, "#ecfbff12");
    }
  for (let x of [76, 640]) {
    r(x, 0, 52, 512, "#162736");
    for (let y = 0; y < 512; y += 7) r(x + 4, y, 44, 4, "#060f18");
  }
  for (let x of [144, 620]) {
    b(x, 0, 4, 512, "#67e2ff", 22);
    for (let y = 0; y < 512; y += 128) r(x - 6, y, 16, 8, "#0e2332");
  }
  g(
    0,
    0,
    768,
    512,
    ["#020913f5", "#2a85a522", "#b1e6ff24", "#09283a47", "#000814f5"],
    true,
  );
  for (let x of [246, 506])
    g(x - 50, 0, 100, 512, ["#86d2ff00", "#a1dbff23", "#86d2ff00"], true);
  for (let y of [216, 249])
    line(
      [
        [350, y + 24],
        [384, y],
        [418, y + 24],
      ],
      8,
      "#99c9dc88",
    );
});
const ceilingTex = art(768, 512, (r, g, l, b, line) => {
  r(0, 0, 768, 512, "#07111d");
  for (let x = 0; x < 768; x += 32) g(x, 0, 26, 512, metal, true);
  for (let x of [0, 525]) {
    for (let j = 0; j < 15; j++) {
      let a = x + 20 + j * 13;
      line(
        [
          [a, 0],
          [a, 86],
          [a + 22, 148],
          [a + 22, 329],
          [a, 411],
          [a, 512],
        ],
        10,
        ["#20364e", "#853c23", "#22618a", "#3d5c70", "#101b29"][j % 5],
      );
    }
    for (let y = 0; y < 512; y += 58) g(x, y, 248, 14, metal);
  }
  for (let x of [256, 450]) {
    r(x - 12, 0, 86, 512, "#152333");
    b(x, 24, 62, 464, "#88cfff", 44);
    b(x + 6, 26, 50, 460, "#f1ffff", 28);
  }
  for (let y = 0; y < 512; y += 256) {
    g(345, y, 78, 246, metal);
    for (let h = 12; h < 234; h += 10) r(352, h + y, 64, 7, "#06101b");
  }
});
function wallTex(end) {
  return art(900, 760, (r, g, l, b, line) => {
    g(0, 0, 900, 760, ["#59768a", "#1d3448", "#0a1422"]);
    for (let x = 0; x < 900; x += 90) {
      r(x, 0, 4, 760, "#0a1521");
      r(x + 4, 0, 2, 760, "#88a4b7");
    }
    r(183, 127, 534, 633, "#071320");
    g(205, 152, 490, 608, ["#324b61", "#5a7686", "#223a4f"], true);
    r(446, 152, 8, 608, "#101d28");
    for (let x of [206, 689]) b(x, 152, 5, 590, "#7ae8ff", 28);
    for (let x of [257, 512]) {
      r(x, 253, 130, 100, "#0c1826");
      r(x + 8, 261, 114, 84, "#14283a");
    }
    l(end ? "DC  01" : "EXIT", 450, 492, 94);
    l(end ? "SERVER HALL" : "ВЫХОД", 450, 538, 29, "#adccdd");
    b(259, 89, 382, 14, "#dcffff", 35);
    for (let x of [112, 747]) {
      r(x, 386, 45, 87, "#0b1722");
      b(x + 6, 396, 33, 12, "#6bfadc");
    }
  });
}
const rail = art(256, 64, (r, g) => g(0, 0, 256, 64, metal)),
  glow = art(128, 128, (r, g, l, b, line, c) => {
    let a = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    a.addColorStop(0, "#ff5b2399");
    a.addColorStop(1, "#ff330000");
    r(0, 0, 128, 128, a);
  });
