// stage.js: pure screen <-> world maths and layout for Candle Duel 3D (no three.js).
export const FOV = 56, CAM_Y = 2.2, D_BACK = 16, D_BOARD = 8;
const UP = 0.22; // travel over the row, short enough that no hood slips under the question panel
const T = Math.tan(FOV / 2 * Math.PI / 180);

export function createStage() {
  const stage = {
    w: 475, h: 638, top: 120,          // admin default until resize/setTop
    demH: 0, demY: 0,
    boards: [0, 1, 2, 3].map(() => ({ x: 0, y: 0, w: 0, h: 0, ax: 0 })),
    resize(w, h) { stage.w = w; stage.h = h; layout(); },
    setTop(px) { stage.top = px; layout(); },
    ppu(d) { return (stage.h / 2) / (d * T); },
    at(px, py, d, out = { x: 0, y: 0, z: 0 }) {
      const u = stage.ppu(d);
      out.x = (px - stage.w / 2) / u;
      out.y = CAM_Y - (py - stage.h / 2) / u;
      out.z = -d;
      return out;
    },
    toPx(x, y, z, out = { x: 0, y: 0 }) {
      const u = stage.ppu(-z);
      out.x = stage.w / 2 + x * u;
      out.y = stage.h / 2 - (y - CAM_Y) * u;
      return out;
    },
    demPx(u, v, out = { x: 0, y: 0 }) {
      out.x = stage.w / 2 + u * (stage.w / 2 - 0.42 * stage.demH);
      out.y = stage.demY + v * (v < 0 ? UP : 0.32) * stage.demH;
      return out;
    }
  };

  function layout() {
    const { w, h, top, boards } = stage;
    stage.demH = Math.min(0.30 * w, 0.19 * h, 150);
    stage.demY = top + (0.5 + UP + 0.04) * stage.demH + 8;
    // board tops never come closer than 70 px to the Dementor row (short screens push the boards down)
    const floor = stage.demY + 0.5 * stage.demH + 70;
    if (w >= 420) {
      const row = Math.min(w, 900), left = (w - row) / 2;
      const bw = Math.min(0.225 * w, 200), bh = Math.min(0.62 * bw, 74);
      const drop = (w > h && h < 620) ? 12 : 26;
      const y = Math.min(Math.max(0.625 * h, floor + bh / 2), h - 4 - bh / 2 - drop);
      for (let i = 0; i < 4; i++) {
        const b = boards[i];
        b.x = left + row * (0.125 + 0.25 * i);
        b.y = y + (i % 2 ? drop : 0);
        b.w = bw; b.h = bh; b.ax = b.x;
      }
    } else {
      // brick 2+2: boards 0,2 upper and 1,3 lower, so index still runs left to right (admin default)
      const bw = 0.40 * w, bh = 62, step = bh + 16;
      const up = Math.min(Math.max(0.53 * h, floor + bh / 2), h - 4 - bh / 2 - step);
      const X = [0.22, 0.34, 0.66, 0.78], AX = [0.22, 0.44, 0.66, 0.93];
      for (let i = 0; i < 4; i++) {
        const b = boards[i];
        b.x = X[i] * w;
        b.y = up + (i % 2 ? step : 0);
        b.w = bw; b.h = bh; b.ax = AX[i] * w;
      }
    }
  }

  layout();
  return stage;
}
