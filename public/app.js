const sessionState = {
  sessionId: null,
  riskScore: 0,
  status: "Idle",
  studentName: "—",
};

const sessionIdEl = document.getElementById("sessionId");
const studentNameEl = document.getElementById("studentName");
const riskScoreEl = document.getElementById("riskScore");
const sessionStatusEl = document.getElementById("sessionStatus");
const timelineEl = document.getElementById("timeline");
const modal = document.getElementById("eventModal");

const updateUI = () => {
  sessionIdEl.textContent = sessionState.sessionId ?? "Not started";
  studentNameEl.textContent = sessionState.studentName ?? "—";
  riskScoreEl.textContent = sessionState.riskScore ?? 0;
  sessionStatusEl.textContent = sessionState.status ?? "Idle";
};

const renderTimeline = (events = []) => {
  if (!events.length) {
    timelineEl.innerHTML = `<div class="timeline-empty">
      No incidents logged yet. Create a session to begin monitoring.
    </div>`;
    return;
  }
  timelineEl.innerHTML = events
    .map((event) => {
      const severityClass = event.severity === "high" ? "danger" : "warning";
      return `<div class="timeline-item">
        <div>
          <strong>${event.label}</strong>
          <span>• ${event.timestamp}</span>
        </div>
        <span class="badge ${severityClass}">+${event.points} risk</span>
      </div>`;
    })
    .join("");
};

const openModal = () => {
  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
};

const closeModal = () => {
  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
};

const fetchSession = async () => {
  if (!sessionState.sessionId) {
    return;
  }
  const response = await fetch(`/api/session/${sessionState.sessionId}`);
  if (!response.ok) {
    return;
  }
  const data = await response.json();
  sessionState.riskScore = data.riskScore;
  sessionState.status = data.status;
  sessionState.studentName = data.studentName;
  updateUI();
  renderTimeline(data.timeline);
};

document.getElementById("sessionForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  const payload = Object.fromEntries(formData.entries());

  const response = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    return;
  }

  const data = await response.json();
  sessionState.sessionId = data.sessionId;
  sessionState.studentName = data.studentName;
  sessionState.riskScore = data.riskScore;
  sessionState.status = data.status;
  updateUI();
  renderTimeline(data.timeline);
  event.target.reset();
});

document.getElementById("simulateEvent").addEventListener("click", async () => {
  if (!sessionState.sessionId) {
    openModal();
    return;
  }
  const demoEvents = [
    "tab_switch",
    "multiple_faces",
    "phone_detected",
    "audio_anomaly",
    "browser_blur",
  ];
  const eventType = demoEvents[Math.floor(Math.random() * demoEvents.length)];
  await logEvent(eventType, "Auto-detected during demo.");
});

const logEvent = async (eventType, notes) => {
  if (!sessionState.sessionId) {
    return;
  }
  const response = await fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: sessionState.sessionId,
      eventType,
      notes,
    }),
  });

  if (!response.ok) {
    return;
  }

  const data = await response.json();
  sessionState.riskScore = data.riskScore;
  sessionState.status = data.status;
  updateUI();
  renderTimeline(data.timeline);
};

document.getElementById("eventForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  await logEvent(formData.get("eventType"), formData.get("notes"));
  closeModal();
  event.target.reset();
});

document.getElementById("flagEvent").addEventListener("click", () => {
  if (!sessionState.sessionId) {
    alert("Create a session first to log incidents.");
    return;
  }
  openModal();
});

document.getElementById("closeModal").addEventListener("click", closeModal);

document.getElementById("startNow").addEventListener("click", () => {
  document.getElementById("sessionForm").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("launchExam").addEventListener("click", () => {
  document.getElementById("sessionForm").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("viewDemo").addEventListener("click", () => {
  document.getElementById("audit").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("endExam").addEventListener("click", async () => {
  if (!sessionState.sessionId) {
    return;
  }
  await fetch(`/api/session/${sessionState.sessionId}/end`, { method: "POST" });
  await fetchSession();
});

updateUI();
renderTimeline();
