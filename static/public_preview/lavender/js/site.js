const header = document.querySelector(".header");
const footer = document.querySelector(".footer");
const progress = header.querySelector(".progress i");
const menu = document.querySelector("#site-menu");
const toggle = header.querySelector(".menu-toggle");

toggle.addEventListener("click", () => {
  if (menu.open) return;
  menu.showModal();
  toggle.setAttribute("aria-expanded", "true");
});
menu
  .querySelector(".menu-close")
  ?.addEventListener("click", () => menu.close());
menu.addEventListener("close", () => {
  toggle.setAttribute("aria-expanded", "false");
  toggle.focus({ preventScroll: true });
});
menu.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  const bounds = menu.getBoundingClientRect();
  if (
    link ||
    (event.target === menu &&
      (event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom))
  ) {
    menu.close();
  }
});

const main = document.querySelector("main");
const page = document.body.dataset.page;
const experience =
  main.querySelector(".experience") ?? main.closest(".experience");
const hero = main.querySelector(
  ".services-hero, .contact-hero, .request-hero, .legal-hero",
);
const closeSection = main.querySelector(".cta");

function updateProgress() {
  const range = document.documentElement.scrollHeight - window.innerHeight;
  const fraction =
    range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
  progress.style.width = 100 * fraction + "%";
}

function updateLayout() {
  document.documentElement.style.setProperty(
    "--head",
    header.offsetHeight + "px",
  );
  if (experience && hero && closeSection && page !== "index") {
    const height = hero.offsetHeight;
    const origin = experience.getBoundingClientRect().top;
    experience.style.setProperty("--hero-height", height + "px");
    experience.style.setProperty(
      "--hero-fade",
      height + Number(document.body.dataset.heroFade) + "px",
    );
    if (page === "tharaa") {
      experience.style.setProperty(
        "--hero-dark-stop",
        Math.max(200, height - 150) + "px",
      );
    }
    if (page === "legal") {
      experience.style.setProperty(
        "--dark-end",
        Math.max(100, height - 150) + "px",
      );
      experience.style.setProperty("--light-start", height + "px");
    }
    experience.style.setProperty(
      "--closing-start",
      Math.round(closeSection.getBoundingClientRect().bottom - origin - 30) +
        "px",
    );
    experience.style.setProperty(
      "--closing-end",
      Math.round(footer.getBoundingClientRect().top - origin) + "px",
    );
  }
  updateProgress();
}

let frame = 0;
window.addEventListener(
  "scroll",
  () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      updateProgress();
    });
  },
  { passive: true },
);
const observer = new ResizeObserver(updateLayout);
observer.observe(header);
observer.observe(main);
if (hero) observer.observe(hero);
updateLayout();
window.IBTIKAR_ANALYTICS?.init();

/* Decorative atmosphere is not critical content: let the visible hero and
   fonts complete first, then restore the same full-quality background. */
function loadAtmosphere() {
  for (const image of document.querySelectorAll("[data-atmosphere-src]")) {
    image.srcset = image.dataset.atmosphereSrcset || "";
    image.src = image.dataset.atmosphereSrc;
    delete image.dataset.atmosphereSrcset;
    delete image.dataset.atmosphereSrc;
  }
}
function afterCriticalLoad() {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(loadAtmosphere, { timeout: 1000 });
  } else {
    requestAnimationFrame(loadAtmosphere);
  }
}
if (document.readyState === "complete") afterCriticalLoad();
else window.addEventListener("load", afterCriticalLoad, { once: true });
