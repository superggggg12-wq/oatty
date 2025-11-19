import { MODEL_PATH } from './modelLoader.js';

let model = null;
let maxPredictions = 0;

const loadModelBtn = document.getElementById('loadModelBtn');
const modelStatus = document.getElementById('modelStatus');
const fileInput = document.getElementById('imageUpload');
const preview = document.getElementById('preview');
const labelsDiv = document.getElementById('labels');
const hiddenCanvas = document.getElementById('hiddenCanvas');
const ctx = hiddenCanvas.getContext('2d');

// Load the model (tmImage is added to window by the TM script included in index.html)
async function loadModel() {
  try {
    modelStatus.textContent = 'Loading model...';
    const modelURL = MODEL_PATH + 'model.json';
    const metadataURL = MODEL_PATH + 'metadata.json';
    model = await tmImage.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();
    modelStatus.textContent = 'Model loaded — ' + maxPredictions + ' classes';
    labelsDiv.innerHTML = '';
  } catch (err) {
    console.error(err);
    modelStatus.textContent = 'Model failed to load — check console and model path';
  }
}

// When user picks a file
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  preview.src = url;
  preview.onload = async () => {
    // (optional) draw a centered crop to the hidden canvas if you need consistent input sizes:
    const w = hiddenCanvas.width;
    const h = hiddenCanvas.height;
    ctx.clearRect(0, 0, w, h);
    const imgW = preview.naturalWidth;
    const imgH = preview.naturalHeight;
    const scale = Math.max(w / imgW, h / imgH);
    const sw = w / scale;
    const sh = h / scale;
    const sx = Math.max(0, (imgW - sw) / 2);
    const sy = Math.max(0, (imgH - sh) / 2);
    ctx.drawImage(preview, sx, sy, sw, sh, 0, 0, w, h);

    if (model) {
      await predictFromImage(preview);
    } else {
      modelStatus.textContent = 'Model not loaded — click Load Model';
    }
  };
});

async function predictFromImage(imageElement) {
  try {
    modelStatus.textContent = 'Predicting...';
    // tmImage.predict accepts img/video/canvas
    const prediction = await model.predict(imageElement, false);
    updateUIWithPrediction(prediction);
    modelStatus.textContent = 'Prediction done';
  } catch (err) {
    console.error(err);
    modelStatus.textContent = 'Prediction error — see console';
  }
}

function updateUIWithPrediction(prediction) {
  // Sort by probability descending
  const sorted = prediction.slice().sort((a, b) => b.probability - a.probability);

  // Clear existing labels
  labelsDiv.innerHTML = '';

  // Create rows
  sorted.forEach((p) => {
    const percent = Math.round(p.probability * 100);
    const row = document.createElement('div');
    row.className = 'label-row';
    row.innerHTML = `
      <div class="label-top">
        <div class="label-name">${escapeHtml(p.className)}</div>
        <div class="label-percent">${percent}%</div>
      </div>
      <div class="bar-outer">
        <div class="bar-inner" style="width:${percent}%;background:linear-gradient(90deg,var(--accent),#06b6d4)">${percent > 8 ? percent + '%' : ''}</div>
      </div>
    `;
    labelsDiv.appendChild(row);
  });
}

// small helper to avoid any accidental markup in class names
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

loadModelBtn.addEventListener('click', loadModel);

// Auto-load on page open (comment this line if you prefer manual load)
window.addEventListener('DOMContentLoaded', loadModel);
