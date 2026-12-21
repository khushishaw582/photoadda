import { render } from "./router.js";
import { initNavTooltip } from "./utils/nav-tooltip.js";

initNavTooltip();
window.addEventListener("hashchange", render);
render();
