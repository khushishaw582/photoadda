import { render } from "./router.js";
import { onAuthStateChange } from "./services/auth.js";
import { initNavTooltip } from "./utils/nav-tooltip.js";

initNavTooltip();
onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    location.hash = "#/profile";
  }
});
window.addEventListener("hashchange", render);
render();
