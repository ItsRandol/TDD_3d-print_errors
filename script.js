const startBtn = document.getElementById("start-btn");
const btnText = startBtn.querySelector("span:first-child");
const camToggleBtn = document.getElementById("cam-toggle-btn");
const webcam = document.getElementById("webcam");
const cameraFrame = document.getElementById("camera-frame");
const imageUpload = document.getElementById("image-upload");
const uploadedImage = document.getElementById("uploaded-image");
const focusRing = document.getElementById("focus-ring");
const zoomControls = document.getElementById("zoom-controls");
const statusMessage = document.getElementById("status-message");
const cameraError = document.getElementById("camera-error");
const errorTitle = cameraError.querySelector("strong");
const errorText = cameraError.querySelector("p");
const resultSection = document.getElementById("result-section");
const resultBadge = document.getElementById("result-badge");
const resultTitle = document.getElementById("result-title");
const resultAdvice = document.getElementById("result-advice");

const tabDiagnose = document.getElementById("tab-diagnose");
const tabSlicer = document.getElementById("tab-slicer");
const panelDiagnose = document.getElementById("panel-diagnose");
const panelSlicer = document.getElementById("panel-slicer");
const slicerSelect = document.getElementById("slicer-select");
const slicerTips = document.getElementById("slicer-tips");

const MODEL_URL = "./model/";
const CONFIDENCE_THRESHOLD = 0.75;
const REQUIRED_FRAMES = 5;

const CLASS_INFO = {
  Background: { ignore: true },
  Good: {
    status: "ok",
    badge: "OK",
    title: "Goede print",
    advice: "Geen defect herkend. De print kan met de huidige instellingen doorlopen."
  },
  Stringing: {
    status: "defect",
    badge: "DEFECT",
    title: "Stringing",
    advice: "Draden tussen onderdelen. Pas retractie, temperatuur of travel-snelheid aan."
  },
  Warping: {
    status: "defect",
    badge: "DEFECT",
    title: "Warping",
    advice: "Hoeken trekken los van het glasbed. Verbeter hechting en verminder afkoeling."
  },
  LayerShift: {
    status: "defect",
    badge: "DEFECT",
    title: "Layer Shift",
    advice: "Lagen zijn verschoven. Controleer riemen/hardware en verlaag versnelling."
  },
  PoorTopLayer: {
    status: "defect",
    badge: "DEFECT",
    title: "Ruwe bovenkant",
    advice: "Bovenlaag niet vlak of vlekkerig. Voeg extra toplagen toe of stel flow/koeling bij."
  }
};

