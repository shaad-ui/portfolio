(() => {
  "use strict";

  function initCursor() {
    const canShow = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    const actionSelector = 'a[href], button:enabled, [role="button"], [role="link"], .flow-node';
    const cursor = document.createElement("div");
    cursor.className = "portfolio-cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.hidden = true;
    // Keep the overlay out of the hit test even before its stylesheet loads.
    cursor.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;";
    document.body.append(cursor);

    function hide() {
      cursor.hidden = true;
      cursor.classList.remove("is-interactive");
    }

    document.addEventListener("pointermove", (event) => {
      if (!canShow.matches || event.pointerType === "touch") {
        hide();
        return;
      }

      cursor.style.setProperty("--cursor-x", `${event.clientX}px`);
      cursor.style.setProperty("--cursor-y", `${event.clientY}px`);
      cursor.classList.toggle("is-interactive", Boolean(event.target.closest?.(actionSelector)));
      cursor.hidden = false;
    }, { passive: true });

    document.documentElement.addEventListener("pointerleave", hide);
    document.addEventListener("pointercancel", hide);
    window.addEventListener("blur", hide);
    canShow.addEventListener("change", hide);
  }

  function initDiagrams() {
    document.querySelectorAll(".flow-diagram").forEach((diagram) => {
      const children = [...diagram.children];
      const nodes = children.filter((child) => child.matches(".flow-node"));
      const edges = children.filter((child, index) =>
        child.matches("i") &&
        children[index - 1]?.matches(".flow-node") &&
        children[index + 1]?.matches(".flow-node")
      );
      let hovered = null;
      let focused = null;

      function update() {
        const current = hovered || focused;
        const index = nodes.indexOf(current);
        diagram.classList.toggle("has-flow-highlight", index !== -1);
        nodes.forEach((node, nodeIndex) => {
          node.classList.toggle("is-flow-active", node === current);
          node.classList.toggle("is-flow-connected", index !== -1 && Math.abs(nodeIndex - index) === 1);
        });
        edges.forEach((edge) => {
          edge.classList.toggle("is-flow-connected", Boolean(current) &&
            (edge.previousElementSibling === current || edge.nextElementSibling === current));
        });
      }

      nodes.forEach((node) => {
        if (!node.hasAttribute("tabindex") && !node.matches("a[href], button, [contenteditable]")) {
          node.tabIndex = 0;
        }
        node.addEventListener("pointerenter", (event) => {
          if (event.pointerType === "touch") return;
          hovered = node;
          update();
        });
        node.addEventListener("pointerleave", () => {
          if (hovered !== node) return;
          hovered = null;
          update();
        });
        node.addEventListener("focusin", () => {
          focused = node;
          update();
        });
        node.addEventListener("focusout", (event) => {
          if (node.contains(event.relatedTarget)) return;
          focused = null;
          update();
        });
      });
    });
  }

  function init() {
    initCursor();
    initDiagrams();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
