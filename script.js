const startBtn = document.getElementById("start-btn");
const btnLabel = startBtn.querySelector("span:first-child");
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
  Background: {
    ignore: true
  },
  Good: {
    status: "ok",
    badge: "GEEN FOUT",
    title: "Goede print",
    advice: "Randen, lagen en bovenkant ogen netjes. Je kunt de print laten doorlopen."
  },
  Stringing: {
    status: "defect",
    badge: "DEFECT 01",
    title: "Stringing",
    advice: "Draden tussen onderdelen zichtbaar. Controleer retractie en temperatuur zodra je pauzeert."
  },
  Warping: {
    status: "defect",
    badge: "DEFECT 02",
    title: "Warping",
    advice: "Hoeken of randen trekken los van het glasbed. Controleer hechting, tocht en bedcondities."
  },
  LayerShift: {
    status: "defect",
    badge: "DEFECT 03",
    title: "Layer Shift",
    advice: "Zichtbare verschuiving tussen lagen. Pauzeer of stop de print en controleer riemen en obstakels."
  },
  PoorTopLayer: {
    status: "defect",
    badge: "DEFECT 04",
    title: "Ruwe bovenkant",
    advice: "Bovenlaag is niet vlak of vertoont vlekken. Controleer extrusie, koeling en lichtinval bij inspectie."
  }
};

let model = null;
let isScanning = false;
let currentCandidate = "";
let consecutiveFrames = 0;

function setButtonState(text, disabled) {
  btnLabel.textContent = text;
  startBtn.disabled = disabled;
}

async function initTeachableMachine() {
  setButtonState("Camera laden...", true);
  statusMessage.textContent = "Model en camera worden voorbereid.";

  try {
    if (!model) {
      const modelURL = MODEL_URL + "model.json";
      const metadataURL = MODEL_URL + "metadata.json";
      model = await tmImage.load(modelURL, metadataURL);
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
  } catch (error) {
    cameraError.classList.remove("hidden");
    statusMessage.textContent = "Geen cameratoegang beschikbaar.";
    setButtonState("Opnieuw proberen", false);
  }
}

function startScanning() {
  resultSection.classList.remove("is-ok", "is-defect");
  resultSection.classList.add("is-idle");
  resultBadge.textContent = "WACHTEND";
  resultTitle.textContent = "—";
  resultAdvice.textContent = "Houd het onderdeel rustig in het kader.";

  currentCandidate = "";
  consecutiveFrames = 0;
  isScanning = true;

  setButtonState("Bezig met scannen...", true);
  statusMessage.textContent = "Actieve inspectie loopt.";

  window.requestAnimationFrame(loop);
}

async function loop() {
  if (!isScanning) return;

  const predictions = await model.predict(webcam);

  let topPrediction = predictions[0];
  for (let i = 1; i < predictions.length; i++) {
    if (predictions[i].probability > topPrediction.probability) {
      topPrediction = predictions[i];
    }
  }

  const label = topPrediction.className;
  const info = CLASS_INFO[label];
  const isIgnored = info && info.ignore === true;

  if (!isIgnored && topPrediction.probability >= CONFIDENCE_THRESHOLD) {
    if (label === currentCandidate) {
      consecutiveFrames += 1;
    } else {
      currentCandidate = label;
      consecutiveFrames = 1;
    }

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
    badge: "GEDETECTEERD",
    title: label,
    advice: "Controleer de print en pas indien nodig je aanpak aan."
  };

  resultSection.classList.remove("is-idle", "is-ok", "is-defect");
  resultSection.classList.add(info.status === "ok" ? "is-ok" : "is-defect");

  resultBadge.textContent = info.badge;
  resultTitle.textContent = info.title;
  resultAdvice.textContent = info.advice;

  statusMessage.textContent = "Diagnose vastgezet.";
  setButtonState("Nieuwe scan", false);
}

startBtn.addEventListener("click", () => {
  if (!model || !webcam.srcObject) {
    initTeachableMachine();
  } else {
    startScanning();
  }
});
