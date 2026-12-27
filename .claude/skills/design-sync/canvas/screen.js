// The script every screen page (<design folder>/screens/<id>.html) loads. A page opened as a file cannot be reached from
// the canvas around it, so the canvas says what to show in the address (#app=web&state=empty&live=1) and this script
// answers with messages: a press on a data-go button, and the keys that move through the flow.
//   data-state="empty error"     this part shows only in these states (names from "states" in index.html)
//   data-app="mobile"            this part shows only in this app
//   data-go="pay", "cart:empty"  a press goes to that screen (and state)
{
  const style = document.createElement("style");
  style.textContent = `[data-off] { display: none !important }
    .canvas-live [data-go] { cursor: pointer; outline: 3px solid #1467ff; outline-offset: 3px }`;
  document.head.append(style);

  const show = () => {
    const wanted = new URLSearchParams(location.hash.slice(1));
    document.documentElement.classList.toggle("canvas-live", wanted.has("live"));
    for (const kind of ["app", "state"]) {
      const parts = [...document.querySelectorAll(`[data-${kind}]`)];
      const namesOf = (part) => part.dataset[kind].trim().split(/\s+/);
      const name = wanted.get(kind) ?? (parts.length ? namesOf(parts[0])[0] : "");
      for (const part of parts) part.toggleAttribute("data-off", !namesOf(part).includes(name));
    }
  };
  const tell = (message) => parent.postMessage({ canvas: message }, "*"); // a file has no origin to name

  addEventListener("hashchange", show);
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", show);
  else show();

  addEventListener("click", (event) => {
    const button = event.target.closest("[data-go]");
    if (button || event.target.closest("a")) event.preventDefault(); // a design page leaves only through the canvas
    if (button) tell({ go: button.dataset.go });
  });
  addEventListener("submit", (event) => event.preventDefault());
  addEventListener("keydown", (event) => {
    if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (["ArrowLeft", "ArrowRight", "Escape"].includes(event.key)) tell({ key: event.key });
  });
}
