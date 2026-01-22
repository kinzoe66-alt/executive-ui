(() => {
  const stage = document.getElementById("stage");
  const lockNote = document.getElementById("lockNote");

  /** @type {{ locked: boolean, lockedPath: string|null, selectedPath: string|null, message: string }} */
  let uiState = {
    locked: false,
    lockedPath: null,
    selectedPath: null,
    message: "Ready"
  };

  function applyState(next) {
    uiState = next;

    const states = Array.from(document.querySelectorAll(".state"));

    states.forEach(el => {
      const path = el.getAttribute("data-path");
      const isSelected = uiState.selectedPath === path;
      const isLockedSelected = uiState.locked && uiState.lockedPath === path;

      el.classList.toggle("is-selected", isSelected && !uiState.locked);
      el.classList.toggle("is-locked", isLockedSelected);

      // If locked, disable other options visually + for a11y focus.
      const shouldDisable = uiState.locked && uiState.lockedPath !== path;
      el.classList.toggle("is-disabled", shouldDisable);
      el.setAttribute("aria-disabled", shouldDisable ? "true" : "false");
    });

    // Explain what is happening in plain sight.
    if (uiState.locked) {
      lockNote.textContent = "LOCKED: Click the selected state again to unlock (other states are disabled).";
    } else {
      lockNote.textContent = "UNLOCKED: Click any state to lock and run the passes.";
    }
  }

  function emitIntent(path) {
    window.dispatchEvent(new CustomEvent("app:stateIntent", { detail: { path } }));
  }

  function stateFromTarget(target) {
    const el = target.closest(".state");
    if (!el) return null;
    return el.getAttribute("data-path");
  }

  stage.addEventListener("click", (e) => {
    const path = stateFromTarget(e.target);
    if (!path) return;
    emitIntent(path);
  });

  stage.addEventListener("keydown", (e) => {
    const isActivate = e.key === "Enter" || e.key === " ";
    if (!isActivate) return;

    const path = stateFromTarget(e.target);
    if (!path) return;

    e.preventDefault();
    emitIntent(path);
  });

  // Wiring is the single source of truth; main only reflects state changes.
  window.addEventListener("app:stateChanged", (e) => {
    applyState(e.detail);
  });

  // Initial paint: ask wiring for current state.
  window.dispatchEvent(new CustomEvent("app:ready"));
})();