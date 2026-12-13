// Island: 3D comparison of horizontal grip vs vertical re-grip (Doosan M0609).
export default function grip(root) {
  const panels = [
    '수평 파지 유지',
    '내려놓고 수직 재파지',
  ].map((name) => {
    const el = document.createElement('article');
    el.className = 'grip-card';
    el.innerHTML =
      '<div class="grip-head"><strong>' + name + '</strong><output></output></div>' +
      '<canvas width="864" height="648" aria-label="' + name + ' 동작"></canvas>' +
      '<div class="grip-cap"></div>' +
      '<aside class="grip-scan"><strong>스캐너 시점</strong><canvas width="224" height="126" aria-label="스캐너 시점"></canvas></aside>';
    return el;
  });

  const gridEl = document.createElement('div');
  gridEl.className = 'grip-grid';
  panels.forEach((el) => gridEl.append(el));

  const bar = document.createElement('div');
  bar.className = 'grip-bar';
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'grip-play';
  playBtn.setAttribute('aria-label', '재생');
  playBtn.textContent = '▶';

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1000';
  slider.value = '0';
  slider.setAttribute('aria-label', '동작 진행률');

  const nav = document.createElement('div');
  nav.className = 'grip-stages';
  const times = [0, 2.2, 5.35, 8.75, 12.6, 14];
  const duration = 15;
  const stageButtons = ['접근', '파지', '이동', '재파지', '회전', '결과'].map((labelText, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = labelText;
    b.onclick = () => seek(times[idx]);
    nav.append(b);
    return b;
  });

  bar.append(playBtn, slider, nav);
  root.prepend(gridEl, bar);

  const pi = Math.PI;
  const { sin, cos } = Math;
  let c;

  function rect(x, y, w, h, color, r = 0, stroke = '') {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2;
      c.stroke();
    }
  }

  function line(x, y, X, Y, color, w = 1) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }

  function label(x, y, str, color = '#1e293b', size = 30) {
    c.fillStyle = color;
    c.font = '700 ' + size + 'px "Pretendard Variable", Pretendard, system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(str, x, y);
  }

  const X = [1, 0, 0];
  const Y = [0, 1, 0];
  const Z = [0, 0, 1];
  const O = [0, 0, 0];
  const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
  const sub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = ([x, y, z], [a, b, d]) => [y * d - z * b, z * a - x * d, x * b - y * a];
  const unit = (v) => add(O, v, 1 / Math.hypot(...v));

  const front = 1.16;
  const forward = [cos(front), sin(front), 0];
  const across = [-sin(front), cos(front), 0];
  let az = 0.68;
  let elev = 0.45;
  const W = 864;
  const H = 648;
  const pixels = new ImageData(W, H);
  const rgba = new Uint32Array(pixels.data.buffer);
  const depth = new Float32Array(W * H);

  const shell = 0xf1f5f9;
  const alloy = 0x94a3b8;
  const ink3d = 0x334155;
  const blue = 0x3b82f6;
  const mint = 0x10b981;
  const dark = 0x1e293b;
  const light = unit([0.25, -0.6, 1]);

  let right, up, eye, center, scale, half, gridAz, gridElev;
  const grid = new Uint32Array(W * H);

  function project(p) {
    const v = sub(p, center);
    return [W / 2 + scale * dot(v, right), H / 2 - scale * dot(v, up), dot(v, eye)];
  }

  function tri(a, b, d, color, l = 1, m = l, n = l) {
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0])));
    const x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], d[0])));
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1])));
    const y1 = Math.min(H - 1, Math.floor(Math.max(a[1], b[1], d[1])));
    const bx = b[0] - a[0];
    const by = b[1] - a[1];
    const dx = d[0] - a[0];
    const dy = d[1] - a[1];
    const det = bx * dy - by * dx;
    if (Math.abs(det) < 0.001) return;
    const r = color >> 16;
    const g = (color >> 8) & 255;
    const bl = color & 255;
    for (let y = y0; y <= y1; y++) {
      let u = ((x0 - a[0]) * dy - (y - a[1]) * dx) / det;
      let v = ((y - a[1]) * bx - (x0 - a[0]) * by) / det;
      for (let x = x0; x <= x1; x++, u += dy / det, v -= by / det) {
        if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
        const k = y * W + x;
        const z = a[2] + u * (b[2] - a[2]) + v * (d[2] - a[2]);
        if (z < depth[k]) continue;
        depth[k] = z;
        const f = l + u * (m - l) + v * (n - l);
        rgba[k] = 0xff000000 | Math.min(255, r * f) | (Math.min(255, g * f) << 8) | (Math.min(255, bl * f) << 16);
      }
    }
  }

  function shade(normal) {
    return 0.58 + 0.44 * Math.max(0, dot(normal, light)) + 0.18 * Math.pow(Math.max(0, dot(normal, half)), 24);
  }

  function box(p, w, h, d, color, A = X, B = Y, D = Z) {
    const basis = [A, B, D];
    const sizes = [w, h, d];
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      const l = (k + 2) % 3;
      const s = dot(basis[k], eye) > 0 ? 1 : -1;
      const mid = add(p, basis[k], (s * sizes[k]) / 2);
      const f = shade(add(O, basis[k], s));
      const point = (a, b) => project(add(add(mid, basis[j], (a * sizes[j]) / 2), basis[l], (b * sizes[l]) / 2));
      const a = point(-1, -1);
      const b = point(1, -1);
      const e = point(1, 1);
      const q = point(-1, 1);
      tri(a, b, e, color, f);
      tri(a, e, q, color, f);
    }
  }

  function lathe(p, axis, profile, color = shell) {
    const u = unit(cross(axis, Math.abs(axis[2]) < 0.9 ? Z : Y));
    const v = cross(axis, u);
    let prev;
    for (let i = 0; i <= 32; i++) {
      const a = (i * pi) / 16;
      const rad = add(add(O, u, cos(a)), v, sin(a));
      const pts = profile.map(([z, r]) => project(add(add(p, axis, z), rad, r)));
      if (i) {
        for (let j = 1; j < pts.length; j++) {
          const [z, r] = profile[j - 1];
          const dz = profile[j][0] - z;
          const dr = profile[j][1] - r;
          const normal = (q) => unit(add(add(O, q, dz), axis, -dr));
          const f = shade(normal(rad));
          const g = shade(normal(prev.rad));
          tri(prev.pts[j - 1], prev.pts[j], pts[j], color, g, g, f);
          tri(pts[j], pts[j - 1], prev.pts[j - 1], color, f, f, g);
        }
      }
      prev = { pts, rad };
    }
  }

  function cylinder(p, u, a, b, r, color) {
    lathe(p, u, [[a, 0], [a, r], [b, r], [b, 0]], color);
  }

  function knuckle(p, u, r) {
    lathe(p, u, [[-r, 0], [-0.94 * r, 0.58 * r], [-0.77 * r, 0.87 * r], [-0.48 * r, r], [0.58 * r, r], [0.85 * r, 0.9 * r], [r, 0.62 * r], [r, 0]]);
    cylinder(p, u, -0.84 * r, -0.8 * r, 0.85 * r, alloy);
    cylinder(p, u, -0.97 * r, -0.94 * r, 0.56 * r, shell);
  }

  function draw(el, i, t) {
    const step = (a, b) => {
      const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    const approach = step(0.25, 1.7);
    const pull = step(2.55, 4.2);
    const drop = i * step(4.25, 5.35);
    const lift = i * step(8.75, 9.65);
    const vertical = i * step(6.4, 7.75);
    const open = 1 - step(1.7, 2.2) + i * (step(5.35, 5.8) - step(8.25, 8.75));
    const move = i ? step(9.65, 11.6) : step(4.25, 6.8);
    const turn = i ? step(11.6, 13.6) : step(6.8, 8.8);
    const bearing = front * (1 - move);
    const radius = 860 - 270 * pull + 60 * move;
    const pos = [radius * cos(bearing), radius * sin(bearing), 155 + 18 * step(2.2, 2.55) - 78 * drop + 69 * lift - 9 * (1 - i) * move];
    const done = i ? t >= 13.6 : t >= 8.8;
    const scanStart = i ? 11.6 : 6.8;
    const scan = t >= scanStart;
    const accent = i ? '#059669' : '#e11d48';

    const reach = 411 + 368 - 1;
    const offsetToWrist = 151 + 121;
    const maxYaw = Math.acos((650 ** 2 + offsetToWrist ** 2 + (164 + 44 - 134.5) ** 2 - 6.2 ** 2 - reach ** 2) / (2 * 650 * offsetToWrist));
    const target = i ? pi : maxYaw;
    const a = front + 0.1 * i * (step(5.35, 5.8) - move) + (target - front) * turn;
    const swing = 0.5 * (step(6.05, 6.95) - step(6.95, 7.95));
    const yaw = i && t < 7.95 ? front + 0.1 * vertical + swing : a;
    const pitch = (vertical * pi) / 2;
    const tool = [cos(pitch) * cos(yaw), cos(pitch) * sin(yaw), -sin(pitch)];
    const jaw = [-sin(yaw), cos(yaw), 0];
    const normal = cross(tool, jaw);
    const clearance = 166 * (1 - approach) + 96 * i * (step(5.8, 6.4) - step(7.75, 8.25));
    const gripPos = add(pos, Z, 44);
    const flange = add(gripPos, tool, -151 - clearance);
    const wrist = add(flange, tool, -121);

    const baseAngle = Math.atan2(wrist[1], wrist[0]) - Math.asin(6.2 / Math.hypot(wrist[0], wrist[1]));
    const side = [-sin(baseAngle), cos(baseAngle), 0];
    const shoulder = add([0, 0, 134.5], side, 6.2);
    const delta = sub(wrist, shoulder);
    const distance = Math.hypot(...delta);
    const dir = unit(delta);
    const along = (411 ** 2 - 368 ** 2 + distance ** 2) / (2 * distance);
    const elbow = add(add(shoulder, dir, along), cross(dir, side), Math.sqrt(411 ** 2 - along ** 2));
    const arm = unit(sub(elbow, shoulder));
    const fore = unit(sub(wrist, elbow));
    const bend = unit(cross(fore, tool));

    right = [cos(az), sin(az), 0];
    eye = [sin(az) * cos(elev), -cos(az) * cos(elev), sin(elev)];
    up = cross(eye, right);
    half = unit(add(eye, light));
    center = [363, 370, 203];
    scale = 0.72;

    const shelf = (d, y, z) => add(add([0, 0, z], forward, d), across, y);
    for (const point of [
      [-110, -110, 0], [0, 0, 560], [985, -80, 0], [985, 80, 245],
      shelf(995, 278, 490), shelf(995, -278, 490), shelf(995, 278, 0), shelf(995, -278, 0), [655, -125, 0],
    ]) {
      const v = sub(point, center);
      scale = Math.min(scale, 402 / (Math.abs(dot(v, right)) + 12), 265 / (Math.abs(dot(v, up)) + 12));
    }

    if (gridAz !== az || gridElev !== elev) {
      depth.fill(-Infinity);
      rgba.fill(0);
      for (let j = -6; j <= 12; j++) {
        box([j * 100, 0, -4], 1.6, 1800, 1, 0xe2e8f0);
        box([400, j * 100, -4], 1800, 1.6, 1, 0xe2e8f0);
      }
      grid.set(rgba);
      gridAz = az;
      gridElev = elev;
    }

    depth.fill(-Infinity);
    rgba.set(grid);

    const cutaway = elev > 1.28 && pull < 1;
    for (const z of cutaway ? [49] : [49, 320]) {
      box(shelf(868, 0, z), 244, 554, 22, alloy, forward, across);
      box(shelf(743, 0, z), 7, 554, 21, 0x64748b, forward, across);
    }
    for (const y of [-266, 266]) {
      box(shelf(974, y, 193), 25, 22, 386, ink3d, forward, across);
      box(shelf(762, y, 165), 22, 22, 330, alloy, forward, across);
    }
    if (!cutaway) {
      for (const y of [-163, 0, 163]) {
        box(shelf(878, y, 396), 132, 119, 130, 0x93c5fd, forward, across);
        box(shelf(810, y, 401), 4, 78, 39, 0xffffff, forward, across);
      }
    }
    if (i) {
      box(shelf(590, 0, -1), 225, 230, 2, 0x14b8a6, forward, across);
      box(shelf(590, 0, 0), 215, 220, 1, 0xccfbf1, forward, across);
    }

    cylinder(O, Z, -2, 0, 124, 0xcbd5e1);
    if (pull > 0.55) cylinder([pos[0], pos[1], 1], Z, 0, 1, 92, 0xcbd5e1);
    cylinder(O, Z, 0, 14, 87, alloy);
    lathe(O, Z, [[14, 73], [22, 76], [91, 76], [121, 70], [151, 45], [155, 0]]);
    cylinder(O, Z, 31, 35, 77, ink3d);
    knuckle(shoulder, side, 73);

    const offset = add(shoulder, side, -65);
    lathe(offset, arm, [[0, 0], [0, 61], [64, 61], [83, 54], [307, 51], [332, 56], [411, 56], [411, 0]]);
    for (const h of [64, 329]) cylinder(offset, arm, h, h + 5, h === 64 ? 62 : 56, alloy);
    knuckle(add(shoulder, side, -66), side, 61);
    knuckle(add(elbow, side, -53), side, 60);
    knuckle(elbow, side, 63);
    lathe(elbow, fore, [[0, 0], [0, 60], [56, 59], [102, 48], [158, 41], [223, 43], [257, 50], [318, 50], [318, 0]]);
    cylinder(elbow, fore, 244, 250, 49, alloy);
    cylinder(wrist, fore, -89, -82, 52, ink3d);
    cylinder(wrist, fore, -82, -65, 52, shell);
    knuckle(wrist, bend, 55);
    lathe(wrist, tool, [[0, 0], [0, 51], [50, 51], [83, 44], [100, 44], [100, 0]]);
    cylinder(wrist, tool, 96, 103, 45, blue);
    cylinder(wrist, tool, 103, 118, 44, alloy);
    cylinder(wrist, tool, 118, 121, 41, ink3d);
    for (let k = 0; k < 8; k++) {
      const angle = (k * pi) / 4;
      cylinder(add(add(wrist, normal, 32 * cos(angle)), jaw, 32 * sin(angle)), tool, 120, 123, 3, alloy);
    }

    const toolBox = (d, j, n, w, h, l, col) => box(add(add(add(flange, tool, d), jaw, j), normal, n), w, h, l, col, tool, jaw, normal);
    toolBox(26, 0, 0, 52, 86, 66, ink3d);
    toolBox(47, 0, 0, 25, 168, 44, alloy);
    toolBox(26, -44, 0, 26, 4, 10, mint);
    for (const s of [-1, 1]) {
      const gap = s * (78 + 26 * open);
      toolBox(63, gap * 0.8, 0, 23, 49, 37, ink3d);
      toolBox(116, gap, 0, 102, 15, 32, alloy);
      toolBox(142, gap - s * 10, 0, 50, 6, 31, dark);
    }

    const A = [cos(a), sin(a), 0];
    const B = [-sin(a), cos(a), 0];
    box(pos, 136, 136, 190, 0xf59e0b, A, B, Z);
    box(add(pos, Z, 95), 136, 26, 2, 0xd97706, A, B, Z);

    const barcodeCenter = add(add(pos, A, -69), Z, -26);
    box(add(add(pos, A, -61), Z, 96), 13, 119, 2, 0x0ea5e9, A, B, Z);
    box(barcodeCenter, 2, 119, 78, 0xffffff, A, B, Z);
    const bars = '101100100111010100110100101110101001101';
    for (let j = 0; j < bars.length; j++) {
      if (bars[j] == 1) box(add(add(barcodeCenter, B, (j - 19) * 2.63), A, -1.6), 1, 2.7, 58, 0x111111, A, B, Z);
    }

    box([908, 0, 10], 146, 152, 20, alloy);
    box([908, 0, 78], 43, 56, 126, alloy);
    box([905, 0, 150], 86, 132, 152, ink3d);
    box([860, 0, 150], 12, 115, 129, alloy);
    box([851, 0, 150], 9, 98, 110, 0x0f172a);

    const limit = 64;
    const visibleWidth = Math.max(0, -A[0]);
    const aligned = visibleWidth > 0 && Math.abs(barcodeCenter[1]) + 59.5 * visibleWidth <= limit;
    const beam = done && aligned ? mint : 0xf43f5e;
    box([845, 0, 142], 4, 76, 10, beam);

    if (scan) {
      for (let y = -limit; y <= limit; y += 4) {
        const dy = y - pos[1];
        const faceX = Math.abs(cos(a)) > 1e-8 ? (68 - Math.sign(cos(a)) * dy * sin(a)) / Math.abs(cos(a)) : Infinity;
        const faceY = Math.abs(sin(a)) > 1e-8 ? (68 + Math.sign(a) * dy * cos(a)) / Math.abs(sin(a)) : Infinity;
        const hit = pos[0] + Math.min(faceX, faceY);
        const edge = Math.abs(dy) > 68 * (Math.abs(sin(a)) + Math.abs(cos(a))) ? pos[0] - 68 : hit;
        box([(845 + edge) / 2, y, 142], 845 - edge, 3, y === 0 ? 6 : 2, beam);
      }
    }

    const canvas = el.querySelector('canvas');
    c = canvas.getContext('2d');
    c.putImageData(pixels, 0, 0);
    c.setTransform(1, 0, 0, 1, 0, 0);

    const [sx, sy] = project([905, 0, 281]);
    const labelY = sy - 50 * sin(elev) ** 5;
    rect(sx - 64, labelY - 30, 128, 42, 'rgba(255,255,255,0.92)', 10, '#cbd5e1');
    label(sx, labelY + 1, '스캐너', '#0f172a', 30);

    if (i && t >= 5.8 && t < 8.25) {
      const [x, y] = project(pos);
      c.strokeStyle = '#0284c7';
      c.lineWidth = 4;
      c.setLineDash([10, 7]);
      c.strokeRect(x - 66, y - 71, 132, 142);
      c.setLineDash([]);
      line(x - 66, y - 70 + 140 * step(5.8, 8.25), x + 66, y - 70 + 140 * step(5.8, 8.25), '#0284c7', 4);
    }

    if (scan) {
      const point = (angle) => {
        const origin = add(pos, Z, -106);
        return project(add(add(origin, X, 113 * cos(angle)), Y, 113 * sin(angle)));
      };
      const end = target - pi;
      let lastPt = point(front - pi);
      for (let k = 1; k <= 36; k++) {
        const next = point(front - pi + ((target - front) * k) / 36);
        line(lastPt[0], lastPt[1], next[0], next[1], accent, 5);
        lastPt = next;
      }
      const before = point(end - 0.13);
      c.save();
      c.translate(lastPt[0], lastPt[1]);
      c.rotate(Math.atan2(lastPt[1] - before[1], lastPt[0] - before[0]));
      line(-14, -8, 1, 0, accent, 5);
      line(-14, 8, 1, 0, accent, 5);
      c.restore();
    }

    const capEl = el.querySelector('.grip-cap');
    const caption =
      t < 1.7 ? '아래칸으로 수평 접근'
      : t < 2.55 ? '수평 파지'
      : t < 4.25 ? '매대에서 꺼내기'
      : !i ? (done ? '바코드 일부만 범위에 들어옵니다' : scan ? '여러 관절로 상품 방향 조정' : '수평 파지로 스캐너에 접근')
      : t < 5.8 ? '매대 앞에 내려놓기'
      : t < 8.25 ? 'Depth 카메라로 위치·각도 확인'
      : t < 9.65 ? '위에서 다시 잡아 들어 올리기'
      : !scan ? '스캐너로 이동'
      : 'J6으로 바코드 정렬';
    capEl.textContent = caption;
    capEl.style.color = done ? accent : '';

    c = el.querySelector('aside canvas').getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 112, 63);
    const col = done ? accent : '#64748b';
    const left = 56 - limit / 2;
    const rightEdge = 56 + limit / 2;

    if (scan) {
      const midY = 56 + pos[1] / 2;
      const width = 68 * Math.abs(cos(a));
      rect(midY + 34 * Math.sign(cos(a)) * sin(a) - width / 2, 0, width, 63, '#f59e0b');
      rect(midY - 34 * (cos(a) + sin(a)), 0, 68 * sin(a), 63, '#b45309');
      if (visibleWidth > 0) {
        const mid = 56 + barcodeCenter[1] / 2;
        rect(mid - 29.75 * visibleWidth, 14, 59.5 * visibleWidth, 39, '#ffffff');
        for (let j = 0; j < bars.length; j++) {
          if (bars[j] == 1) rect(mid - ((j - 19) * 2.63 + 1.35) * visibleWidth / 2, 19, 1.35 * visibleWidth, 29, '#111111');
        }
      }
      rect(0, 0, left, 63, 'rgba(241,245,249,0.84)');
      rect(rightEdge, 0, left, 63, 'rgba(241,245,249,0.84)');
      line(left, 31.5, rightEdge, 31.5, done ? accent : '#f43f5e', 1.5);
    }

    c.strokeStyle = col;
    c.lineWidth = 1.5;
    c.strokeRect(left, 7, limit, 49);

    const outEl = el.querySelector('output');
    outEl.textContent =
      done ? (aligned ? '인식 성공' : '인식 실패')
      : t < 1.7 ? '접근 중'
      : t < 2.55 ? '파지 중'
      : scan ? '스캔 중'
      : i && t >= 4.25 && t < 8.75 ? '재파지 중'
      : '이동 중';
    outEl.style.color = done ? accent : '';
  }

  let time = 0;
  let playing = false;
  let last = 0;
  let frame;

  function render() {
    panels.forEach((el, i) => draw(el, i, time));
    slider.value = (time / duration) * 1000;
    const stage = time < 1.7 ? 0 : time < 2.55 ? 1 : time < 5.8 ? 2 : time < 11.6 ? 3 : time < 13.6 ? 4 : 5;
    stageButtons.forEach((b, idx) => b.setAttribute('aria-current', idx === stage));
  }

  function tick(now) {
    time = Math.min(duration, time + (now - last) / 1000);
    last = now;
    render();
    if (time === duration) pause();
    else frame = requestAnimationFrame(tick);
  }

  function pause() {
    cancelAnimationFrame(frame);
    playing = false;
    playBtn.textContent = '▶';
    playBtn.setAttribute('aria-label', '재생');
  }

  function seek(t) {
    pause();
    time = t;
    render();
  }

  function play() {
    if (time === duration) time = 0;
    playing = true;
    last = performance.now();
    playBtn.textContent = 'Ⅱ';
    playBtn.setAttribute('aria-label', '일시정지');
    frame = requestAnimationFrame(tick);
  }

  playBtn.onclick = () => (playing ? pause() : play());
  slider.oninput = (e) => seek((e.target.value / 1000) * duration);

  for (const canvas of root.querySelectorAll('.grip-card > canvas')) {
    let x, y;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      x = e.clientX;
      y = e.clientY;
    };
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      az -= (e.clientX - x) * 0.009;
      elev = Math.min(pi / 2, Math.max(0.06, elev + (e.clientY - y) * 0.009));
      x = e.clientX;
      y = e.clientY;
      render();
    };
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) seek(duration);
  else {
    render();
    play();
  }
}
