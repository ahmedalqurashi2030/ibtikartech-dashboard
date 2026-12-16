const dialog = document.querySelector("#service-spotlight");
const entries = JSON.parse(document.querySelector("#spot-data").textContent);
const services = new Map(entries.map((service) => [service.id, service]));
const title = dialog.querySelector("#spot-title");
const body = dialog.querySelector(".spot-body");
const more = dialog.querySelector(".spot-more");
const visual = dialog.querySelector(".spot-visual");
const cta = dialog.querySelector("#spot-cta");
const details = dialog.querySelector("#spot-details");
const ctaLabel = dialog.querySelector("#spot-cta-label");
let trigger;
let stylesReady;
let opening = false;

function prepareDialogStyles() {
  if (!stylesReady) {
    stylesReady = new Promise((resolve, reject) => {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = dialog.dataset.stylesheet;
      stylesheet.addEventListener("load", resolve, { once: true });
      stylesheet.addEventListener("error", () => {
        stylesheet.remove();
        stylesReady = undefined;
        reject(new Error("Service preview stylesheet unavailable"));
      }, { once: true });
      document.head.append(stylesheet);
    });
  }
  return stylesReady;
}

const triggers = document.querySelectorAll("[data-spot]");

for (const link of triggers) {
  link.setAttribute("aria-controls", dialog.id);
  link.setAttribute("aria-haspopup", "dialog");
  link.setAttribute(
    "aria-label",
    "معاينة " + services.get(link.dataset.spot).title,
  );
  // Prepare on interaction intent, without blocking the first page paint.
  for (const eventName of ["pointerenter", "focus"]) {
    link.addEventListener(eventName, () => {
      prepareDialogStyles().catch(() => {});
    }, { once: true });
  }
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    open(link);
  });
  link.closest(".spot-card")?.addEventListener("click", (event) => {
    if (
      event.target.closest("a,button,input,summary") ||
      window.getSelection()?.toString()
    )
      return;
    open(link);
  });
}

async function open(link) {
  const service = services.get(link.dataset.spot);
  if (!service || dialog.open || opening) return;
  opening = true;
  try {
    await prepareDialogStyles();
  } catch {
    // The canonical service detail remains usable if a preview asset fails.
    window.location.assign(link.href);
    return;
  } finally {
    opening = false;
  }
  if (dialog.open) return;
  trigger = link;
  title.textContent = service.title;
  dialog.querySelector("#spot-desc").textContent = service.desc;
  dialog.querySelector(".spot-items").replaceChildren(
    ...service.items.map((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      return item;
    }),
  );
  more.open = false;
  more.querySelector("p").textContent = service.more;
  const image = new Image(service.image.width, service.image.height);
  image.alt = "";
  image.className = "service-image";
  image.src = service.image.src;
  visual.replaceChildren(image);
  details.href = link.href;
  cta.href = link.dataset.requestHref;
  ctaLabel.textContent = link.dataset.requestLabel;
  cta.dataset.analytics = link.dataset.requestEvent;
  cta.dataset.analyticsLabel = service.title;
  cta.dataset.serviceId = service.id;
  dialog.showModal();
  body.scrollTop = 0;
  title.focus({ preventScroll: true });
}

dialog
  .querySelector(".spot-close")
  ?.addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => trigger?.focus({ preventScroll: true }));
dialog.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const stops = Array.from(dialog.querySelectorAll("button, a[href], summary"));
  const first = stops[0],
    last = stops.at(-1);
  if (
    event.shiftKey &&
    (document.activeElement === first || document.activeElement === title)
  ) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});
let pressedBackdrop = false;
dialog.addEventListener("pointerdown", (event) => {
  pressedBackdrop = event.target === dialog;
});
dialog.addEventListener("click", (event) => {
  if (pressedBackdrop && event.target === dialog) dialog.close();
  pressedBackdrop = false;
});
more.addEventListener("toggle", () => {
  more.querySelector("summary span").textContent = more.open
    ? "عرض أقل"
    : "عرض المزيد عن الخدمة";
});
