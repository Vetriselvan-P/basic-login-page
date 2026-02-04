const path = require("path");
const crypto = require("crypto");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const sessions = new Map();

const EVENT_CONFIG = {
  tab_switch: { points: 10, label: "Tab switching", severity: "medium" },
  multiple_faces: { points: 20, label: "Multiple faces detected", severity: "high" },
  phone_detected: { points: 25, label: "Phone detected", severity: "high" },
  audio_anomaly: { points: 8, label: "Audio anomaly", severity: "medium" },
  browser_blur: { points: 5, label: "Browser blur", severity: "medium" },
};

const createSession = ({ studentName, examName, mode }) => {
  const sessionId = crypto.randomUUID();
  const session = {
    sessionId,
    studentName,
    examName,
    mode,
    riskScore: 0,
    status: "Active",
    timeline: [],
    createdAt: new Date().toISOString(),
  };
  sessions.set(sessionId, session);
  return session;
};

const updateStatus = (session) => {
  if (session.riskScore >= 80) {
    session.status = "Locked for review";
  } else if (session.riskScore >= 50) {
    session.status = "Warning issued";
  } else {
    session.status = "Active";
  }
};

app.post("/api/session", (req, res) => {
  const { studentName, examName, mode } = req.body;
  if (!studentName || !examName) {
    res.status(400).json({ message: "Student name and exam name are required." });
    return;
  }
  const session = createSession({ studentName, examName, mode });
  res.json(session);
});

app.get("/api/session/:id", (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ message: "Session not found." });
    return;
  }
  res.json(session);
});

app.post("/api/events", (req, res) => {
  const { sessionId, eventType, notes } = req.body;
  const session = sessions.get(sessionId);
  if (!session) {
    res.status(404).json({ message: "Session not found." });
    return;
  }
  const config = EVENT_CONFIG[eventType];
  if (!config) {
    res.status(400).json({ message: "Invalid event type." });
    return;
  }
  session.riskScore += config.points;
  const timelineItem = {
    ...config,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    notes: notes || "",
  };
  session.timeline.unshift(timelineItem);
  updateStatus(session);
  res.json(session);
});

app.post("/api/session/:id/end", (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ message: "Session not found." });
    return;
  }
  session.status = "Completed";
  res.json(session);
});

app.get("/api/events", (req, res) => {
  res.json(Object.values(EVENT_CONFIG));
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`ProctorIQ server running on http://localhost:${PORT}`);
});
