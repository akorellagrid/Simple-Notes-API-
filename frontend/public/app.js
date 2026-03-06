const statusEl = document.getElementById("status");
const listEl = document.getElementById("notesList");
const formEl = document.getElementById("createForm");
const titleEl = document.getElementById("title");
const contentEl = document.getElementById("content");
const refreshBtn = document.getElementById("refreshBtn");

const API_BASE = "/api";

let expandedId = null;

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.classList.toggle("danger", isError);
}

function resetCreateForm() {
  titleEl.value = "";
  contentEl.value = "";
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

async function apiFetch(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed (${res.status})`);
  }
  if (res.status === 204) return null;
  return await res.json();
}

function renderViewMode(detailsEl, note) {
  const body = detailsEl.querySelector(".noteBody");
  body.innerHTML = `
    <div class="noteContent"></div>
    <div class="noteActions">
      <button class="noteBtn" data-action="modify" type="button">Modify</button>
      <button class="noteBtn danger" data-action="delete" type="button">Delete</button>
    </div>
  `;
  body.querySelector(".noteContent").textContent = note.content;

  body.querySelector('[data-action="modify"]').addEventListener("click", () => {
    renderEditMode(detailsEl, note);
    setStatus(`Modifying note #${note.id}`);
  });

  body.querySelector('[data-action="delete"]').addEventListener("click", async () => {
    if (!confirm(`Delete note #${note.id}?`)) return;
    try {
      setStatus("Deleting…");
      await apiFetch(`/notes/${note.id}`, { method: "DELETE" });
      setStatus("Deleted.");
      if (expandedId === note.id) expandedId = null;
      await refresh();
    } catch (e) {
      setStatus(e.message || "Delete failed", true);
    }
  });
}

function renderEditMode(detailsEl, note) {
  const body = detailsEl.querySelector(".noteBody");
  body.innerHTML = `
    <div class="form" style="gap: 10px;">
      <label class="label">
        <span>Title</span>
        <input class="input" maxlength="200" required value="" />
      </label>
      <label class="label">
        <span>Content</span>
        <textarea class="textarea" maxlength="10000" required></textarea>
      </label>
      <div class="row">
        <button class="noteBtn" data-action="save" type="button">Save</button>
        <button class="noteBtn" data-action="cancel" type="button">Cancel</button>
        <button class="noteBtn danger" data-action="delete" type="button">Delete</button>
      </div>
    </div>
  `;

  const titleInput = body.querySelector("input.input");
  const contentInput = body.querySelector("textarea.textarea");
  titleInput.value = note.title;
  contentInput.value = note.content;

  body.querySelector('[data-action="cancel"]').addEventListener("click", () => {
    renderViewMode(detailsEl, note);
    setStatus("Cancelled.");
  });

  body.querySelector('[data-action="delete"]').addEventListener("click", async () => {
    if (!confirm(`Delete note #${note.id}?`)) return;
    try {
      setStatus("Deleting…");
      await apiFetch(`/notes/${note.id}`, { method: "DELETE" });
      setStatus("Deleted.");
      if (expandedId === note.id) expandedId = null;
      await refresh();
    } catch (e) {
      setStatus(e.message || "Delete failed", true);
    }
  });

  body.querySelector('[data-action="save"]').addEventListener("click", async () => {
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    if (!title || !content) {
      setStatus("Title and content are required.", true);
      return;
    }
    try {
      setStatus("Saving…");
      const updated = await apiFetch(`/notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      setStatus("Saved.");
      renderViewMode(detailsEl, updated);
      await refresh();
    } catch (e) {
      setStatus(e.message || "Save failed", true);
    }
  });
}

function renderNotes(notes) {
  listEl.innerHTML = "";
  if (!notes.length) {
    const li = document.createElement("li");
    li.className = "noteItem";
    li.style.cursor = "default";
    li.innerHTML = `<div class="note" style="padding:12px;"><div class="noteTitle">No notes yet</div><div class="noteMeta">Create one above.</div></div>`;
    listEl.appendChild(li);
    return;
  }

  for (const n of notes) {
    const li = document.createElement("li");
    li.className = "noteItem";

    const details = document.createElement("details");
    details.className = "note";
    details.open = expandedId === n.id;

    const summary = document.createElement("summary");
    summary.className = "noteSummary";
    summary.innerHTML = `
      <div class="noteTitle"></div>
      <div class="noteMeta"></div>
    `;
    summary.querySelector(".noteTitle").textContent = `#${n.id} — ${n.title}`;
    summary.querySelector(".noteMeta").textContent = `Updated ${fmtDate(n.updated_at)}`;

    const divider = document.createElement("div");
    divider.className = "noteDivider";

    const body = document.createElement("div");
    body.className = "noteBody";

    details.appendChild(summary);
    details.appendChild(divider);
    details.appendChild(body);

    details.addEventListener("toggle", () => {
      if (details.open) {
        expandedId = n.id;
        renderViewMode(details, n);
      } else if (expandedId === n.id) {
        expandedId = null;
      }
    });

    if (details.open) {
      renderViewMode(details, n);
    }

    li.appendChild(details);
    listEl.appendChild(li);
  }
}

async function refresh() {
  try {
    setStatus("Loading…");
    const notes = await apiFetch("/notes");
    renderNotes(notes);
    setStatus(`Loaded ${notes.length} note(s).`);
  } catch (e) {
    setStatus(e.message || "Failed to load notes", true);
  }
}

formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = titleEl.value.trim();
  const content = contentEl.value.trim();
  if (!title || !content) {
    setStatus("Title and content are required.", true);
    return;
  }

  try {
    setStatus("Creating…");
    await apiFetch("/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content }),
    });
    setStatus("Created.");
    resetCreateForm();
    await refresh();
  } catch (e) {
    setStatus(e.message || "Create failed", true);
  }
});

refreshBtn.addEventListener("click", refresh);

refresh();

