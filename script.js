const startBtn = document.getElementById("start-btn");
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

// Pas de sleutels hieronder exact aan zodat ze overeenkomen met jouw class-namen in metadata.json.
// Klassen met ignore: true (zoals Background) worden nooit als resultaat getoond.
const CLASS_INFO = {
  Background: {
    ignore: true
  },
  Good: {
    status: "ok",
    badge: "Geen fout gevonden",
    title: "Goede print",
    advice: "Lagen en hechting ogen stabiel. Je kunt de print laten doorlopen."
  },
  Stringing: {
    status: "defect",
    badge: "Printdefect",
    title: "Stringing",
    advice: "Fijne draden tussen onderdelen. Verlaag de nozzle-temperatuur licht of verhoog retraction."
  },
  Warping: {
    status: "defect",
    badge: "Printdefect",
    title: "Warping",
    advice: "Hoeken trekken los van het bed. Reinig de bouwplaat en controleer bedtemperatuur of brim."
  },
  LayerShift: {
    status: "defect",
    badge: "Printdefect",
    title: "Layer Shift",
    advice: "Lagen zijn verschoven. Stop de print en controleer riemspanning en of de printkop nergens tegenaan loopt."
  },
  UnderExtrusion: {
    status: "defect",
    badge: "Printdefect",
    title: "Under-extrusion",
    advice: "Te weinig materiaal tussen de lijnen. Controleer op een verstopte nozzle of verhoog de flow licht."
  }
};

let model = null;
let isScanning = false;
let currentCandidate = "";
let consecutiveFrames = 0;

async function initTeachableMachine() {
  startBtn.disabled = true;
  startBtn.textContent = "Camera laden...";
  statusMessage.textContent = "Even geduld, model en camera starten...";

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
    startBtn.disabled = false;
    startBtn.textContent = "Opnieuw proberen";
  }
}

function startScanning() {
  resultSection.classList.add("hidden");
  resultSection.classList.remove("is-ok", "is-defect");
  currentCandidate = "";
  consecutiveFrames = 0;
  isScanning = true;

  startBtn.disabled = true;
  startBtn.textContent = "Bezig met scannen...";
  statusMessage.textContent = "Houd de 3D-print rustig voor de camera.";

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
    badge: "Gedetecteerd",
    title: label,
    advice: "Controleer de print en pas indien nodig je instellingen aan."
  };

  resultSection.classList.remove("hidden", "is-ok", "is-defect");
  resultSection.classList.add(info.status === "ok" ? "is-ok" : "is-defect");

  resultBadge.textContent = info.badge;
  resultTitle.textContent = info.title;
  resultAdvice.textContent = info.advice;

  statusMessage.textContent = "Resultaat vastgezet.";
  startBtn.disabled = false;
  startBtn.textContent = "Nieuwe scan";
}

startBtn.addEventListener("click", () => {
  if (!model || !webcam.srcObject) {
    initTeachableMachine();
  } else {
    startScanning();
  }
});
