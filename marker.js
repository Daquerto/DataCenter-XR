"use strict";
const markerID = 627;
function paintMarker(canvas) {
  const d = (canvas.width = canvas.height = 900),
    c = canvas.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, d, d);
  c.fillStyle = "black";
  c.fillRect(100, 100, 700, 700);
  c.fillStyle = "white";
  for (let i = 0; i < 5; i++) {
    let row = ["10000", "10111", "01001", "01110"][
      (markerID >> (8 - 2 * i)) & 3
    ];
    for (let j = 0; j < 5; j++)
      if (row[j] === "1") c.fillRect(200 + 100 * j, 200 + 100 * i, 100, 100);
  }
}
// Project a 600 px square onto the four detected marker corners.
function projection(points) {
  const [a, b, c, d] = points,
    dx = b.x - c.x,
    dy = b.y - c.y,
    ex = d.x - c.x,
    ey = d.y - c.y,
    sx = a.x - b.x + c.x - d.x,
    sy = a.y - b.y + c.y - d.y,
    det = dx * ey - dy * ex;
  if (Math.abs(det) < 1) return null;
  const g = (sx * ey - sy * ex) / det,
    h = (dx * sy - dy * sx) / det;
  return [
    (b.x - a.x + g * b.x) / 600,
    (b.y - a.y + g * b.y) / 600,
    0,
    g / 600,
    (d.x - a.x + h * d.x) / 600,
    (d.y - a.y + h * d.y) / 600,
    0,
    h / 600,
    0,
    0,
    1,
    0,
    a.x,
    a.y,
    0,
    1,
  ];
}
