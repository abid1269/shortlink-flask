const server = false;
("use strict");
const $ = (s) => document.querySelector(s),
  root = $("#app"),
  msg = $("#notice");
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) => "¥" + Number(n).toLocaleString("en-US");
const day = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const id = () => crypto.randomUUID();
const btn = (title, action, key = "", cls = "") =>
  `<button type="button" data-do="${action}" data-key="${esc(key)}" class="${cls}">${esc(title)}</button>`;
const field = (label, name, value = "", type = "text", attrs = "required") =>
  `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs} maxlength="140"></label>`;
const sel = (label, name, items, v) =>
  `<label>${label}<select name="${name}">${items.map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
const area = (label, name, v = "") =>
  `<label>${label}<textarea name="${name}" maxlength="1500">${esc(v)}</textarea></label>`;
const form = (key, html, title) =>
  `<form data-form="${key}">${html}<button class="primary">${title}</button></form>`;
const empty = (t) => `<p class="space">${esc(t)}</p>`;
function note(t = "") {
  msg.textContent = t;
}
function download(file, data, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const local = location.pathname.replace(/index.html$/, "");
let state = {},
  rev = 0,
  busy = false;
async function request(data) {
  const r = await fetch(
    "api",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  if (!r.ok)
    throw Error(
      r.status === 409
        ? "This list changed elsewhere. Reload to see the latest version."
        : "Could not save or load. Check the connection and try again.",
    );
  return r.json();
}
async function save(next, message = "") {
  if (server) {
    const result = await request({ state: next, rev });
    rev = result.rev;
  } else localStorage.setItem(local, JSON.stringify(next));
  state = next;
  render();
  note(message);
}
async function run(fn) {
  if (busy) return;
  busy = true;
  note();
  try {
    await fn();
  } catch (e) {
    note(e.message);
  } finally {
    busy = false;
  }
}
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) run(() => action(b.dataset.do, b.dataset.key));
});
root.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const d = Object.fromEntries(new FormData(f));
  for (const k in d) d[k] = d[k].trim();
  if ([...f.querySelectorAll("[required]")].some((i) => !i.value.trim()))
    return note("Please complete the required fields.");
  run(() => submit(f.dataset.form, d));
});
async function boot() {
  try {
    if (server) {
      const obj = await request();
      state = obj.state || {};
      rev = obj.rev;
    } else state = JSON.parse(localStorage.getItem(local) || "{}");
    await render();
  } catch (e) {
    note(e.message);
    root.innerHTML = '<button onclick="location.reload()">Retry</button>';
  }
}
function short(code) {
  return new URL("s/" + code, location.href).href;
}
async function render(data) {
  const { links } = data || (await request());
  root.innerHTML = `<section class="panel"><h2>Create a short link</h2><p>Each link opens a destination preview before leaving this site. Anyone with the link can use it. Avoid private URLs.</p>${form("link", '<label>Destination<input name="url" type="url" required maxlength="2000" placeholder="https://example.com/articles/coffee"></label>', "Shorten link")}</section>
 <div class="row space"><h2>My links</h2>${btn("Refresh visits", "refresh")}</div>${links.map((x) => `<article><div class="row"><a href="${short(x.code)}" target="_blank" rel="noopener">${short(x.code)}</a><span class="tag">${Number(x.hits)} visits</span></div><p>${esc(x.url)}</p>${btn("Copy", "copy", x.code, "primary")} ${btn("Delete", "remove", x.code)}</article>`).join("") || empty("Your saved links will appear here.")}`;
}
async function submit(_, d) {
  const u = new URL(d.url);
  if (!["https:", "http:"].includes(u.protocol) || u.username || u.password)
    return note("Use an HTTP or HTTPS URL without credentials.");
  await render(await request({ url: u.href }));
}
async function action(a, k) {
  if (a === "copy") {
    try {
      await navigator.clipboard.writeText(short(k));
      note("Copied");
    } catch {
      note(short(k));
    }
    return;
  }
  if (a === "remove") {
    if (confirm("Disable this link permanently?"))
      await render(await request({ remove: k }));
    return;
  }
  await render();
}

boot();