const SLICER_PATHS = {
  cura: {
    Stringing: [
      { action: "Retraction Distance: verhoog met 10–20%", path: "Print Settings → Travel → Retraction Distance" },
      { action: "Printing Temperature: verlaag met 3–5% (ca. 5–10 °C)", path: "Print Settings → Material → Printing Temperature" },
      { action: "Travel Speed: verhoog met 15–25%", path: "Print Settings → Speed → Travel Speed" }
    ],
    Warping: [
      { action: "Build Plate Temp: verhoog met 5–10% (ca. 5 °C)", path: "Print Settings → Material → Build Plate Temperature" },
      { action: "Brim Width: voeg toe of verhoog tot 5–8 mm", path: "Print Settings → Build Plate Adhesion → Brim Width" },
      { action: "Initial Fan Speed: zet op 0% (eerste 3–4 lagen)", path: "Print Settings → Cooling → Regular Fan Speed at Layer" }
    ],
    LayerShift: [
      { action: "Print Acceleration: verlaag met 20–30%", path: "Print Settings → Speed → Enable Acceleration Control" },
      { action: "Travel Speed: verlaag met 15–20%", path: "Print Settings → Speed → Travel Speed" },
      { action: "Z Hop When Retracted: schakel in", path: "Print Settings → Travel → Z Hop When Retracted" }
    ],
    PoorTopLayer: [
      { action: "Top Layers: verhoog met 20–40% (+1 of +2 lagen)", path: "Print Settings → Top/Bottom → Top Layers" },
      { action: "Top Surface Flow: verlaag/verhoog licht (±3–5%)", path: "Print Settings → Material → Top Surface Skin Flow" },
      { action: "Infill Density: verhoog met 5–10%", path: "Print Settings → Infill → Infill Density" }
    ]
  },
  prusa: {
    Stringing: [
      { action: "Retraction Length: verhoog met 10–20%", path: "Printers → Extruder 1 → Length" },
      { action: "Nozzle Temp: verlaag met 3–5% (ca. 5–10 °C)", path: "Filaments → Filament → Nozzle (Other layers)" },
      { action: "Travel Speed: verhoog met 15–25%", path: "Print Settings → Speed → Travel" }
    ],
    Warping: [
      { action: "Bed Temp: verhoog met 5–10% (ca. 5 °C)", path: "Filaments → Filament → Bed" },
      { action: "Brim Width: stel in op 5–8 mm", path: "Print Settings → Skirt and brim → Brim width" },
      { action: "Disable fan for first layers: zet op 3–4 lagen", path: "Filaments → Cooling → Disable fan for the first" }
    ],
    LayerShift: [
      { action: "Default Acceleration: verlaag met 20–30%", path: "Print Settings → Speed → Acceleration control" },
      { action: "Travel Speed: verlaag met 15–20%", path: "Print Settings → Speed → Travel" },
      { action: "Avoid crossing perimeters: schakel in", path: "Print Settings → Layers and perimeters" }
    ],
    PoorTopLayer: [
      { action: "Top solid layers: verhoog (+1 of +2 lagen)", path: "Print Settings → Layers and perimeters → Solid layers → Top" },
      { action: "Infill Density: verhoog met 5–10%", path: "Print Settings → Infill → Fill density" },
      { action: "Top solid infill speed: verlaag met 15–20%", path: "Print Settings → Speed → Top solid infill" }
    ]
  },
  bambu: {
    Stringing: [
      { action: "Retraction Length: verhoog met 10–20%", path: "Filament settings → Setting Overrides → Length" },
      { action: "Nozzle Temperature: verlaag met 3–5%", path: "Filament settings → Filament → Nozzle" },
      { action: "Travel Speed: verhoog met 15–20%", path: "Process → Speed → Travel" }
    ],
    Warping: [
      { action: "Bed Temperature: verhoog met 5–10%", path: "Filament settings → Filament → Bed" },
      { action: "Brim type: Outer brim only (5–8 mm)", path: "Process → Others → Bed adhesion → Brim type" },
      { action: "No cooling for first layers: zet op 3–4 lagen", path: "Filament settings → Cooling → No cooling for the first" }
    ],
    LayerShift: [
      { action: "Normal printing acceleration: verlaag met 20–30%", path: "Process → Speed → Acceleration" },
      { action: "Travel Speed: verhoog met 15–20%", path: "Process → Speed → Travel" },
      { action: "Reduce infill retraction: schakel uit", path: "Process → Others → G-code output" }
    ],
    PoorTopLayer: [
      { action: "Top shell layers: verhoog (+1 of +2 lagen)", path: "Process → Strength → Top shell layers" },
      { action: "Top surface speed: verlaag met 15–25%", path: "Process → Speed → Top surface" },
      { action: "Flow ratio: stem bij met ±3–5%", path: "Filament settings → Filament → Flow ratio" }
    ]
  },
  orca: {
    Stringing: [
      { action: "Retraction Length: verhoog met 10–20%", path: "Filament settings → Setting Overrides → Length" },
      { action: "Nozzle Temperature: verlaag met 3–5%", path: "Filament settings → Filament → Nozzle" },
      { action: "Travel Speed: verhoog met 15–20%", path: "Process → Speed → Travel" }
    ],
    Warping: [
      { action: "Bed Temperature: verhoog met 5–10%", path: "Filament settings → Filament → Bed" },
      { action: "Brim type: Outer brim only (5–8 mm)", path: "Process → Others → Bed adhesion → Brim type" },
      { action: "No cooling for first layers: zet op 3–4 lagen", path: "Filament settings → Cooling → No cooling for the first" }
    ],
    LayerShift: [
      { action: "Acceleration: verlaag met 20–30%", path: "Process → Speed → Acceleration" },
      { action: "Travel Speed: verlaag met 15–20%", path: "Process → Speed → Travel" },
      { action: "Z hop when retracting: schakel in", path: "Filament settings → Setting Overrides → Z hop" }
    ],
    PoorTopLayer: [
      { action: "Top shell layers: verhoog (+1 of +2 lagen)", path: "Process → Strength → Top shell layers" },
      { action: "Top surface speed: verlaag met 15–25%", path: "Process → Speed → Top surface" },
      { action: "Top surface flow ratio: stem bij met ±3–5%", path: "Process → Quality → Advanced → Top surface flow" }
    ]
  },
  creality: {
    Stringing: [
      { action: "Retraction Distance: verhoog met 10–20%", path: "Filament settings → Setting Overrides → Retraction" },
      { action: "Nozzle Temp: verlaag met 3–5%", path: "Filament settings → Filament → Nozzle" },
      { action: "Travel Speed: verhoog met 15–20%", path: "Process → Speed → Travel" }
    ],
    Warping: [
      { action: "Bed Temp: verhoog met 5–10%", path: "Filament settings → Filament → Hot bed" },
      { action: "Brim: Outer brim only (5–8 mm)", path: "Process → Others → Bed adhesion" },
      { action: "First layers cooling: zet fan op 0% (3–4 lagen)", path: "Filament settings → Cooling" }
    ],
    LayerShift: [
      { action: "Acceleration: verlaag met 20–30%", path: "Process → Speed → Acceleration" },
      { action: "Travel Speed: verlaag met 15–20%", path: "Process → Speed → Travel" },
      { action: "Z Hop: schakel in", path: "Filament settings → Setting Overrides → Z hop" }
    ],
    PoorTopLayer: [
      { action: "Top shell layers: verhoog (+1 of +2 lagen)", path: "Process → Strength → Top shell layers" },
      { action: "Top surface speed: verlaag met 15–25%", path: "Process → Speed → Top surface" },
      { action: "Flow ratio: stem bij met ±3–5%", path: "Filament settings → Filament → Flow ratio" }
    ]
  }
};

