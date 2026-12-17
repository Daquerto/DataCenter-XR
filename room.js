const T = THREE,
  $ = (s) => document.getElementById(s),
  pi = Math.PI,
  V = T.Vector3,
  world = $("world"),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(74, 1, 0.04, 45);
let gl =
    world.getContext("webgl2", { antialias: true, xrCompatible: true }) ||
    world.getContext("webgl", { antialias: true }),
  renderer = gl
    ? new T.WebGLRenderer({ canvas: world, context: gl, antialias: true })
    : null,
  ctx = gl ? null : world.getContext("2d");
const rig = new T.Group();
scene.add(rig);
rig.add(camera);
scene.background = new T.Color(0x0b1623);
if (renderer) renderer.xr.enabled = true;
let W,
  H,
  yaw = 0,
  pitch = 0,
  player = new V(0, 1.56, 1.75),
  immersive = false;
function size() {
  if (immersive) return;
  W = innerWidth;
  H = innerHeight;
  camera.aspect = W / H;
  camera.fov = W < H ? 90 : 72;
  camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    renderer.setSize(W, H, false);
  } else {
    world.width = W;
    world.height = H;
  }
}
size();
window.addEventListener("resize", size);
const surfaces = [],
  racks = [],
  textures = new Map();
function material(img) {
  if (!textures.has(img)) {
    let t = new T.CanvasTexture(img);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(
      img,
      new T.MeshBasicMaterial({
        map: t,
        transparent: img === glow,
        side: T.DoubleSide,
        depthWrite: img !== glow,
      }),
    );
  }
  return textures.get(img);
}
function face(img, w, h, x, y, z, ry = 0, rx = 0, layer = 1) {
  let o = new T.Mesh(new T.PlaneGeometry(w, h), material(img));
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, 0, "YXZ");
  scene.add(o);
  o.updateMatrixWorld();
  o.userData = { w, h, layer };
  surfaces.push(o);
  return o;
}
const D = 1.65,
  X = 1.82,
  L = -9.9,
  Y = 3.45;
face(wallTex(true), 4.15, Y, 0, Y / 2, L);
face(wallTex(false), 4.15, Y, 0, Y / 2, 3.3, pi);
for (let j = -2; j < 6; j++) {
  let z = -(j + 0.5) * D;
  face(floorTex, 4.2, D + 0.001, 0, 0, z, 0, -pi / 2, 0);
  face(ceilingTex, 4.2, D + 0.001, 0, Y, z, 0, pi / 2, 0);
  for (let s of [-1, 1]) {
    let a = (-s * pi) / 2,
      name = (s < 0 ? "A" : "B") + "-" + String(j + 3).padStart(2, "0"),
      normal = rackArt(name);
    let front = face(normal, D - 0.045, 2.95, s * X, 1.59, z, a, 0, 2);
    let item = {
      name,
      s,
      z,
      front,
      normal,
      point: new V(s * 1.72, 1.59, z),
      index: racks.length,
    };
    racks.push(item);
    face(rail, 0.065, 3.4, s * 1.81, 1.71, z + D / 2, a, 0, 3);
    face(rail, D, 0.16, s * X, 0.06, z, a);
    face(rail, D, 0.39, s * X, 3.26, z, a);
    face(rail, D, 0.19, s * 1.69, 3.12, z, a, 0, 3);
    face(rail, 0.28, D, s * 1.8, 3.03, z, 0, pi / 2, 3);
  }
}
let warningLight = face(glow, 2.3, 2.3, 0, 0.012, 0, 0, -pi / 2, 4);
function rackState(r, status) {
  let img =
    status === "ok"
      ? r.normal
      : (r[incident + status] ??= scenario()
          ? moduleArt(r.name, status === "empty")
          : rackArt(r.name, true, status === "empty"));
  r.front.material = material(img);
  warningLight.visible = status !== "ok";
  warningLight.position.set(r.s * 1.55, 0.012, r.z);
  warningLight.updateMatrixWorld();
  if (renderer) {
    driveDir = !scenario() && status === "empty" ? 1 : 0;
    driveAge = 0;
    driveModel.visible = false;
  }
}
function viewpoint() {
  if (immersive) return;
  camera.position.copy(player);
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  camera.updateMatrixWorld();
}
function go(r) {
  let q = r ? new V(r.s * 0.12, 1.56, r.z) : new V(0, 1.56, 1.75);
  pitch = 0;
  yaw = r ? (-r.s * pi) / 2 : 0;
  player.copy(q);
  if (immersive) {
    rig.position.set(q.x, 0, q.z);
    rig.rotation.y = yaw;
    placeMenu();
  }
  viewpoint();
}
// Software path projects the same textured surfaces when WebGL is disabled.
function raster() {
  const F = (H * 0.5) / Math.tan((camera.fov * pi) / 360),
    matrix = new T.Matrix4(),
    near = 0.045;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#06121d";
  ctx.fillRect(0, 0, W, H);
  const sorted = surfaces
    .filter((o) => o.visible)
    .sort(
      (a, b) =>
        a.userData.layer - b.userData.layer ||
        b.position.distanceToSquared(player) -
          a.position.distanceToSquared(player),
    );
  for (let o of sorted) {
    let { w, h } = o.userData,
      img = o.material.map.image;
    matrix.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld);
    const u = matrix.elements;
    function pt(x, y) {
      let a = (x - 0.5) * w,
        b = (0.5 - y) * h,
        d = -(u[2] * a + u[6] * b + u[14]);
      return [
        W / 2 + ((u[0] * a + u[4] * b + u[12]) * F) / d,
        H / 2 - ((u[1] * a + u[5] * b + u[13]) * F) / d,
        d,
      ];
    }
    let box = [pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)];
    if (
      box.every((v) => v[2] < near) ||
      (box.every((v) => v[2] > near) &&
        [
          (v) => v[0] < 0,
          (v) => v[0] > W,
          (v) => v[1] < 0,
          (v) => v[1] > H,
        ].some((f) => box.every(f)))
    )
      continue;
    let vertical = Math.abs(u[2] * w) > Math.abs(u[6] * h);
    let sub = (x, y, a, b, level) => {
      let p = pt(x, y),
        q = pt(x + a, y),
        r = pt(x, y + b),
        s = pt(x + a, y + b),
        arr = [p, q, r, s];
      if (arr.every((v) => v[2] < near)) return;
      let cut = arr.some((v) => v[2] < near);
      if (
        !cut &&
        (arr.every((v) => v[0] < -2) ||
          arr.every((v) => v[0] > W + 2) ||
          arr.every((v) => v[1] < -2) ||
          arr.every((v) => v[1] > H + 2))
      )
        return;
      let error =
        Math.abs(p[0] + s[0] - q[0] - r[0]) +
        Math.abs(p[1] + s[1] - q[1] - r[1]);
      if (level < 10 && (cut || error > 4)) {
        let along = Math.abs(u[2] * w * a) > Math.abs(u[6] * h * b);
        if (along) {
          sub(x, y, a / 2, b, level + 1);
          sub(x + a / 2, y, a / 2, b, level + 1);
        } else {
          sub(x, y, a, b / 2, level + 1);
          sub(x, y + b / 2, a, b / 2, level + 1);
        }
        return;
      }
      if (cut) return;
      let dx = q[0] - p[0],
        dy = q[1] - p[1],
        ex = r[0] - p[0],
        ey = r[1] - p[1];
      let k = 1 + 1.3 / Math.max(1, Math.hypot(dx, dy)),
        m = 1 + 1.3 / Math.max(1, Math.hypot(ex, ey));
      ctx.setTransform(dx * k, dy * k, ex * m, ey * m, p[0], p[1]);
      ctx.drawImage(
        img,
        x * img.width,
        y * img.height,
        a * img.width,
        b * img.height,
        0,
        0,
        1,
        1,
      );
    };
    sub(0, 0, 1, 1, 0);
  }
  ctx.resetTransform();
}
// Individually phased activity lights. One draw call for both rows.
let lights,
  lightColor = new T.Color(),
  driveModel,
  driveAge = 0,
  driveDir = 0;
