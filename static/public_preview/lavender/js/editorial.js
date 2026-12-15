// Progressive enhancement: all articles remain visible without JavaScript.
const filters = document.querySelector(".article-filters");
const cards = [...document.querySelectorAll("[data-article-card]")];
if (filters && cards.length) {
  filters.hidden = false;
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.className = "article-meta";
  filters.after(status);
  filters.addEventListener("click", event => {
    const button = event.target.closest("[data-article-filter]");
    if (!button) return;
    const category = button.dataset.articleFilter;
    filters.querySelectorAll("[data-article-filter]").forEach(item => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    let count = 0;
    cards.forEach(card => {
      card.hidden = category !== "all" && card.dataset.category !== category;
      if (!card.hidden) count++;
    });
    status.textContent = "عدد المقالات المعروضة: " + count;
  });
}
if (navigator.clipboard?.writeText) {
  document.querySelectorAll("[data-copy-link]").forEach(button => {
    button.hidden = false;
    const wrapper = button.closest(".article-share");
    if (wrapper) wrapper.hidden = false;
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    button.after(status);
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href.split("#")[0]);
        status.textContent = "تم نسخ رابط المقال.";
      } catch {
        status.textContent = "تعذر النسخ. يمكنك نسخ الرابط من شريط العنوان.";
      }
    });
  });
}