let model = null;
let isScanning = false;
let currentCandidate = "";
let consecutiveFrames = 0;
let lastDetectedLabel = null;
let facingMode = "environment";

let activeVideoTrack = null;
let supportsNativeZoom = false;
let currentZoom = 1;
let minZoom = 1;
let maxZoom = 3;
let pinchStartDist = null;
let pinchStartZoom = 1;

const cropCanvas = document.createElement("canvas");
cropCanvas.width = 224;
cropCanvas.height = 224;
const cropCtx = cropCanvas.getContext("2d");

function showOverlayError(tag, message, statusLabel) {
  if (errorTitle) errorTitle.textContent = tag;
  if (errorText) errorText.textContent = message;
  cameraError.classList.remove("hidden");
  statusMessage.textContent = statusLabel;
}

function describeCameraError(err) {
  const name = err && err.name ? err.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return {
      tag: "TOESTEMMING VEREIST",
      msg: "Geen cameratoestemming. Controleer de browserinstellingen voor deze site en probeer opnieuw.",
      status: "TOESTEMMING"
    };
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return {
      tag: "CAMERA IN GEBRUIK",
      msg: "Sluit andere apps of tabs die de camera gebruiken en probeer opnieuw.",
      status: "BEZET"
    };
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      tag: "GEEN CAMERA GEVONDEN",
      msg: "Geen actieve camera gedetecteerd op dit toestel.",
      status: "GEEN CAMERA"
    };
  }
  return {
    tag: "CAMERA FOUT",
    msg: "Kon de camera niet starten (" + (name || "onbekend") + "). Controleer browser- en systeeminstellingen.",
    status: "CAMERA FOUT"
  };
}