if (renderer) {
  lights = new T.InstancedMesh(
    new T.BoxGeometry(0.012, 0.017, 0.041),
    new T.MeshBasicMaterial(),
    racks.length * 14,
  );
  racks.forEach((r, j) => {
    for (let k = 0; k < 14; k++) {
      let i = j * 14 + k;
      lights.setMatrixAt(
        i,
        new T.Matrix4().makeTranslation(
          r.s * (X - 0.012),
          1.59 + ((512 - 132 - 61 * k) * 2.95) / 1024,
          r.z + r.s * 0.61,
        ),
      );
      lights.setColorAt(i, lightColor.set(0x56eec6));
    }
  });
  scene.add(lights);
  driveModel = new T.Group();
  for (let [w, h, d, z, col] of [
    [0.244, 0.123, 0.35, -0.18, 0x35485c],
    [0.252, 0.132, 0.032, 0.008, 0x121c25],
    [0.18, 0.052, 0.022, 0.03, 0x5a6f83],
    [0.115, 0.028, 0.024, 0.037, 0x0b141f],
    [0.022, 0.013, 0.024, 0.041, 0xff7847],
  ]) {
    let m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color: col }),
    );
    m.position.z = z;
    driveModel.add(m);
  }
  scene.add(driveModel);
  driveModel.visible = false;
}
function animateRoom(t, dt, r, phase) {
  if (!renderer) return;
  for (let i = 0; i < lights.count; i++) {
    let fault = Math.floor(i / 14) === r.index && i % 14 === 6 && phase < 9;
    lights.setColorAt(
      i,
      lightColor.set(
        fault
          ? Math.sin(t * 0.008) > 0
            ? 0xff5322
            : 0xb62b10
          : Math.sin(i * 74.2 + Math.floor(t / 280) * 0.63) > 0.26
            ? 0x81ffda
            : 0x13485b,
      ),
    );
  }
  lights.instanceColor.needsUpdate = true;
  if (driveDir) {
    driveAge += dt;
    let f = Math.min(1, driveAge / 0.95),
      k = driveDir === 1 ? f : 1 - f;
    driveModel.position.copy(
      r.front.localToWorld(new V(0.132, 0.015, k * 0.47)),
    );
    driveModel.quaternion.copy(r.front.quaternion);
    driveModel.visible = f < 1;
    if (f >= 1) driveDir = 0;
  }
}
