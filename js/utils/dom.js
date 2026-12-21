// show a message: green if ok, red if error
export function say(el, text, ok = false) {
  el.textContent = text;
  el.className = ok ? "ok" : "error";
}

// render either a signed avatar image or fallback initials inside a circular element
export function renderAvatar(el, url, initials, alt = "Profile photo") {
  el.innerHTML = "";
  if (url) {
    const img = document.createElement("img");
    img.src = url;
    img.alt = alt;
    img.className = "avatar-img";
    el.append(img);
  } else {
    el.textContent = initials;
  }
}