function stopCurrentStream() {
  const stream = webcam.srcObject;
  if (stream && typeof stream.getTracks === "function") {
    stream.getTracks().forEach((track) => track.stop());
  }
  webcam.srcObject = null;
  activeVideoTrack = null;
  zoomControls.classList.add("hidden");
}

function updateCamToggleLabel() {
  camToggleBtn.textContent = facingMode === "environment" ? "CAM: ACHTER" : "CAM: VOOR";
}

function setupCameraControls(stream) {
  activeVideoTrack = stream.getVideoTracks()[0] || null;
  supportsNativeZoom = false;
  currentZoom = 1;
  minZoom = 1;
  maxZoom = 3;
  webcam.style.transform = "scale(1)";

  if (activeVideoTrack && typeof activeVideoTrack.getCapabilities === "function") {
    const caps = activeVideoTrack.getCapabilities();
    if (caps.zoom) {
      supportsNativeZoom = true;
      minZoom = caps.zoom.min || 1;
      maxZoom = Math.min(caps.zoom.max || 4, 8);
      currentZoom = minZoom;
    }
  }

  const presets = [1, 2, 3].filter((z) => z >= minZoom && z <= maxZoom);
  if (presets.length === 0) presets.push(1);

  zoomControls.innerHTML = "";
  presets.forEach((z) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "zoom-btn" + (z === 1 ? " active" : "");
    btn.textContent = `${z}x`;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      applyZoom(z);
    });
    zoomControls.appendChild(btn);
  });

  zoomControls.classList.remove("hidden");
}

async function applyZoom(value) {
  const clamped = Math.max(minZoom, Math.min(maxZoom, value));
  currentZoom = clamped;

  if (supportsNativeZoom && activeVideoTrack) {
    try {
      await activeVideoTrack.applyConstraints({
        advanced: [{ zoom: clamped }]
      });
    } catch (_) {
      supportsNativeZoom = false;
      webcam.style.transform = `scale(${clamped})`;
    }
  } else {
    webcam.style.transform = `scale(${clamped})`;
  }

  zoomControls.querySelectorAll(".zoom-btn").forEach((btn) => {
    const btnVal = parseFloat(btn.textContent);
    btn.classList.toggle("active", Math.abs(btnVal - clamped) < 0.2);
  });
}

async function openCameraStream() {
  stopCurrentStream();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showOverlayError(
      "BROWSER NIET ONDERSTEUND",
      "Deze browser ondersteunt geen cameratoegang via getUserMedia.",
      "GEEN CAMERA"
    );
    return false;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facingMode } },
      audio: false
    });
    webcam.srcObject = stream;
    await webcam.play();
    cameraError.classList.add("hidden");
    setupCameraControls(stream);
    return true;
  } catch (preferredErr) {
    try {
      const fallbackStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
      webcam.srcObject = fallbackStream;
      await webcam.play();
      cameraError.classList.add("hidden");
      setupCameraControls(fallbackStream);
      return true;
    } catch (fallbackErr) {
      const info = describeCameraError(fallbackErr || preferredErr);
      showOverlayError(info.tag, info.msg, info.status);
      return false;
    }
  }
}

function getSquareFrameFromVideo() {
  const vw = webcam.videoWidth;
  const vh = webcam.videoHeight;
  if (!vw || !vh) return webcam;

  const side = Math.min(vw, vh);
  const effectiveZoom = supportsNativeZoom ? 1 : currentZoom;
  const zoomedSide = side / effectiveZoom;

  const sx = (vw - zoomedSide) / 2;
  const sy = (vh - zoomedSide) / 2;

  cropCtx.clearRect(0, 0, 224, 224);
  cropCtx.drawImage(webcam, sx, sy, zoomedSide, zoomedSide, 0, 0, 224, 224);
  return cropCanvas;
}

function getSquareFrameFromImage(img) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return img;

  const side = Math.min(iw, ih);
  const sx = (iw - side) / 2;
  const sy = (ih - side) / 2;

  cropCtx.clearRect(0, 0, 224, 224);
  cropCtx.drawImage(img, sx, sy, side, side, 0, 0, 224, 224);
  return cropCanvas;
}

