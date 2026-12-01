document.querySelectorAll(".site-nav-toggle").forEach((toggle) => {
  const nav = document.getElementById(toggle.getAttribute("aria-controls"));
  const header = toggle.closest("header");
  if (!nav || !header) return;

  const setExpanded = (expanded) => {
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute(
      "aria-label",
      window.klpcTranslate(expanded ? "closeNavigation" : "openNavigation"),
    );
    nav.classList.toggle("open", expanded);
  };

  toggle.addEventListener("click", () => {
    setExpanded(toggle.getAttribute("aria-expanded") !== "true");
  });

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setExpanded(false);
  });

  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) setExpanded(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setExpanded(false);
      toggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1100) setExpanded(false);
  });

  document.addEventListener("klpc-language-change", () => {
    setExpanded(toggle.getAttribute("aria-expanded") === "true");
  });
});
