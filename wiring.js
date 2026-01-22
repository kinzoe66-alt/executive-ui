(() => {
  const output = document.getElementById("output");
  const statusPill = document.getElementById("statusPill");
  const selectedPill = document.getElementById("selectedPill");
  const footerStatus = document.getElementById("footerStatus");
  const debugLine = document.getElementById("debugLine");

  // Single source of truth
  const State = {
    locked: false,
    lockedPath: null,
    selectedPath: null,
    passes: [],
    message: "Ready"
  };

  function pass1(input) {
    return {
      title: "Pass 1 — Intake",
      result: `Input captured from UI: "${input}"`
    };
  }

  function pass2(input) {
    // Keep deterministic and visible: a simple derived transformation.
    const code = input.charCodeAt(0);
    return {
      title: "Pass 2 — Normalize",
      result: `Normalized token: { path: "${input}", code: ${code} }`
    };
  }

  function pass3(input) {
    // Final, human-readable output.
    return {
      title: "Pass 3 — Summary",
      result: `Selected state "${input}" is now locked. Unlock to change input.`
    };
  }

  function evaluateAll(input) {
    return [pass1(input), pass2(input), pass3(input)];
  }

  function setMessage(msg) {
    State.message = msg;
    debugLine.textContent = msg;
  }

  function setLocked(locked, pathOrNull) {
    State.locked = locked;
    State.lockedPath = locked ? pathOrNull : null;
  }

  function setSelected(pathOrNull) {
    State.selectedPath = pathOrNull;
  }

  function updateBadges() {
    const lockedText = State.locked ? "LOCKED" : "UNLOCKED";
    footerStatus.textContent = lockedText;

    statusPill.textContent = lockedText;
    statusPill.classList.toggle("pill--locked", State.locked);
    statusPill.classList.toggle("pill--unlocked", !State.locked);

    selectedPill.textContent = `Selected: ${State.selectedPath ?? "—"}`;
  }

  function render() {
    updateBadges();

    if (!State.selectedPath) {
      output.innerHTML = `
        <div class="placeholder">
          <div class="mono">No input selected yet.</div>
          <div style="margin-top:8px">Click A, B, or C to run Pass 1–3 and lock the system.</div>
        </div>
      `;
    } else {
      const passesHtml = State.passes.map(p => `
        <article class="pass">
          <h3>${escapeHtml(p.title)}</h3>
          <div class="value">${escapeHtml(p.result)}</div>
        </article>
      `).join("");

      output.innerHTML = `
        <div class="meta-row">
          <div class="meta">
            <span class="k">Current input</span>
            <span class="v mono">${escapeHtml(State.selectedPath)}</span>
          </div>
          <div class="meta">
            <span class="k">Lock state</span>
            <span class="v">${State.locked ? "LOCKED (input fixed)" : "UNLOCKED (click to run)"}${State.locked ? ` · Locked path: ${escapeHtml(State.lockedPath)}` : ""}</span>
          </div>
        </div>

        <div class="pass-grid">
          ${passesHtml}
        </div>

        <div class="meta">
          <span class="k">Visible trace</span>
          <span class="v mono">${escapeHtml(State.message)}</span>
        </div>
      `;
    }

    // Broadcast to UI for left-side highlighting/disable states.
    window.dispatchEvent(new CustomEvent("app:stateChanged", { detail: snapshot() }));
  }

  function snapshot() {
    return {
      locked: State.locked,
      lockedPath: State.lockedPath,
      selectedPath: State.selectedPath,
      message: State.message
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  // Intent handler (from main.js)
  window.addEventListener("app:stateIntent", (e) => {
    const path = e.detail?.path ?? null;
    if (!path) return;

    // Unified and obvious locking behavior:
    // - If unlocked: select + lock + run passes
    // - If locked and clicking same: unlock (and keep selection visible)
    // - If locked and clicking different: reject visibly (no silent logic)
    if (!State.locked) {
      setSelected(path);
      setLocked(true, path);
      State.passes = evaluateAll(path);
      setMessage(`Accepted input "${path}". Evaluation ran (Pass 1–3). System locked.`);
      render();
      return;
    }

    // locked:
    if (State.lockedPath === path) {
      setLocked(false, null);
      State.passes = [];
      setMessage(`Unlocked by clicking "${path}" again. Ready for new input.`);
      render();
      return;
    }

    // locked but different selection attempted
    setMessage(`Rejected input "${path}" because system is LOCKED on "${State.lockedPath}". Unlock first.`);
    render();
  });

  window.addEventListener("app:ready", () => {
    // Initial visible state
    setLocked(false, null);
    setSelected(null);
    State.passes = [];
    setMessage("Ready. Click A, B, or C to run visible passes and lock.");
    render();
  });

  // First render immediately in case scripts load out of order.
  setMessage("Ready. Click A, B, or C to run visible passes and lock.");
  render();
})();