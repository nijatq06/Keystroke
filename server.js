const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs");
const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static("public"));

let users = {};
try {
  users = JSON.parse(fs.readFileSync("users.json", "utf8"));
} catch {
  users = {};
}

// --- Utility: Euclidean distance between two vectors ---
function euclideanDistance(a, b) {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += Math.pow(a[i] - b[i], 2);
  }
  return Math.sqrt(sum);
}

// --- Utility: Normalize length ---
function normalizeLength(arr, len) {
  const out = arr.slice(0, len);
  while (out.length < len) out.push(0);
  return out;
}

// --- Enroll Route ---
app.post("/enroll", (req, res) => {
  const { username, password, features } = req.body;

  if (!username || !password || !features) {
    return res.status(400).send("❌ Missing enrollment data.");
  }

  if (!users[username]) {
    users[username] = { password, samples: [features] };
  } else {
    users[username].samples.push(features);
  }

  fs.writeFileSync("users.json", JSON.stringify(users, null, 2));
  console.log(`[INFO] Enrolled new sample for user: ${username}`);
  res.send("✅ Enrollment successful!");
});

// --- KNN Authentication ---
app.post("/authenticate", (req, res) => {
  const { username, password, features } = req.body;
  const K = 3; // nearest neighbors to consider

  if (!users[username]) return res.send("❌ User not found.");
  if (users[username].password !== password)
    return res.send("❌ Invalid password.");

  const samples = users[username].samples || [];
  if (samples.length < K)
    return res.send(
      "❌ Not enough samples enrolled for reliable authentication."
    );

  const minLen = Math.min(...samples.map((s) => s.length), features.length);
  const current = normalizeLength(features, minLen);

  // Compute distances to each sample
  const distances = samples.map((s) =>
    euclideanDistance(normalizeLength(s, minLen), current)
  );

  // Sort by distance
  const sorted = [...distances].sort((a, b) => a - b);
  const kNearest = sorted.slice(0, K);

  console.log(
    `[DEBUG] Distances for ${username}:`,
    distances.map((d) => d.toFixed(2))
  );
  console.log(
    `[DEBUG] K nearest:`,
    kNearest.map((d) => d.toFixed(2))
  );

  // --- KNN decision ---
  const threshold = 700; // adjust sensitivity
  const matches = kNearest.filter((d) => d < threshold).length;

  if (matches >= Math.ceil(K / 2)) {
    res.send("✅ Authentication successful!");
  } else {
    res.send("❌ Typing mismatch.");
  }
});

app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
