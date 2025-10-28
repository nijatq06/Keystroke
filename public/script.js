const passwordField = document.getElementById("password");
const log = document.getElementById("log");

let keystrokes = [];
let lastTime = null;

passwordField.addEventListener("keydown", (e) => {
  const t = Date.now();
  keystrokes.push({ key: e.key, type: "down", time: t });
});

passwordField.addEventListener("keyup", (e) => {
  const t = Date.now();
  const downEvent = keystrokes.findLast(
    (k) => k.key === e.key && k.type === "down" && !k.matched
  );

  if (downEvent) {
    downEvent.matched = true;
    const duration = t - downEvent.time;
    const interval = lastTime ? t - lastTime : 0;
    lastTime = t;
    keystrokes.push({ key: e.key, type: "up", duration, interval });
  }
});

function extractFeatures() {
  const ups = keystrokes.filter((k) => k.type === "up");
  return ups.map((k) => k.duration + (k.interval || 0));
}

async function enroll() {
  const username = document.getElementById("username").value;
  const password = passwordField.value;
  const features = extractFeatures();

  if (features.length === 0) {
    log.textContent = "⚠️ Please type your password before enrolling.";
    return;
  }

  const res = await fetch("/enroll", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, features }),
  });

  log.textContent = await res.text();
  keystrokes = []; // reset
  passwordField.value = ""; // clear after enroll
  lastTime = null;
}

async function authenticate() {
  const username = document.getElementById("username").value;
  const password = passwordField.value;
  const features = extractFeatures();

  if (features.length === 0) {
    log.textContent = "⚠️ Please type your password before authentication.";
    return;
  }

  const res = await fetch("/authenticate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, features }),
  });

  log.textContent = await res.text();
  keystrokes = []; // reset
  passwordField.value = ""; // clear after auth
  lastTime = null;
}
