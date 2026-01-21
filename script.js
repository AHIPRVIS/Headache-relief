const startBtn = document.getElementById("startBtn");
const bgSound = document.getElementById("bgSound");
const voiceGuide = document.getElementById("voiceGuide");
const stepText = document.getElementById("stepText");
const timerEl = document.getElementById("timer");
const neckOrbit = document.querySelector(".neck-orbit");

let timerInterval = null;
let phaseTimeout = null;
let neckInterval = null;
// STARFIELD + COMETS
const canvas = document.getElementById("starfield");
const ctx = canvas.getContext("2d");
let stars = [];
let comets = [];
let lastTime = 0;
let cometTimer = 0;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function createStars(count) {
  stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      alpha: Math.random() * 0.5 + 0.3
    });
  }
}

// slow comet object
function spawnComet() {
  const side = Math.random(); // 0–1
  let startX, startY, angle;

  if (side < 0.5) {
    // from top
    startX = Math.random() * canvas.width;
    startY = -20;
    angle = Math.PI / 2.8; // mostly downward
  } else {
    // from left
    startX = -20;
    startY = Math.random() * canvas.height;
    angle = Math.PI / 4;   // down-right
  }

  const speed = 120; // px per second – still not too fast

  comets.push({
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 2.0
  });
}


function updateStarfield(delta) {
  // gentle twinkle
  for (const s of stars) {
    s.alpha += (Math.random() - 0.5) * 0.02;
    if (s.alpha < 0.2) s.alpha = 0.2;
    if (s.alpha > 0.8) s.alpha = 0.8;
  }

  // update comets
  for (const c of comets) {
    c.x += c.vx * delta;
    c.y += c.vy * delta;
    c.life -= delta;
  }
  comets = comets.filter(c => c.life > 0);
}

function drawStarfield() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // background already dark from CSS, we just draw stars + comets
  for (const s of stars) {
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = "#e5f0ff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

    // draw comets
  for (const c of comets) {
    const tailLength = 160; // longer tail
    const tailX = c.x - (c.vx / 1000) * tailLength;
    const tailY = c.y - (c.vy / 1000) * tailLength;

    const grad = ctx.createLinearGradient(c.x, c.y, tailX, tailY);
    grad.addColorStop(0, "rgb(18, 110, 232)");   // bright head
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");     // fade tail

    ctx.globalAlpha = Math.max(c.life / 1.5, 0);     // more visible
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;                               // thicker line
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = (timestamp - lastTime) / 1000; // seconds
  lastTime = timestamp;

  cometTimer += delta;
  // spawn ~1 comet every 2 seconds
  if (cometTimer >= 2.0) {
    cometTimer = 0;
    spawnComet();
  }

  updateStarfield(delta);
  drawStarfield();
  requestAnimationFrame(loop);
}

createStars(120); // number of static stars
requestAnimationFrame(loop);


function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function startCountdown(durationSeconds) {
  let remaining = durationSeconds;
  timerEl.textContent = formatTime(remaining);

  timerInterval = setInterval(() => {
    remaining--;
    timerEl.textContent = formatTime(remaining);

    if (remaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      endSession();
    }
  }, 1000);
}

function startBreathingPhase() {
  stepText.textContent =
    "For 3 minutes: inhale through your nose for 4 seconds, exhale slowly for 4–6 seconds, following the space orb.";
  if (neckOrbit) {
    neckOrbit.classList.remove("neck-orbit-active");
  }
}

function startNeckPhase() {
  const messages = [
    "Sit tall. Slowly turn your head left–center–right. Keep shoulders relaxed.",
    "Now gently tilt ear toward shoulder on each side. Only move in a comfortable range.",
    "Relax your jaw and forehead. Keep breathing slowly and gently."
  ];

  let index = 0;
  stepText.textContent = messages[index];

  if (neckOrbit) {
    neckOrbit.classList.add("neck-orbit-active");
  }

  if (neckInterval) clearInterval(neckInterval);
  neckInterval = setInterval(() => {
    index = (index + 1) % messages.length;
    stepText.textContent = messages[index];
  }, 40_000); // change cue roughly every 40 seconds in the neck phase
}

function endSession() {
  stepText.textContent = "Session complete. Open your eyes slowly.";
  startBtn.disabled = false;
  startBtn.textContent = "Start Session";

  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  if (phaseTimeout) {
    clearTimeout(phaseTimeout);
    phaseTimeout = null;
  }
  if (neckInterval) {
    clearInterval(neckInterval);
    neckInterval = null;
  }

  if (neckOrbit) {
    neckOrbit.classList.remove("neck-orbit-active");
  }

  bgSound.pause();
  bgSound.currentTime = 0;
}

startBtn.addEventListener("click", () => {
  // reset any previous session
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  if (phaseTimeout) {
    clearTimeout(phaseTimeout);
    phaseTimeout = null;
  }
  if (neckInterval) {
    clearInterval(neckInterval);
    neckInterval = null;
  }

  if (neckOrbit) {
    neckOrbit.classList.remove("neck-orbit-active");
  }

  startBtn.disabled = true;
  startBtn.textContent = "Session running...";
  timerEl.textContent = "06:00";

  // audio: gentle pink noise + soft intro voice
  bgSound.volume = 0.2; // calm default level
  bgSound.play();
  voiceGuide.play();

  // 0–3 min: breathing, 3–6 min: neck movements
  startBreathingPhase();
  startCountdown(6 * 60);

  phaseTimeout = setTimeout(() => {
    startNeckPhase();
  }, 3 * 60 * 1000);
});
