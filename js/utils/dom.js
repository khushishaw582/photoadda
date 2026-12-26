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

// pure UI helper for a photo favorite (heart) toggle button
export function createFavButton(isFav, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "photo-fav-btn" + (isFav ? " active" : "");
  btn.setAttribute("aria-pressed", String(Boolean(isFav)));
  btn.setAttribute("aria-label", isFav ? "Remove from favorites" : "Add to favorites");
  btn.title = isFav ? "Remove from favorites" : "Add to favorites";
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>';
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick(btn);
  });
  return btn;
}

export function setFavButtonState(btn, isFav) {
  btn.classList.toggle("active", Boolean(isFav));
  btn.setAttribute("aria-pressed", String(Boolean(isFav)));
  btn.setAttribute("aria-label", isFav ? "Remove from favorites" : "Add to favorites");
  btn.title = isFav ? "Remove from favorites" : "Add to favorites";
}
