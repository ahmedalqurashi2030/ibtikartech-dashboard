const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let pending = false;
function update() {
  pending = false;
  const y = window.scrollY;
  const header = $(".header").offsetHeight;
  if (!reduce.matches)
    $(".hero-art").style.setProperty("--drift", Math.min(22, y * 0.05) + "px");
  $(".orbit").style.animationPlayState =
    $(".hero").getBoundingClientRect().bottom > header && !reduce.matches
      ? "running"
      : "paused";
  updateCapabilities();
}
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(update);
  }
}
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", schedule);
$(".hero").addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || reduce.matches) return;
  const b = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty(
    "--mx",
    ((e.clientX - b.left) / b.width) * 100 + "%",
  );
  e.currentTarget.style.setProperty(
    "--my",
    ((e.clientY - b.top) / b.height) * 100 + "%",
  );
});
$(".hero").addEventListener("pointerleave", (e) => {
  e.currentTarget.style.removeProperty("--mx");
  e.currentTarget.style.removeProperty("--my");
});
const services = {
  commerce: [
    "التجارة الإلكترونية",
    "إطلاق متاجر وتطوير واجهاتها وتحسين تجربة الشراء.",
    "ecommerce",
  ],
  web: [
    "المواقع والمنصات",
    "مواقع ومنصات متجاوبة تجمع التصميم والتطوير.",
    "websites",
  ],
  design: [
    "التصميم والهوية",
    "هويات وأنظمة بصرية تمنح علامتك حضورًا متسقًا.",
    "brand-content",
  ],
  growth: [
    "التسويق والنمو",
    "قياس الأداء وتحسين الظهور وتجربة التحويل.",
    "growth",
  ],
  systems: [
    "الأنظمة والأتمتة",
    "ربط الأدوات وأتمتة العمليات وتقليل العمل اليدوي.",
    "custom-systems",
  ],
};
function select(selector, b) {
  $$(selector).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
}
const capKeys = Object.keys(services),
  capTrack = $(".cap-track"),
  capPin = $(".cap-pin"),
  capButtons = $$("#cap [data-tab]");
let capIndex = 0,
  capStep = 0,
  capTop = 0,
  capEnabled = false;
