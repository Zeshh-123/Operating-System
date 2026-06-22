const processTableBody = document.querySelector("#process-table tbody");
const algorithmSelect = document.querySelector("#algorithm");
const quantumGroup = document.querySelector("#quantum-group");
const quantumInput = document.querySelector("#quantum");
const simulateButton = document.querySelector("#simulate");
const addProcessButton = document.querySelector("#add-process");
const resetButton = document.querySelector("#reset-table");
const outputTable = document.querySelector("#output-table");
const summary = document.querySelector("#summary");
const gantt = document.querySelector("#gantt");

const defaultProcesses = [
  { pid: "P1", arrival: 0, burst: 4, priority: 2 },
  { pid: "P2", arrival: 1, burst: 3, priority: 1 },
  { pid: "P3", arrival: 2, burst: 1, priority: 3 },
  { pid: "P4", arrival: 3, burst: 2, priority: 4 },
];

function createRow(process = {}) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td><input type="text" value="${process.pid || ""}" placeholder="P1" /></td>
    <td><input type="number" min="0" value="${process.arrival ?? ""}" placeholder="0" /></td>
    <td><input type="number" min="1" value="${process.burst ?? ""}" placeholder="5" /></td>
    <td><input type="number" min="0" value="${process.priority ?? ""}" placeholder="0" /></td>
    <td><button class="remove-row">Remove</button></td>
  `;

  row.querySelector(".remove-row").addEventListener("click", () => {
    row.remove();
  });

  processTableBody.appendChild(row);
}

function loadDefaultRows() {
  processTableBody.innerHTML = "";
  defaultProcesses.forEach(createRow);
}

function getProcesses() {
  const rows = [...processTableBody.querySelectorAll("tr")];
  const processes = rows.map((row, index) => {
    const inputs = row.querySelectorAll("input");
    return {
      pid: inputs[0].value.trim() || `P${index + 1}`,
      arrival: Number(inputs[1].value),
      burst: Number(inputs[2].value),
      priority: Number(inputs[3].value),
      originalIndex: index,
    };
  });
  return processes;
}

function validateProcesses(processes) {
  if (!processes.length) return "Add at least one process.";
  for (const process of processes) {
    if (Number.isNaN(process.arrival) || process.arrival < 0)
      return `Invalid arrival time for ${process.pid}`;
    if (Number.isNaN(process.burst) || process.burst <= 0)
      return `Invalid burst time for ${process.pid}`;
    if (Number.isNaN(process.priority))
      return `Invalid priority for ${process.pid}`;
  }
  return "";
}

function scheduleFCFS(processes) {
  const sorted = [...processes].sort(
    (a, b) => a.arrival - b.arrival || a.originalIndex - b.originalIndex,
  );
  const timeline = [];
  let time = 0;
  const results = sorted.map((process) => {
    const start = Math.max(time, process.arrival);
    const completion = start + process.burst;
    timeline.push({ pid: process.pid, start, end: completion });
    time = completion;
    return { ...process, start, completion };
  });
  return { results, timeline };
}

function scheduleSJF(processes) {
  const remaining = processes.map((p) => ({ ...p }));
  const timeline = [];
  let time = 0;
  const completed = [];

  while (remaining.length) {
    const arrived = remaining.filter((p) => p.arrival <= time);
    if (!arrived.length) {
      time = Math.max(time, Math.min(...remaining.map((p) => p.arrival)));
      continue;
    }

    arrived.sort(
      (a, b) =>
        a.burst - b.burst ||
        a.arrival - b.arrival ||
        a.originalIndex - b.originalIndex,
    );
    const next = arrived[0];
    const start = time;
    const completion = start + next.burst;
    timeline.push({ pid: next.pid, start, end: completion });
    time = completion;
    completed.push({ ...next, start, completion });
    const idx = remaining.indexOf(next);
    remaining.splice(idx, 1);
  }

  return { results: completed, timeline };
}

function schedulePriority(processes) {
  const remaining = processes.map((p) => ({ ...p }));
  const timeline = [];
  let time = 0;
  const completed = [];

  while (remaining.length) {
    const arrived = remaining.filter((p) => p.arrival <= time);
    if (!arrived.length) {
      time = Math.max(time, Math.min(...remaining.map((p) => p.arrival)));
      continue;
    }

    arrived.sort(
      (a, b) =>
        a.priority - b.priority ||
        a.arrival - b.arrival ||
        a.originalIndex - b.originalIndex,
    );
    const next = arrived[0];
    const start = time;
    const completion = start + next.burst;
    timeline.push({ pid: next.pid, start, end: completion });
    time = completion;
    completed.push({ ...next, start, completion });
    const idx = remaining.indexOf(next);
    remaining.splice(idx, 1);
  }

  return { results: completed, timeline };
}

function scheduleRR(processes, quantum) {
  const queue = [];
  const remaining = processes.map((p) => ({ ...p, remaining: p.burst }));
  const timeline = [];
  let time = 0;
  const completed = [];

  while (remaining.length) {
    const arrived = remaining.filter(
      (p) => p.arrival <= time && !queue.includes(p),
    );
    queue.push(...arrived);

    if (!queue.length) {
      time = Math.max(time, Math.min(...remaining.map((p) => p.arrival)));
      continue;
    }

    const current = queue.shift();
    const start = time;
    const runTime = Math.min(current.remaining, quantum);
    time += runTime;
    current.remaining -= runTime;
    timeline.push({ pid: current.pid, start, end: time });

    const newlyArrived = remaining.filter(
      (p) => p.arrival <= time && !queue.includes(p) && p !== current,
    );
    queue.push(...newlyArrived);

    if (current.remaining > 0) {
      queue.push(current);
    } else {
      current.completion = time;
      completed.push(current);
      const idx = remaining.indexOf(current);
      remaining.splice(idx, 1);
    }
  }

  return { results: completed, timeline };
}

function calculateMetrics(results) {
  return results.map((process) => {
    const turnaround = process.completion - process.arrival;
    const waiting = turnaround - process.burst;
    return { ...process, turnaround, waiting };
  });
}

function renderResults(results, timeline) {
  if (!results.length) {
    outputTable.innerHTML = "<p>No schedule output.</p>";
    summary.innerHTML = "";
    gantt.innerHTML = "";
    return;
  }

  const sortedByPid = [...results].sort((a, b) => a.pid.localeCompare(b.pid));
  const metrics = calculateMetrics(sortedByPid);
  const avgTurnaround = (
    metrics.reduce((sum, proc) => sum + proc.turnaround, 0) / metrics.length
  ).toFixed(2);
  const avgWaiting = (
    metrics.reduce((sum, proc) => sum + proc.waiting, 0) / metrics.length
  ).toFixed(2);

  summary.innerHTML = `
    <div class="summary-card"><strong>${avgTurnaround}</strong><span>Avg Turnaround</span></div>
    <div class="summary-card"><strong>${avgWaiting}</strong><span>Avg Waiting</span></div>
    <div class="summary-card"><strong>${metrics.length}</strong><span>Processes</span></div>
  `;

  outputTable.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Process</th>
          <th>Arrival</th>
          <th>Burst</th>
          <th>Priority</th>
          <th>Completion</th>
          <th>Turnaround</th>
          <th>Waiting</th>
        </tr>
      </thead>
      <tbody>
        ${metrics
          .map(
            (process) => `
          <tr>
            <td>${process.pid}</td>
            <td>${process.arrival}</td>
            <td>${process.burst}</td>
            <td>${Number.isFinite(process.priority) ? process.priority : "-"}</td>
            <td>${process.completion}</td>
            <td>${process.turnaround}</td>
            <td>${process.waiting}</td>
          </tr>
        `,
          )
          .join("")}
      </tbody>
    </table>
  `;

  gantt.innerHTML = timeline
    .map(
      (segment) => `
    <div class="gantt-segment" data-time="${segment.start} - ${segment.end}">${segment.pid}</div>
  `,
    )
    .join("");
}

function updateAlgorithmVisibility() {
  quantumGroup.classList.toggle("hidden", algorithmSelect.value !== "rr");
}

function simulate() {
  const processes = getProcesses();
  const validationMessage = validateProcesses(processes);
  if (validationMessage) {
    alert(validationMessage);
    return;
  }

  let result;
  const algorithm = algorithmSelect.value;
  if (algorithm === "fcfs") {
    result = scheduleFCFS(processes);
  } else if (algorithm === "sjf") {
    result = scheduleSJF(processes);
  } else if (algorithm === "priority") {
    result = schedulePriority(processes);
  } else if (algorithm === "rr") {
    const quantum = Number(quantumInput.value);
    if (!quantum || quantum < 1) {
      alert("Time quantum must be at least 1.");
      return;
    }
    result = scheduleRR(processes, quantum);
  }

  renderResults(result.results, result.timeline);
}

algorithmSelect.addEventListener("change", updateAlgorithmVisibility);
simulateButton.addEventListener("click", simulate);
addProcessButton.addEventListener("click", () => createRow());
resetButton.addEventListener("click", loadDefaultRows);

loadDefaultRows();
updateAlgorithmVisibility();
