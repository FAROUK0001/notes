const STORAGE_KEY = "notes-manager-mobile-v1";

const seedState = {
  theme: "dark",
  semIdx: 0,
  selectedModule: -1,
  semesters: [
    {
      label: "S1",
      examW: 0.5,
      tdW: 0.5,
      eliminationEnabled: true,
      eliminationPoint: 6,
      modules: [
        { name: "EP", coef: 4, exam: null, td: null },
        { name: "ME", coef: 4, exam: null, td: null },
        { name: "PEE", coef: 3, exam: null, td: null },
        { name: "ASS", coef: 3, exam: null, td: null },
        { name: "ARTD", coef: 4, exam: null, td: null },
        { name: "ENG", coef: 1, exam: null, td: null },
        { name: "GE", coef: 1, exam: null, td: null },
        { name: "RES-INF", coef: 2, exam: null, td: null },
        { name: "MI", coef: 4, exam: null, td: null },
        { name: "CE", coef: 4, exam: null, td: null }
      ]
    },
    {
      label: "S2",
      examW: 0.5,
      tdW: 0.5,
      eliminationEnabled: true,
      eliminationPoint: 6,
      modules: [
        { name: "EP", coef: 4, exam: null, td: null },
        { name: "ME", coef: 4, exam: null, td: null },
        { name: "PEE", coef: 3, exam: null, td: null },
        { name: "ASS", coef: 3, exam: null, td: null },
        { name: "ARTD", coef: 4, exam: null, td: null },
        { name: "ENG", coef: 1, exam: null, td: null },
        { name: "GE", coef: 1, exam: null, td: null },
        { name: "RES-INF", coef: 2, exam: null, td: null },
        { name: "THT", coef: 4, exam: null, td: null },
        { name: "ASE", coef: 2, exam: null, td: null },
        { name: "STAGE", coef: 2, exam: null, td: null }
      ]
    }
  ],
  undoStack: [],
  redoStack: []
};

const els = {
  tabs: document.querySelector("#semesterTabs"),
  list: document.querySelector("#moduleList"),
  avg: document.querySelector("#avgValue"),
  complete: document.querySelector("#completeValue"),
  passed: document.querySelector("#passedValue"),
  general: document.querySelector("#generalAverage"),
  ratioLabel: document.querySelector("#ratioLabel"),
  elimLabel: document.querySelector("#elimLabel"),
  toast: document.querySelector("#toast"),
  theme: document.querySelector("#themeBtn"),
  examDown: document.querySelector("#examDownBtn"),
  examUp: document.querySelector("#examUpBtn"),
  elimToggle: document.querySelector("#elimToggleBtn"),
  elimDown: document.querySelector("#elimDownBtn"),
  elimUp: document.querySelector("#elimUpBtn"),
  undo: document.querySelector("#undoBtn"),
  redo: document.querySelector("#redoBtn"),
  add: document.querySelector("#addBtn"),
  del: document.querySelector("#deleteBtn"),
  clear: document.querySelector("#clearBtn")
};

let state = loadState();
let toastTimer = 0;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && Array.isArray(stored.semesters)) return stored;
  } catch (_) {
    localStorage.removeItem(STORAGE_KEY);
  }
  return clone(seedState);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function currentSemester() {
  return state.semesters[state.semIdx];
}

function asGrade(value) {
  const normalized = String(value ?? "").trim().replace(",", ".");
  if (normalized === "" || Number.isNaN(Number(normalized))) return null;
  return Math.max(0, Math.min(20, Number(normalized)));
}

function fmt(value) {
  return value === null || value < 0 ? "-" : value.toFixed(2);
}

function moduleAverage(module, semester) {
  if (module.exam === null || module.td === null) return null;
  return module.exam * semester.examW + module.td * semester.tdW;
}

function moduleEliminated(module, semester) {
  const avg = moduleAverage(module, semester);
  return semester.eliminationEnabled && avg !== null && avg < semester.eliminationPoint;
}

function semesterAverage(semester) {
  let total = 0;
  let coefs = 0;
  semester.modules.forEach((module) => {
    const avg = moduleAverage(module, semester);
    if (avg === null) return;
    total += avg * module.coef;
    coefs += module.coef;
  });
  return coefs > 0 ? total / coefs : null;
}

function avgClass(value) {
  if (value === null) return "";
  if (value >= 12) return "pass";
  if (value >= 10) return "warn";
  return "fail";
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => els.toast.classList.remove("show"), 1800);
}

function pushHistory(action) {
  state.undoStack.push(action);
  state.redoStack = [];
}

