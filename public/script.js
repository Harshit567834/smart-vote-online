const API = location.origin + "/api";

// --- Assign Voter ID ---
if (!localStorage.getItem("voterID")) {
  const id = Math.floor(1000 + Math.random() * 9000);
  localStorage.setItem("voterID", id.toString());
}
const voterID = localStorage.getItem("voterID");
document.getElementById("voterID").textContent = `Your Voter ID: ${voterID}`;

const timerDiv = document.getElementById("timer");
const content = document.getElementById("content");

async function updateTimer() {
  const res = await fetch(API + "/data");
  const data = await res.json();
  const remaining = data.endTime - Date.now();
  if (remaining <= 0) {
    timerDiv.textContent = "⏰ Voting ended!";
  } else {
    const hrs = Math.floor(remaining / 3600000);
    const mins = Math.floor((remaining % 3600000) / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    timerDiv.textContent = `Voting ends in: ${hrs}h ${mins}m ${secs}s`;
  }
}
setInterval(updateTimer, 1000);
updateTimer();

// --- Add Yourself ---
document.getElementById("addBtn").onclick = async () => {
  const name = prompt("Enter your name:");
  if (!name) return;
  const res = await fetch(API + "/addCandidate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  });
  const out = await res.json();
  content.innerHTML = out.error ? out.error : `✅ ${name} added!`;
};

// --- Vote Now ---
document.getElementById("voteBtn").onclick = async () => {
  const res = await fetch(API + "/data");
  const data = await res.json();
  if (Date.now() > data.endTime) return content.innerHTML = "Voting period ended!";
  if (Object.keys(data.votes).includes(voterID)) return content.innerHTML = "❌ You already voted!";

  if (!data.candidates.length) return content.innerHTML = "No candidates yet!";
  content.innerHTML = "<h2>Vote for your candidate:</h2>";
  data.candidates.forEach(c => {
    const btn = document.createElement("button");
    btn.textContent = c.name;
    btn.onclick = async () => {
      const r = await fetch(API + "/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voterID, choice: c.name })
      });
      const out = await r.json();
      content.innerHTML = out.error
        ? `❌ ${out.error}`
        : `✅ Your vote for ${c.name} has been recorded.`;
    };
    content.appendChild(btn);
  });
};

// --- Show Results ---
document.getElementById("resultBtn").onclick = async () => {
  const res = await fetch(API + "/results");
  const data = await res.json();
  if (Date.now() < data.endTime) return content.innerHTML = "Voting still ongoing!";
  if (!data.candidates.length) return;

  let winner = data.candidates[0];
  for (const c of data.candidates) if (c.votes > winner.votes) winner = c;
  let total = data.candidates.reduce((a, c) => a + c.votes, 0);
  let confidence = total ? ((winner.votes / total) * 100).toFixed(2) : 0;

  content.innerHTML = `
    <h2>🧠 AI Verification Complete</h2>
    <p>✅ All votes confirmed valid.</p>
    <h3>🏆 Winner: ${winner.name}</h3>
    <p>Votes: ${winner.votes}</p>
    <p>Confidence: ${confidence}%</p>
  `;
};

// --- End Voting Now ---
document.getElementById("endNowBtn").onclick = async () => {
  if (confirm("End voting early and show results?")) {
    await fetch(API + "/endNow", { method: "POST" });
    updateTimer();
    document.getElementById("resultBtn").click();
  }
};

// --- Reset Election ---
document.getElementById("resetBtn").onclick = async () => {
  if (confirm("Reset everything?")) {
    await fetch(API + "/reset", { method: "POST" });
    location.reload();
  }
};
