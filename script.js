const startBtn = document.getElementById("start-btn");
const btnText = startBtn.querySelector("span:first-child");
const webcam = document.getElementById("webcam");
const statusMessage = document.getElementById("status-message");
const cameraError = document.getElementById("camera-error");
const resultSection = document.getElementById("result-section");
const resultBadge = document.getElementById("result-badge");
const resultTitle = document.getElementById("result-title");
const resultAdvice = document.getElementById("result-advice");

const MODEL_URL = "./model/";
const CONFIDENCE_THRESHOLD = 0.75;
const REQUIRED_FRAMES = 5;

const CLASS_INFO = {
  Background: { ignore: true },
  Good: {
    status: "ok",
    badge: "OK",
    title: "Goede print",
    advice: "Geen defect herkend. De print kan doorlopen."
  },
  Stringing: {
    status: "defect",
    badge: "DEFECT",
    title: "Stringing",
    advice: "Draden tussen delen. Controleer retractie en temperatuur."
  },
  Warping: {
    status: "defect",
    badge: "DEFECT",
    title: "Warping",
    advice: "Hoeken komen los. Controleer hechting en glasbed."
  },
  LayerShift: {
    status: "defect",
    badge: "DEFECT",
    title: "Layer Shift",
    advice: "Lagen verschoven. Stop de print en check riemen."
  },
  PoorTopLayer: {
    status: "defect",
    badge: "DEFECT",
    title: "Ruwe bovenkant",
    advice: "Bovenlaag niet vlak. Controleer extrusie en koeling."
  }
};

let model = null;
let isScanning = false;
let currentCandidate = "";
let consecutiveFrames = 0;

function setBtn(label, disabled) {
  btnText.textContent = label;
  startBtn.disabled = disabled;
}

async function initTeachableMachine() {
  setBtn("Camera laden...", true);
  statusMessage.textContent = "Laden";

  try {
    if (!model) {
      model = await tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json");
    }

    if (!webcam.srcObject) {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false
      });
      webcam.srcObject = stream;
      await webcam.play();
    }

    cameraError.classList.add("hidden");
    startScanning();
  } catch (err) {
    cameraError.classList.remove("hidden");
    statusMessage.textContent = "Geen camera";
    setBtn("Opnieuw proberen", false);
  }
}

function startScanning() {
  resultSection.classList.remove("is-ok", "is-defect");
  resultSection.classList.add("is-idle");
  resultBadge.textContent = "WACHTEND";
  resultTitle.textContent = "—";
  resultAdvice.textContent = "Houd het onderdeel stil voor de lens.";

  currentCandidate = "";
  consecutiveFrames = 0;
  isScanning = true;

  setBtn("Bezig met scannen...", true);
  statusMessage.textContent = "Actief";
  window.requestAnimationFrame(loop);
}

async function loop() {
  if (!isScanning) return;

  const predictions = await model.predict(webcam);
  let top = predictions[0];
  for (let i = 1; i < predictions.length; i++) {
    if (predictions[i].probability > top.probability) {
      top = predictions[i];
    }
  }

  const label = top.className;
  const info = CLASS_INFO[label];
  const ignored = info && info.ignore === true;

  if (!ignored && top.probability >= CONFIDENCE_THRESHOLD) {
    consecutiveFrames = label === currentCandidate ? consecutiveFrames + 1 : 1;
    currentCandidate = label;

    if (consecutiveFrames >= REQUIRED_FRAMES) {
      showResult(label);
      return;
    }
  } else {
    currentCandidate = "";
    consecutiveFrames = 0;
  }

  window.requestAnimationFrame(loop);
}

function showResult(label) {
  isScanning = false;

  const info = CLASS_INFO[label] || {
    status: "defect",
    badge: "DEFECT",
    title: label,
    advice: "Controleer de print en pas je instellingen aan."
  };

  resultSection.classList.remove("is-idle", "is-ok", "is-defect");
  resultSection.classList.add(info.status === "ok" ? "is-ok" : "is-defect");

  resultBadge.textContent = info.badge;
  resultTitle.textContent = info.title;
  resultAdvice.textContent = info.advice;

  statusMessage.textContent = "Vastgezet";
  setBtn("Nieuwe scan", false);
}

startBtn.addEventListener("click", () => {
  if (!model || !webcam.srcObject) {
    initTeachableMachine();
  } else {
    startScanning();
  }
});
