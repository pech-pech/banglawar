// stage.js: pure screen <-> world maths and layout for Candle Duel 3D (no three.js).
export const FOV = 56, CAM_Y = 2.2, D_BACK = 16, D_BOARD = 8;
const T = Math.tan(FOV / 2 * Math.PI / 180);

export function createStage() {
  const stage = {
    w: 475, h: 638, top: 120,          // admin default until resize/setTop
    demH: 0, demY: 0, vAmp: 0,         // Dementor height at scale 1, row centre, px travel for v = 1
    boardW: 0, boardH: 0,              // chest plaque, the same at every size ramp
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
      out.x = stage.w / 2 + u * 0.33 * stage.w;
      out.y = stage.demY + v * stage.vAmp;
      return out;
    }
  };

  function layout() {
    const { w, h, top } = stage;
    stage.demH = Math.min(0.47 * h, 0.62 * w, 460);
    stage.vAmp = Math.max(46, 0.16 * stage.demH);
    stage.demY = top + 0.5 * stage.demH + stage.vAmp + 4; // highest hood stays 4 px under the question panel
    stage.boardW = Math.min(150, 0.275 * w);
    stage.boardH = Math.round(stage.boardW * 0.52);
  }

  layout();
  return stage;
}