function renderService(k, announce = false) {
  const d = services[k],
    i = capKeys.indexOf(k);
  if (i < 0) return;
  capIndex = i;
  select("#cap [data-tab]", capButtons[i]);
  $(".cap-content").setAttribute("aria-live", announce ? "polite" : "off");
  $("#service-title").textContent = d[0];
  $("#service-desc").textContent = d[1];
  $("#service-link").href = "/" + d[2] + "/";
  $(".cap-art").dataset.type = k;
  $(".cap-rail").style.setProperty("--step", i);
  capTrack.style.setProperty("--cap-progress", (i + 1) / capKeys.length);
  $(".cap-scroll-count").textContent = String(i + 1).padStart(2, "0") + " / 05";
  $(".cap-scroll-hint").innerHTML =
    i === capKeys.length - 1
      ? 'تابع لاكتشاف الحلول <span class="cap-scroll-arrow">↓</span>'
      : 'مرّر لاكتشاف المزيد <span class="cap-scroll-arrow">↓</span>';
  $$("#cap [data-art]").forEach((g) => {
    const on = g.dataset.art === k;
    if (on && g.dataset.src) {
      g.srcset = g.dataset.srcset || "";
      g.src = g.dataset.src;
      delete g.dataset.srcset;
      delete g.dataset.src;
    }
    g.classList.toggle("active", on);
    g.setAttribute("aria-hidden", String(!on));
  });
}
function measureCapabilities() {
  const head = $(".header").offsetHeight,
    H = document.documentElement.clientHeight,
    pinH = capPin.offsetHeight;
  const available = H - head - 16;
  capEnabled = pinH <= available;
  capTrack.classList.toggle("is-scroll", capEnabled);
  if (capEnabled) {
    capTop = head + Math.max(8, Math.min(52, (available - pinH) / 2));
    capStep = Math.round(Math.max(145, Math.min(270, H * 0.34)));
    capTrack.style.setProperty("--pin-top", capTop + "px");
    capTrack.style.setProperty("--pin-height", pinH + "px");
    capTrack.style.setProperty("--cap-travel", capStep * capKeys.length + "px");
  }
  schedule();
}
function updateCapabilities() {
  if (!capEnabled) return;
  const travelled = capTop - capTrack.getBoundingClientRect().top;
  const i = Math.max(
    0,
    Math.min(capKeys.length - 1, Math.floor(travelled / capStep)),
  );
  if (i !== capIndex) renderService(capKeys[i]);
}
function chooseCapability(i) {
  if (capEnabled) {
    const start =
      window.scrollY + capTrack.getBoundingClientRect().top - capTop;
    window.scrollTo({
      top: Math.max(0, start + capStep * (i + 0.5)),
      behavior: "instant",
    });
  }
  renderService(capKeys[i], true);
  schedule();
}
capButtons.forEach((b, i) =>
  b.addEventListener("click", () => chooseCapability(i)),
);
const capObserver = new ResizeObserver(measureCapabilities);
capObserver.observe(capPin);
capObserver.observe($(".header"));
addEventListener("resize", measureCapabilities);
measureCapabilities();
$(".cap-rail").addEventListener("keydown", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (!b) return;
  const items = $$("[data-tab]"),
    i = items.indexOf(b);
  let next;
  if (e.key === "ArrowDown") next = (i + 1) % items.length;
  else if (e.key === "ArrowUp") next = (i + items.length - 1) % items.length;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = items.length - 1;
  else return;
  e.preventDefault();
  items[next].focus();
  items[next].click();
});
const journeyButtons = $$(".journey-option button");
journeyButtons.forEach((button) =>
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-expanded") === "true") return;
    const old = journeyButtons.find(
      (b) => b.getAttribute("aria-expanded") === "true",
    );
    const before = button.getBoundingClientRect().top;
    journeyButtons.forEach((b) => {
      const on = b === button;
      b.setAttribute("aria-expanded", String(on));
      b.closest(".journey-item").classList.toggle("is-active", on);
      document.getElementById(b.getAttribute("aria-controls")).hidden = !on;
    });
    const after = button.getBoundingClientRect().top;
    if (old && before - after > 30 && after < $(".header").offsetHeight + 8) {
      window.scrollBy({
        top: after - $(".header").offsetHeight - 12,
        behavior: "instant",
      });
    }
    schedule();
  }),
);
const previewViewport = matchMedia("(max-width: 700px)");
const previewFrame = $("#home-tharaa-device");
const previewSource = previewFrame.querySelector("[data-mobile-source]");
const previewImage = previewFrame.querySelector("img");
const previewButtons = $$("#product [data-device]");
let previewManual = false;
function renderPreview(device) {
  const mobile = device === "mobile";
  previewFrame.dataset.deviceView = device;
  previewFrame.classList.toggle("mobile", mobile);
  previewSource.media = previewManual
    ? (mobile ? "all" : "not all")
    : "(max-width: 700px)";
  previewImage.alt = mobile
    ? "لقطة متجر ثراء التجريبي على الهاتف"
    : "لقطة متجر ثراء التجريبي على الكمبيوتر";
  previewButtons.forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.device === device)),
  );
}
previewButtons.forEach((button) =>
  button.addEventListener("click", () => {
    previewManual = true;
    renderPreview(button.dataset.device);
  }),
);
function syncPreviewViewport() {
  if (!previewManual) renderPreview(previewViewport.matches ? "mobile" : "desktop");
}
previewViewport.addEventListener("change", syncPreviewViewport);
syncPreviewViewport();
update();

// The full page shares a single, layout-aware atmospheric field.
const canvas = $(".experience"),
  ribbons = $(".ribbons");
