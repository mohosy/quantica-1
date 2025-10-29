const gateSelect = document.getElementById("gateSelect");
const addGateBtn = document.getElementById("addGateBtn");
const runBtn = document.getElementById("runBtn");
const stepBtn = document.getElementById("stepBtn");
const randomBtn = document.getElementById("randomBtn");
const clearBtn = document.getElementById("clearBtn");
const gateTrack = document.getElementById("gateTrack");

const blochCanvas = document.getElementById("blochCanvas");
const bctx = blochCanvas.getContext("2d");
const probCanvas = document.getElementById("probCanvas");
const pctx = probCanvas.getContext("2d");

const statusStat = document.getElementById("statusStat");
const stepStat = document.getElementById("stepStat");
const p0Stat = document.getElementById("p0Stat");
const p1Stat = document.getElementById("p1Stat");
const ampView = document.getElementById("ampView");
const blochView = document.getElementById("blochView");

const GATES = {
  H: [[1 / Math.sqrt(2), 0, 1 / Math.sqrt(2), 0], [1 / Math.sqrt(2), 0, -1 / Math.sqrt(2), 0]],
  X: [[0, 0, 1, 0], [1, 0, 0, 0]],
  Y: [[0, 0, 0, -1], [0, 1, 0, 0]],
  Z: [[1, 0, 0, 0], [0, 0, -1, 0]],
  S: [[1, 0, 0, 0], [0, 0, 0, 1]],
  T: [[1, 0, 0, 0], [0, 0, Math.cos(Math.PI / 4), Math.sin(Math.PI / 4)]]
};

const state = {
  circuit: [],
  step: 0,
  timer: null,
  amps: [1, 0, 0, 0],
  trace: []
};

function cmul(ar, ai, br, bi) {
  return [ar * br - ai * bi, ar * bi + ai * br];
}

function mag2(r, i) {
  return r * r + i * i;
}

function conj(r, i) {
  return [r, -i];
}

function bloch(amps) {
  const [ar, ai, br, bi] = amps;
  const [acr, aci] = conj(ar, ai);
  const ab = cmul(acr, aci, br, bi);

  return {
    x: 2 * ab[0],
    y: 2 * ab[1],
    z: mag2(ar, ai) - mag2(br, bi)
  };
}

function resetQuantumState() {
  state.step = 0;
  state.amps = [1, 0, 0, 0];
  state.trace = [bloch(state.amps)];
}

function applyGate(name) {
  const m = GATES[name];
  if (!m) return;

  const [ar, ai, br, bi] = state.amps;
  const [m00r, m00i, m01r, m01i] = m[0];
  const [m10r, m10i, m11r, m11i] = m[1];

  const a0 = cmul(m00r, m00i, ar, ai);
  const a1 = cmul(m01r, m01i, br, bi);
  const b0 = cmul(m10r, m10i, ar, ai);
  const b1 = cmul(m11r, m11i, br, bi);

  state.amps = [a0[0] + a1[0], a0[1] + a1[1], b0[0] + b1[0], b0[1] + b1[1]];
  state.trace.push(bloch(state.amps));
}

function renderGateTrack() {
  gateTrack.innerHTML = "";

  if (!state.circuit.length) {
    const span = document.createElement("span");
    span.textContent = "Circuit empty.";
    span.style.color = "#b0c2ed";
    gateTrack.appendChild(span);
    return;
  }

  state.circuit.forEach((gate, i) => {
    const pill = document.createElement("span");
    pill.className = "gate-pill" + (i === state.step - 1 ? " active" : "");
    pill.textContent = `${i + 1}:${gate}`;
    gateTrack.appendChild(pill);
  });
}

function renderBloch() {
  const w = blochCanvas.width;
  const h = blochCanvas.height;

  bctx.clearRect(0, 0, w, h);
  bctx.fillStyle = "#0f1730";
  bctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.55;
  const r = Math.min(w, h) * 0.34;

  bctx.strokeStyle = "rgba(188,210,255,0.3)";
  bctx.lineWidth = 1.5;
  bctx.beginPath();
  bctx.arc(cx, cy, r, 0, Math.PI * 2);
  bctx.stroke();

  bctx.beginPath();
  bctx.moveTo(cx - r, cy);
  bctx.lineTo(cx + r, cy);
  bctx.stroke();

  bctx.beginPath();
  bctx.moveTo(cx, cy - r);
  bctx.lineTo(cx, cy + r);
  bctx.stroke();

  if (state.trace.length > 1) {
    bctx.strokeStyle = "rgba(121,232,208,0.9)";
    bctx.lineWidth = 2.1;
    bctx.beginPath();
    state.trace.forEach((v, i) => {
      const x = cx + v.x * r;
      const y = cy - v.z * r;
      if (i === 0) bctx.moveTo(x, y);
      else bctx.lineTo(x, y);
    });
    bctx.stroke();
  }

  const cur = state.trace[state.trace.length - 1];
  const px = cx + cur.x * r;
  const py = cy - cur.z * r;

  bctx.beginPath();
  bctx.arc(px, py, 8, 0, Math.PI * 2);
  bctx.fillStyle = "#7b9aec";
  bctx.fill();

  bctx.fillStyle = "#d8e6ff";
  bctx.font = "13px Consolas, Monaco, monospace";
  bctx.fillText("|0>", cx - 14, cy - r - 10);
  bctx.fillText("|1>", cx - 14, cy + r + 20);
}

