const express = require("express");
const fs = require("fs");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

const DATA_FILE = "./data.json";

function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Initialize data if missing
if (!fs.existsSync(DATA_FILE)) {
  writeData({
    candidates: [],
    votes: {},
    endTime: Date.now() + 1000 * 60 * 60 * 24 // 24h default
  });
}

// --- API routes ---

app.get("/api/data", (req, res) => {
  res.json(readData());
});

app.post("/api/addCandidate", (req, res) => {
  const { name } = req.body;
  const data = readData();
  if (data.candidates.length >= 4) return res.status(400).json({ error: "Max 4 candidates" });
  data.candidates.push({ name, votes: 0 });
  writeData(data);
  res.json({ success: true });
});

app.post("/api/vote", (req, res) => {
  const { voterID, choice } = req.body;
  const data = readData();
  if (Date.now() > data.endTime) return res.status(400).json({ error: "Voting ended" });
  if (data.votes[voterID]) return res.status(400).json({ error: "Already voted" });
  const candidate = data.candidates.find(c => c.name === choice);
  if (!candidate) return res.status(400).json({ error: "Candidate not found" });
  candidate.votes++;
  data.votes[voterID] = choice;
  writeData(data);
  res.json({ success: true });
});

app.post("/api/endNow", (req, res) => {
  const data = readData();
  data.endTime = Date.now();
  writeData(data);
  res.json({ success: true });
});

app.get("/api/results", (req, res) => {
  const data = readData();
  res.json(data);
});

app.post("/api/reset", (req, res) => {
  writeData({
    candidates: [],
    votes: {},
    endTime: Date.now() + 1000 * 60 * 60 * 24
  });
  res.json({ success: true });
});

// --- Start server ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
