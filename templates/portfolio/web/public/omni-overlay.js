(function () {
  let enabled = false;
  const style = document.createElement("style");
  style.textContent = `
    .omni-hover { outline: 2px solid #c9842a !important; outline-offset: 3px; cursor: pointer; }
  `;
  document.documentElement.appendChild(style);

  function keyOf(node) {
    return node?.closest?.("[data-omni]")?.getAttribute("data-omni");
  }

  document.addEventListener("mouseover", (event) => {
    if (!enabled) return;
    const target = event.target.closest?.("[data-omni]");
    document.querySelectorAll(".omni-hover").forEach((node) => node.classList.remove("omni-hover"));
    if (target) target.classList.add("omni-hover");
  });

  document.addEventListener("click", (event) => {
    if (!enabled) return;
    const key = keyOf(event.target);
    if (!key) return;
    event.preventDefault();
    event.stopPropagation();
    const current = event.target.closest("[data-omni]")?.textContent || "";
    parent.postMessage({ type: "omni-select", key, value: current }, "*");
  }, true);

  window.addEventListener("message", (event) => {
    if (event.data?.type === "omni-edit-mode") {
      enabled = Boolean(event.data.enabled);
      document.body.style.cursor = enabled ? "crosshair" : "";
    }
  });
})();
