import { state } from "../state.js";
import { getGroup } from "../services/groups.js";
import {
  listGroupPhotos,
  createSignedUrls,
  uploadPhoto,
  insertPhotoRecord,
  removePhoto,
} from "../services/storage.js";
import { say } from "../utils/dom.js";
import { compress } from "../utils/image.js";

export function groupPage() {
  return `
    <p><a href="#/groups" class="back">← Groups</a></p>
    <h2 id="g-title">Loading...</h2>
    <label class="btn">Add photos
      <input type="file" id="file-input" accept="image/*" multiple hidden />
    </label>
    <p class="error" id="g-msg"></p>
    <div class="grid" id="g-grid"></div>`;
}

export async function setupGroup(groupId) {
  const title = document.getElementById("g-title");
  const msg = document.getElementById("g-msg");
  const grid = document.getElementById("g-grid");
  const input = document.getElementById("file-input");

  if (!groupId) { location.hash = "#/groups"; return; }

  const { data: g, error: gErr } = await getGroup(groupId);
  if (gErr || !g) { title.textContent = "Group not found"; return; }
  title.textContent = g.name;

  async function loadPhotos() {
    const { data, error } = await listGroupPhotos(groupId);

    grid.innerHTML = "";
    if (error) { say(msg, error.message); return; }
    if (!data.length) {
      grid.innerHTML = '<p class="muted">No photos yet. Add the first one!</p>';
      return;
    }

    // private bucket: ask for temporary links (valid 1 hour)
    const { data: urls, error: uErr } = await createSignedUrls(
      data.map((p) => p.file_path),
      3600
    );
    if (uErr) { say(msg, uErr.message); return; }

    urls.forEach((u) => {
      if (!u.signedUrl) return;
      const a = document.createElement("a");
      a.href = u.signedUrl;
      a.target = "_blank";
      a.rel = "noopener";
      const img = document.createElement("img");
      img.src = u.signedUrl;
      img.loading = "lazy";
      img.alt = "Group photo";
      a.append(img);
      grid.append(a);
    });
  }

  input.addEventListener("change", async () => {
    const files = Array.from(input.files);
    if (!files.length) return;
    let done = 0, failed = 0, lastErr = "";
    input.disabled = true;

    for (const file of files) {
      say(msg, `Uploading ${done + failed + 1} of ${files.length}...`, true);
      let uploadedPath = null;
      try {
        const blob = await compress(file);
        const path = `${groupId}/${crypto.randomUUID()}.jpg`;
        const up = await uploadPhoto(path, blob);
        if (up.error) throw up.error;
        uploadedPath = path;
        const ins = await insertPhotoRecord({
          group_id: groupId,
          uploader_id: state.currentUser.id,
          file_path: path,
          taken_at: new Date(file.lastModified).toISOString(),
        });
        if (ins.error) {
          await removePhoto([uploadedPath]);
          throw ins.error;
        }
        done++;
      } catch (err) {
        failed++;
        lastErr = err.message;
        console.error(err);
      }
    }

    input.disabled = false;
    input.value = "";
    say(msg, failed ? `${done} uploaded, ${failed} failed: ${lastErr}` : `${done} photo(s) uploaded.`, !failed);
    loadPhotos();
  });

  loadPhotos();
}
