// show a message: green if ok, red if error
export function say(el, text, ok = false) {
  el.textContent = text;
  el.className = ok ? "ok" : "error";
}