function applyHistory(action, undo) {
  const sem = state.semesters[action.semIdx];
  if (!sem) return false;
  state.semIdx = action.semIdx;

  if (action.type === "delete") {
    if (undo) {
      const idx = Math.max(0, Math.min(action.modIndex, sem.modules.length));
      sem.modules.splice(idx, 0, clone(action.module));
      state.selectedModule = idx;
      return true;
    }
    if (action.modIndex < 0 || action.modIndex >= sem.modules.length) return false;
    sem.modules.splice(action.modIndex, 1);
    state.selectedModule = -1;
    return true;
  }

  if (undo) {
    if (action.modIndex < 0 || action.modIndex >= sem.modules.length) return false;
    sem.modules.splice(action.modIndex, 1);
    state.selectedModule = -1;
    return true;
  }

  const idx = Math.max(0, Math.min(action.modIndex, sem.modules.length));
  sem.modules.splice(idx, 0, clone(action.module));
  state.selectedModule = idx;
  return true;
}

function undo() {
  const action = state.undoStack.pop();
  if (!action) {
    showToast("Nothing to undo");
    return;
  }
  if (applyHistory(action, true)) {
    state.redoStack.push(action);
    saveState();
    render();
    showToast("Undone");
  }
}

function redo() {
  const action = state.redoStack.pop();
  if (!action) {
    showToast("Nothing to redo");
    return;
  }
  if (applyHistory(action, false)) {
    state.undoStack.push(action);
    saveState();
    render();
    showToast("Redone");
  }
}

function addModule() {
  const sem = currentSemester();
  let name = "NEW";
  let n = 1;
  const exists = (candidate) => sem.modules.some((module) => module.name === candidate);
  while (exists(name)) {
    n += 1;
    name = `NEW${n}`;
  }
  const module = { name, coef: 1, exam: null, td: null };
  sem.modules.push(module);
  state.selectedModule = sem.modules.length - 1;
  pushHistory({ type: "add", semIdx: state.semIdx, modIndex: state.selectedModule, module: clone(module) });
  saveState();
  render();
  showToast("Module added");
}

function deleteSelected() {
  const sem = currentSemester();
  const idx = state.selectedModule;
  if (idx < 0 || idx >= sem.modules.length) {
    showToast("Select a module first");
    return;
  }
  if (sem.modules.length <= 1) {
    showToast("Keep at least one module");
    return;
  }
  const module = clone(sem.modules[idx]);
  sem.modules.splice(idx, 1);
  state.selectedModule = -1;
  pushHistory({ type: "delete", semIdx: state.semIdx, modIndex: idx, module });
  saveState();
  render();
  showToast("Module deleted");
}

function clearGrades() {
  currentSemester().modules.forEach((module) => {
    module.exam = null;
    module.td = null;
  });
  saveState();
  render();
  showToast("Grades cleared");
}

function renderTabs() {
  els.tabs.innerHTML = "";
  state.semesters.forEach((semester, idx) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = semester.label;
    button.className = idx === state.semIdx ? "active" : "";
    button.addEventListener("click", () => {
      state.semIdx = idx;
      state.selectedModule = -1;
      saveState();
      render();
    });
    els.tabs.append(button);
  });
}

function renderSummary() {
  const sem = currentSemester();
  sem.eliminationEnabled ??= true;
  sem.eliminationPoint ??= 6;
  const avg = semesterAverage(sem);
  let complete = 0;
  let passed = 0;
  sem.modules.forEach((module) => {
    const ma = moduleAverage(module, sem);
    if (ma === null) return;
    complete += 1;
    if (ma >= 10) passed += 1;
  });
  const averages = state.semesters.map(semesterAverage).filter((value) => value !== null);
  const general = averages.length === state.semesters.length
    ? averages.reduce((sum, value) => sum + value, 0) / averages.length
    : null;

  els.avg.textContent = fmt(avg);
  els.avg.className = avgClass(avg);
  els.complete.textContent = `${complete}/${sem.modules.length}`;
  els.passed.textContent = String(passed);
  els.general.textContent = `General ${fmt(general)}`;
  els.ratioLabel.textContent = `Exam ${Math.round(sem.examW * 100)}% / TD ${Math.round(sem.tdW * 100)}%`;
  els.elimLabel.textContent = sem.eliminationEnabled ? `Elim ${sem.eliminationPoint.toFixed(1)}` : `Elim off ${sem.eliminationPoint.toFixed(1)}`;
  els.elimToggle.textContent = sem.eliminationEnabled ? "On" : "Off";
}

