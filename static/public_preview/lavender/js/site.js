const header = document.querySelector(".header");
const footer = document.querySelector(".footer");
const menu = document.querySelector("#site-menu");
const toggle = header.querySelector(".menu-toggle");
const mobileNav = document.querySelector(".mobile-nav");
const backTop = document.querySelector("[data-back-to-top]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
backTop?.addEventListener("click", () => {
  document.getElementById("site-top")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "instant" : "smooth" });
});
const menuTriggers = [...document.querySelectorAll('button[aria-controls="site-menu"]')];
let menuOpener = toggle;

for (const trigger of menuTriggers) {
  trigger.addEventListener("click", () => {
    if (menu.open) return;
    menuOpener = trigger;
    menu.showModal();
    for (const control of menuTriggers) control.setAttribute("aria-expanded", "true");
  });
}
menu
  .querySelector(".menu-close")
  ?.addEventListener("click", () => menu.close());
menu.addEventListener("close", () => {
  for (const control of menuTriggers) control.setAttribute("aria-expanded", "false");
  const focusTarget = menuOpener.getClientRects().length ? menuOpener : toggle;
  focusTarget.focus({ preventScroll: true });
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
const visualHero = main.querySelector(
  ".hero, .services-hero, .contact-hero, .request-hero, .legal-hero, .platform-hero, .articles-hero, .article-hero, .notfound, .service-commerce-hero",
);

function updateHeaderSurface() {
  // Preserve the real hero backdrop until its lower fade approaches the header.
  const pastHero = visualHero
    ? visualHero.getBoundingClientRect().bottom <= header.offsetHeight + 120
    : window.scrollY > 0;
  header.classList.toggle("is-past-hero", window.scrollY > 0 && pastHero);
  if (backTop) backTop.hidden = window.scrollY < 380;
}

function updateLayout() {
  const navHeight = mobileNav?.offsetHeight || 0;
  if (navHeight) {
    document.documentElement.style.setProperty("--mobile-nav-measured", navHeight + "px");
  } else {
    document.documentElement.style.removeProperty("--mobile-nav-measured");
  }
  document.documentElement.style.setProperty(
    "--head",
    header.offsetHeight + "px",
  );
  if (experience && hero && closeSection && page !== "index") {
    const height = hero.offsetHeight + header.offsetHeight;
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
  updateHeaderSurface();
}

let frame = 0;
window.addEventListener(
  "scroll",
  () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      updateHeaderSurface();
    });
  },
  { passive: true },
);
const observer = new ResizeObserver(updateLayout);
observer.observe(header);
observer.observe(main);
if (mobileNav) observer.observe(mobileNav);
if (hero) observer.observe(hero);
if (visualHero && visualHero !== hero) observer.observe(visualHero);
window.addEventListener("pageshow", updateLayout);
updateLayout();
window.IBTIKAR_ANALYTICS?.init();