function paintAtmosphere() {
  const H = canvas.offsetHeight,
    W = canvas.clientWidth;
  if (!H || !W) return;
  const home = $("#home"),
    cap = $("#cap"),
    need = $("#need"),
    product = $("#product"),
    method = $("#method"),
    start = $("#start"),
    footer = $(".footer");
  const base = canvas.getBoundingClientRect().top,
    y = (e) => e.getBoundingClientRect().top - base;
  const mobile = W < 701,
    heroEnd = y(cap),
    warm = y(product) + product.offsetHeight * 0.52,
    foot = y(footer);
  const capHeading = y(cap.querySelector(".cap-heading"));
  const heroFootEnd =
    y(home.querySelector(".hero-foot")) +
    home.querySelector(".hero-foot").offsetHeight;
  const fadeStart = heroFootEnd + 4,
    fadeEnd = capHeading - 12;
  const footerFadeStart =
    y(start.querySelector(".cta")) +
    start.querySelector(".cta").offsetHeight * 0.58;
  const footerFadeEnd = foot;
  // Chromatic bridge from deep navy-violet to soft lavender; keep text on stable tonal zones.
  const stops = [
    [0, "#11132B"],
    [fadeStart - 100, "#211C46"],
    [fadeStart, "#343073"],
    [fadeStart + (fadeEnd - fadeStart) * 0.22, "#52499B"],
    [fadeStart + (fadeEnd - fadeStart) * 0.47, "#9A8CD4"],
    [fadeStart + (fadeEnd - fadeStart) * 0.74, "#D8D1F4"],
    [fadeEnd, "#EAE6FA"],
    [y(need) + need.offsetHeight * 0.35, "#F5F3FC"],
    [warm, "#F5F2F9"],
    [y(method) + method.offsetHeight * 0.3, "#F3F0FA"],
    [footerFadeStart, "#EDE8FA"],
    [footerFadeStart + (footerFadeEnd - footerFadeStart) * 0.25, "#C9BDEB"],
    [footerFadeStart + (footerFadeEnd - footerFadeStart) * 0.52, "#8C75CB"],
    [footerFadeStart + (footerFadeEnd - footerFadeStart) * 0.78, "#42346F"],
    [footerFadeEnd, "#191631"],
    [H, "#15142E"],
  ].sort((a, b) => a[0] - b[0]);
  canvas.style.background = `radial-gradient(ellipse ${W * 0.64}px ${heroEnd * 0.63}px at 86% ${heroEnd * 0.31}px,#7026AC48 0%,#91207818 40%,transparent 78%),radial-gradient(ellipse ${W * 0.78}px ${heroEnd * 0.58}px at 12% ${heroEnd * 0.34}px,#365BB44F,transparent 76%),radial-gradient(ellipse ${W * 0.72}px ${product.offsetHeight * 0.75}px at 26% ${warm}px,#ead8bfaa 0%,#f1e6d76b 40%,transparent 78%),radial-gradient(ellipse ${W * 0.7}px ${(cap.offsetHeight + need.offsetHeight) * 0.58}px at 88% ${y(need)}px,#D5C8F442,transparent 80%),radial-gradient(ellipse ${W * 0.64}px ${method.offsetHeight * 0.8}px at 0% ${y(method) + method.offsetHeight * 0.18}px,#E4DBFA75,transparent 80%),linear-gradient(180deg,${stops.map(([pos, c]) => c + " " + Math.max(0, pos) + "px").join(",")})`;
  canvas.style.setProperty("--hero-height", heroEnd + "px");
  canvas.style.setProperty(
    "--fold-y",
    y(need) + need.offsetHeight * 0.17 + "px",
  );
  ribbons.setAttribute("viewBox", `0 0 ${W} ${H}`);
  // A continuous S-shaped glass contour, not section-sized background panels.
  const a = fadeStart - 30,
    b = capHeading + cap.offsetHeight * 0.43,
    c = y(need) + need.offsetHeight * 0.55,
    d = y(product) + product.offsetHeight * 0.66,
    e = y(method) + method.offsetHeight * 0.56,
    f = footerFadeEnd + 20;
  const L = -W * 0.14,
    R = W * 1.14;
  const curve = `M ${L} ${a} C ${W * 0.13} ${a + 85}, ${W * 0.94} ${b - 155}, ${R} ${b} C ${W * 1.16} ${b + 125}, ${W * 0.2} ${c - 75}, ${L} ${c} C ${-W * 0.16} ${c + 110}, ${W * 0.93} ${d - 110}, ${R} ${d} C ${W * 1.18} ${d + 125}, ${W * 0.12} ${e - 100}, ${L} ${e} C ${-W * 0.12} ${e + 115}, ${W * 0.8} ${f - 90}, ${R} ${f}`;
  const width = mobile ? 34 : 75;
  $("#ribbon-paths").innerHTML =
    `<path d="${curve}" fill="none" stroke="url(#ribbonfill)" stroke-width="${width}" opacity=".26"/><path d="${curve}" fill="none" stroke="url(#ribbonedge)" stroke-width="1.4" opacity=".62" transform="translate(0,${-width * 0.46})"/><path d="${curve}" fill="none" stroke="url(#ribbonedge)" stroke-width=".9" opacity=".36" transform="translate(0,${width * 0.46})"/>`;
}
const ambientObserver = new ResizeObserver(paintAtmosphere);
ambientObserver.observe(canvas);
$$("[data-section]").forEach((el) => ambientObserver.observe(el));
paintAtmosphere();
if (document.fonts) document.fonts.ready.then(paintAtmosphere);