function renderProb() {
  const w = probCanvas.width;
  const h = probCanvas.height;

  pctx.clearRect(0, 0, w, h);
  pctx.fillStyle = "#0f1730";
  pctx.fillRect(0, 0, w, h);

  const [ar, ai, br, bi] = state.amps;
  const p0 = mag2(ar, ai);
  const p1 = mag2(br, bi);

  const left = w * 0.18;
  const right = w * 0.58;
  const bw = w * 0.24;

  const h0 = p0 * (h - 50);
  const h1 = p1 * (h - 50);

  pctx.fillStyle = "rgba(123,154,236,0.9)";
  pctx.fillRect(left, h - 24 - h0, bw, h0);
  pctx.fillStyle = "rgba(121,232,208,0.9)";
  pctx.fillRect(right, h - 24 - h1, bw, h1);

  pctx.fillStyle = "#d8e8ff";
  pctx.font = "13px Consolas, Monaco, monospace";
  pctx.fillText(`|0> ${p0.toFixed(3)}`, left, h - 7);
  pctx.fillText(`|1> ${p1.toFixed(3)}`, right, h - 7);

  p0Stat.textContent = p0.toFixed(3);
  p1Stat.textContent = p1.toFixed(3);
}

function renderText() {
  const [ar, ai, br, bi] = state.amps;
  ampView.textContent = [
    `a = ${ar.toFixed(4)} ${ai >= 0 ? "+" : "-"} ${Math.abs(ai).toFixed(4)}i`,
    `b = ${br.toFixed(4)} ${bi >= 0 ? "+" : "-"} ${Math.abs(bi).toFixed(4)}i`
  ].join("\n");

  const c = state.trace[state.trace.length - 1];
  blochView.textContent = [
    `x = ${c.x.toFixed(4)}`,
    `y = ${c.y.toFixed(4)}`,
    `z = ${c.z.toFixed(4)}`
  ].join("\n");
}

function renderAll() {
  stepStat.textContent = String(state.step);
  renderGateTrack();
  renderBloch();
  renderProb();
  renderText();
}

function stepOnce() {
  if (state.step >= state.circuit.length) {
    statusStat.textContent = "done";
    return false;
  }

  applyGate(state.circuit[state.step]);
  state.step += 1;
  statusStat.textContent = state.step >= state.circuit.length ? "done" : "stepping";
  return true;
}

function runCircuit() {
  if (!state.circuit.length) return;

  resetQuantumState();
  statusStat.textContent = "running";

  if (state.timer) clearInterval(state.timer);
  state.timer = setInterval(() => {
    const progressed = stepOnce();
    renderAll();
    if (!progressed) {
      clearInterval(state.timer);
      state.timer = null;
    }
  }, 340);
}

function randomCircuit() {
  const names = Object.keys(GATES);
  const len = 6 + Math.floor(Math.random() * 6);

  state.circuit = [];
  for (let i = 0; i < len; i += 1) {
    state.circuit.push(names[Math.floor(Math.random() * names.length)]);
  }

  resetQuantumState();
  statusStat.textContent = "idle";
  renderAll();
}

addGateBtn.addEventListener("click", () => {
  state.circuit.push(gateSelect.value);
  statusStat.textContent = "idle";
  renderGateTrack();
});

runBtn.addEventListener("click", runCircuit);

stepBtn.addEventListener("click", () => {
  if (!state.circuit.length) return;
  if (state.step === 0) resetQuantumState();
  stepOnce();
  renderAll();
});

randomBtn.addEventListener("click", randomCircuit);

clearBtn.addEventListener("click", () => {
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }
  state.circuit = [];
  resetQuantumState();
  statusStat.textContent = "idle";
  renderAll();
});

resetQuantumState();
renderAll();