function setBtn(label, disabled) {
  btnText.textContent = label;
  startBtn.disabled = disabled;
}

function switchTab(tab) {
  const showDiagnose = tab === "diagnose";
  tabDiagnose.classList.toggle("active", showDiagnose);
  tabDiagnose.setAttribute("aria-selected", String(showDiagnose));
  tabSlicer.classList.toggle("active", !showDiagnose);
  tabSlicer.setAttribute("aria-selected", String(!showDiagnose));

  panelDiagnose.classList.toggle("hidden", !showDiagnose);
  panelSlicer.classList.toggle("hidden", showDiagnose);
}

function renderSlicerTips() {
  const slicerKey = slicerSelect.value;

  if (!lastDetectedLabel) {
    slicerTips.innerHTML = `<p class="empty-tip">Scan eerst een printdefect om gerichte slicer-aanpassingen te zien.</p>`;
    return;
  }

  if (lastDetectedLabel === "Good") {
    slicerTips.innerHTML = `<p class="empty-tip">Geen aanpassingen nodig — je huidige slicer-instellingen werken goed.</p>`;
    return;
  }

  const list = SLICER_PATHS[slicerKey]?.[lastDetectedLabel];
  if (!list) {
    slicerTips.innerHTML = `<p class="empty-tip">Geen specifieke slicer-tips gevonden voor deze klasse.</p>`;
    return;
  }

  slicerTips.innerHTML = list
    .map(
      (item) => `
      <div class="tip-item">
        <span class="tip-action">${item.action}</span>
        <span class="tip-path">${item.path}</span>
      </div>`
    )
    .join("");
}

async function initTeachableMachine() {
  setBtn("Camera laden...", true);
  statusMessage.textContent = "LADEN";

  const camOk = await openCameraStream();
  if (!camOk) {
    setBtn("Opnieuw proberen", false);
    return;
  }

  try {
    if (!model) {
      model = await tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json");
    }
    startScanning();
  } catch (err) {
    stopCurrentStream();
    showOverlayError(
      "MODEL NIET GEVONDEN",
      "Camera werkt, maar ./model/model.json ontbreekt nog. Upload eerst je Teachable Machine-export naar de map model.",
      "MODEL MIST"
    );
    setBtn("Opnieuw proberen", false);
  }
}

function startScanning() {
  resultSection.classList.remove("is-ok", "is-defect");
  resultSection.classList.add("is-idle");
  resultBadge.textContent = "WACHTEND";
  resultTitle.textContent = "—";
  resultAdvice.textContent = "Houd het onderdeel stil voor de lens.";
  lastDetectedLabel = null;
  renderSlicerTips();
  switchTab("diagnose");

  currentCandidate = "";
  consecutiveFrames = 0;
  isScanning = true;

  setBtn("Bezig met scannen...", true);
  statusMessage.textContent = "ACTIEF";
  window.requestAnimationFrame(loop);
}

async function loop() {
  if (!isScanning) return;

  const inputFrame = getSquareFrameFromVideo();
  const predictions = await model.predict(inputFrame);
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
  lastDetectedLabel = label;

  const info = CLASS_INFO[label] || {
    status: "defect",
    badge: "DEFECT",
    title: label,
    advice: "Controleer de print en bekijk het tabblad Slicer settings."
  };

  resultSection.classList.remove("is-idle", "is-ok", "is-defect");
  resultSection.classList.add(info.status === "ok" ? "is-ok" : "is-defect");

  resultBadge.textContent = info.badge;
  resultTitle.textContent = info.title;
  resultAdvice.textContent = info.advice;

  renderSlicerTips();

  statusMessage.textContent = "VASTGEZET";
  setBtn("Nieuwe scan", false);
}

