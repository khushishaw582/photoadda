// Long-press (1 second) on a nav icon shows its name
export function initNavTooltip() {
  const tip = document.createElement("div");
  tip.className = "nav-tip";
  document.body.append(tip);
  let tipTimer;
  let longPressed = false;

  document.querySelectorAll(".nav a").forEach((a) => {
    const hide = () => { clearTimeout(tipTimer); tip.classList.remove("show"); };

    a.addEventListener("pointerdown", () => {
      longPressed = false;
      tipTimer = setTimeout(() => {
        longPressed = true;
        tip.textContent = a.getAttribute("aria-label");
        const r = a.getBoundingClientRect();
        tip.style.left = r.left + r.width / 2 + "px";
        tip.style.top = r.top + "px";
        tip.classList.add("show");
      }, 1000);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
      a.addEventListener(ev, () => {
        hide();
        if (ev !== "pointerup") longPressed = false;
      })
    );

    // long press should show the name, not open the page
    a.addEventListener("click", (e) => {
      if (longPressed) { e.preventDefault(); longPressed = false; }
    });
    a.addEventListener("contextmenu", (e) => e.preventDefault());
  });
}