function renderModules() {
  const sem = currentSemester();
  els.list.innerHTML = "";

  sem.modules.forEach((module, idx) => {
    const avg = moduleAverage(module, sem);
    const eliminated = moduleEliminated(module, sem);
    const row = document.createElement("article");
    row.className = `module${idx === state.selectedModule ? " selected" : ""}`;
    row.addEventListener("click", () => {
      state.selectedModule = idx;
      saveState();
      renderModules();
    });

    row.innerHTML = `
      <div class="module-head">
        <input class="name-input" aria-label="Module name" value="${module.name}">
        <input class="coef-input" aria-label="Coefficient" type="number" min="1" max="20" inputmode="numeric" value="${module.coef}">
        <div class="module-average ${eliminated ? "warn" : avgClass(avg)}">${fmt(avg)}${eliminated ? " ELIM" : ""}</div>
      </div>
      <div class="grades">
        <div class="field">
          <label>Exam</label>
          <input class="grade-input exam" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" value="${module.exam ?? ""}">
        </div>
        <div class="field">
          <label>TD</label>
          <input class="grade-input td" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" value="${module.td ?? ""}">
        </div>
      </div>
    `;

    const [nameInput, coefInput] = row.querySelectorAll(".module-head input");
    const examInput = row.querySelector(".exam");
    const tdInput = row.querySelector(".td");
    const inputs = [nameInput, coefInput, examInput, tdInput];
    const updateRowAverage = () => {
      const average = row.querySelector(".module-average");
      const nextAvg = moduleAverage(module, sem);
      const eliminatedNow = moduleEliminated(module, sem);
      average.className = `module-average ${eliminatedNow ? "warn" : avgClass(nextAvg)}`;
      average.textContent = `${fmt(nextAvg)}${eliminatedNow ? " ELIM" : ""}`;
    };

    inputs.forEach((input) => {
      input.addEventListener("click", (event) => event.stopPropagation());
      input.addEventListener("focus", () => {
        state.selectedModule = idx;
        saveState();
      });
    });

    nameInput.addEventListener("change", () => {
      module.name = nameInput.value.trim().replaceAll(" ", "_") || module.name;
      saveState();
      render();
    });
    coefInput.addEventListener("change", () => {
      module.coef = Math.max(1, Math.min(20, Number.parseInt(coefInput.value || "1", 10)));
      saveState();
      render();
    });
    examInput.addEventListener("input", () => {
      module.exam = asGrade(examInput.value);
      saveState();
      renderSummary();
      updateRowAverage();
    });
    tdInput.addEventListener("input", () => {
      module.td = asGrade(tdInput.value);
      saveState();
      renderSummary();
      updateRowAverage();
    });

    els.list.append(row);
  });
}

function render() {
  document.body.classList.toggle("light", state.theme === "light");
  els.theme.textContent = state.theme === "dark" ? "Light" : "Dark";
  renderTabs();
  renderSummary();
  renderModules();
}

els.theme.addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  saveState();
  render();
});
els.examDown.addEventListener("click", () => {
  const sem = currentSemester();
  sem.examW = Math.max(0, Number((sem.examW - 0.05).toFixed(2)));
  sem.tdW = Number((1 - sem.examW).toFixed(2));
  saveState();
  render();
  showToast("Ratio updated");
});
els.examUp.addEventListener("click", () => {
  const sem = currentSemester();
  sem.examW = Math.min(1, Number((sem.examW + 0.05).toFixed(2)));
  sem.tdW = Number((1 - sem.examW).toFixed(2));
  saveState();
  render();
  showToast("Ratio updated");
});
els.elimToggle.addEventListener("click", () => {
  const sem = currentSemester();
  sem.eliminationEnabled = !sem.eliminationEnabled;
  saveState();
  render();
  showToast(sem.eliminationEnabled ? "Elimination enabled" : "Elimination disabled");
});
els.elimDown.addEventListener("click", () => {
  const sem = currentSemester();
  sem.eliminationPoint = Math.max(0, Number(((sem.eliminationPoint ?? 6) - 0.5).toFixed(1)));
  saveState();
  render();
  showToast("Elimination point updated");
});
els.elimUp.addEventListener("click", () => {
  const sem = currentSemester();
  sem.eliminationPoint = Math.min(20, Number(((sem.eliminationPoint ?? 6) + 0.5).toFixed(1)));
  saveState();
  render();
  showToast("Elimination point updated");
});
els.undo.addEventListener("click", undo);
els.redo.addEventListener("click", redo);
els.add.addEventListener("click", addModule);
els.del.addEventListener("click", deleteSelected);
els.clear.addEventListener("click", clearGrades);

window.addEventListener("keydown", (event) => {
  if (!event.ctrlKey && !event.metaKey) return;
  if (event.key.toLowerCase() === "z" && !event.shiftKey) {
    event.preventDefault();
    undo();
  } else if (event.key.toLowerCase() === "y" || (event.key.toLowerCase() === "z" && event.shiftKey)) {
    event.preventDefault();
    redo();
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

render();