async function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  isScanning = false;
  stopCurrentStream();
  cameraError.classList.add("hidden");

  webcam.classList.add("hidden");
  uploadedImage.classList.remove("hidden");
  statusMessage.textContent = "LADEN";
  setBtn("Analyseren...", true);

  const objectUrl = URL.createObjectURL(file);
  uploadedImage.onload = async () => {
    try {
      if (!model) {
        model = await tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json");
      }

      const squareInput = getSquareFrameFromImage(uploadedImage);
      const predictions = await model.predict(squareInput);
      let top = predictions[0];
      for (let i = 1; i < predictions.length; i++) {
        if (predictions[i].probability > top.probability) {
          top = predictions[i];
        }
      }

      showResult(top.className);
      resultAdvice.textContent += ` (${(top.probability * 100).toFixed(1)}% zekerheid)`;
      switchTab("diagnose");
    } catch (err) {
      showOverlayError(
        "MODEL NIET GEVONDEN",
        "Kon ./model/model.json niet laden om de afbeelding te analyseren.",
        "MODEL MIST"
      );
      setBtn("Opnieuw proberen", false);
    } finally {
      URL.revokeObjectURL(objectUrl);
      imageUpload.value = "";
    }
  };

  uploadedImage.src = objectUrl;
}

cameraFrame.addEventListener("click", async (e) => {
  if (!webcam.srcObject || webcam.classList.contains("hidden")) return;

  const rect = cameraFrame.getBoundingClientRect();
  const xPx = e.clientX - rect.left;
  const yPx = e.clientY - rect.top;
  const xNorm = Math.max(0, Math.min(1, xPx / rect.width));
  const yNorm = Math.max(0, Math.min(1, yPx / rect.height));

  focusRing.style.left = `${xPx}px`;
  focusRing.style.top = `${yPx}px`;
  focusRing.classList.remove("hidden", "active");
  void focusRing.offsetWidth;
  focusRing.classList.add("active");
  setTimeout(() => focusRing.classList.remove("active"), 700);

  if (activeVideoTrack && typeof activeVideoTrack.getCapabilities === "function") {
    const caps = activeVideoTrack.getCapabilities();
    const advanced = {};
    if (caps.focusMode && caps.focusMode.includes("single-shot")) {
      advanced.focusMode = "single-shot";
    } else if (caps.focusMode && caps.focusMode.includes("continuous")) {
      advanced.focusMode = "continuous";
    }
    if (caps.pointsOfInterest) {
      advanced.pointsOfInterest = [{ x: xNorm, y: yNorm }];
    }
    if (Object.keys(advanced).length > 0) {
      try {
        await activeVideoTrack.applyConstraints({ advanced: [advanced] });
      } catch (_) {
        // Niet ondersteund door deze browser/lens
      }
    }
  }
});

cameraFrame.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist = Math.hypot(dx, dy);
      pinchStartZoom = currentZoom;
    }
  },
  { passive: true }
);

cameraFrame.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length === 2 && pinchStartDist) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      applyZoom(pinchStartZoom * (dist / pinchStartDist));
    }
  },
  { passive: true }
);

cameraFrame.addEventListener("touchend", () => {
  pinchStartDist = null;
});

imageUpload.addEventListener("change", handleImageUpload);

camToggleBtn.addEventListener("click", async () => {
  facingMode = facingMode === "environment" ? "user" : "environment";
  updateCamToggleLabel();

  if (webcam.srcObject || isScanning) {
    isScanning = false;
    setBtn("Camera laden...", true);
    statusMessage.textContent = "WISSELEN";
    const ok = await openCameraStream();
    if (!ok) {
      setBtn("Opnieuw proberen", false);
      return;
    }
    if (model) {
      startScanning();
    } else {
      setBtn("Start scan", false);
      statusMessage.textContent = "KLAAR";
    }
  }
});

tabDiagnose.addEventListener("click", () => switchTab("diagnose"));
tabSlicer.addEventListener("click", () => switchTab("slicer"));
slicerSelect.addEventListener("change", renderSlicerTips);

startBtn.addEventListener("click", () => {
  uploadedImage.classList.add("hidden");
  webcam.classList.remove("hidden");

  if (!model || !webcam.srcObject) {
    initTeachableMachine();
  } else {
    startScanning();
  }
});

updateCamToggleLabel();
