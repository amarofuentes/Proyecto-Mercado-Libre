const ids = ["ctBase", "ctSlope", "ccBase", "ccCurve", "integration"];
const defaults = {
  ctBase: 100,
  ctSlope: 1.2,
  ccBase: 10,
  ccCurve: 0.9,
  integration: 50,
};

const canvas = document.getElementById("costCanvas");
const ctx = canvas.getContext("2d");

function getValues() {
  return {
    ctBase: parseFloat(document.getElementById("ctBase").value),
    ctSlope: parseFloat(document.getElementById("ctSlope").value),
    ccBase: parseFloat(document.getElementById("ccBase").value),
    ccCurve: parseFloat(document.getElementById("ccCurve").value),
    integration: parseFloat(document.getElementById("integration").value),
  };
}

function transactionCost(x, values) {
  return values.ctBase * Math.exp(-values.ctSlope * (x / 100)) + 6;
}

function coordinationCost(x, values) {
  return values.ccBase + values.ccCurve * Math.pow(x / 10, 2);
}

function totalCost(x, values) {
  return transactionCost(x, values) + coordinationCost(x, values);
}

function format(n) {
  return Number(n).toFixed(1);
}

function updateLabels(values) {
  document.getElementById("ctBaseValue").textContent = values.ctBase;
  document.getElementById("ctSlopeValue").textContent = values.ctSlope.toFixed(1);
  document.getElementById("ccBaseValue").textContent = values.ccBase;
  document.getElementById("ccCurveValue").textContent = values.ccCurve.toFixed(1);
  document.getElementById("integrationValue").textContent = `${values.integration}%`;
}

function drawAxes(maxY) {
  const padding = { left: 56, right: 24, top: 24, bottom: 44 };
  const w = canvas.width;
  const h = canvas.height;
  const innerW = w - padding.left - padding.right;
  const innerH = h - padding.top - padding.bottom;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#dbe3f2";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = padding.top + (innerH / 5) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#6d7890";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, h - padding.bottom);
  ctx.lineTo(w - padding.right, h - padding.bottom);
  ctx.stroke();

  ctx.fillStyle = "#52607a";
  ctx.font = "12px Arial";
  for (let i = 0; i <= 5; i++) {
    const value = maxY - (maxY / 5) * i;
    const y = padding.top + (innerH / 5) * i;
    ctx.fillText(format(value), 8, y + 4);
  }

  for (let i = 0; i <= 5; i++) {
    const xVal = i * 20;
    const x = padding.left + (innerW / 5) * i;
    ctx.fillText(`${xVal}%`, x - 8, h - 18);
  }

  ctx.save();
  ctx.fillStyle = "#33425f";
  ctx.font = "13px Arial";
  ctx.fillText("Grado de integración", w / 2 - 58, h - 4);
  ctx.translate(14, h / 2 + 40);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Nivel de costo", 0, 0);
  ctx.restore();

  return { padding, innerW, innerH };
}

function plotCurve(data, maxY, color, chartBox) {
  const { padding, innerW, innerH } = chartBox;
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  data.forEach((point, index) => {
    const x = padding.left + (point.x / 100) * innerW;
    const y = padding.top + innerH - (point.y / maxY) * innerH;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawMarker(xValue, yValue, maxY, chartBox, color) {
  const { padding, innerW, innerH } = chartBox;
  const x = padding.left + (xValue / 100) * innerW;
  const y = padding.top + innerH - (yValue / maxY) * innerH;
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  return { x, y };
}

function drawVerticalLine(xValue, chartBox) {
  const { padding, innerW, innerH } = chartBox;
  const x = padding.left + (xValue / 100) * innerW;
  ctx.beginPath();
  ctx.strokeStyle = "#dca928";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.moveTo(x, padding.top);
  ctx.lineTo(x, padding.top + innerH);
  ctx.stroke();
  ctx.setLineDash([]);
}

function render() {
  const values = getValues();
  updateLabels(values);

  const points = [];
  let optimalX = 0;
  let minTotal = Infinity;

  for (let x = 0; x <= 100; x += 1) {
    const ct = transactionCost(x, values);
    const cc = coordinationCost(x, values);
    const total = ct + cc;
    points.push({ x, ct, cc, total });
    if (total < minTotal) {
      minTotal = total;
      optimalX = x;
    }
  }

  const maxY = Math.max(...points.map(p => Math.max(p.ct, p.cc, p.total))) * 1.15;
  const chartBox = drawAxes(maxY);

  plotCurve(points.map(p => ({ x: p.x, y: p.ct })), maxY, "#1f5fbf", chartBox);
  plotCurve(points.map(p => ({ x: p.x, y: p.cc })), maxY, "#d84a4a", chartBox);
  plotCurve(points.map(p => ({ x: p.x, y: p.total })), maxY, "#0f9d7a", chartBox);

  drawVerticalLine(values.integration, chartBox);

  const selectedCT = transactionCost(values.integration, values);
  const selectedCC = coordinationCost(values.integration, values);
  const selectedTotal = selectedCT + selectedCC;

  drawMarker(values.integration, selectedCT, maxY, chartBox, "#1f5fbf");
  drawMarker(values.integration, selectedCC, maxY, chartBox, "#d84a4a");
  drawMarker(values.integration, selectedTotal, maxY, chartBox, "#0f9d7a");
  drawMarker(optimalX, minTotal, maxY, chartBox, "#dca928");

  document.getElementById("ctSelected").textContent = format(selectedCT);
  document.getElementById("ccSelected").textContent = format(selectedCC);
  document.getElementById("totalSelected").textContent = format(selectedTotal);
  document.getElementById("optimalPoint").textContent = `${optimalX}%`;

  let text = "";
  if (values.integration < optimalX - 3) {
    text = `Con los parámetros actuales, la empresa está por debajo del punto óptimo. Todavía conviene integrar más actividades, porque la reducción en costos de transacción supera el aumento en costos de coordinación.`;
  } else if (values.integration > optimalX + 3) {
    text = `Con los parámetros actuales, la empresa está sobreintegrada. Ya está coordinando más actividades de las convenientes, por lo que los costos internos aumentan más rápido que el ahorro por dejar de usar el mercado.`;
  } else {
    text = `Con los parámetros actuales, la empresa está cerca del punto óptimo de integración. En esta zona, la suma de costos de transacción y coordinación es mínima.`;
  }

  document.getElementById("interpretation").textContent = text;
}

ids.forEach(id => {
  document.getElementById(id).addEventListener("input", render);
});

document.getElementById("resetBtn").addEventListener("click", () => {
  ids.forEach(id => {
    document.getElementById(id).value = defaults[id];
  });
  render();
});

render();
