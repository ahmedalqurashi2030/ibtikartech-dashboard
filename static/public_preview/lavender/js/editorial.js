// Progressive enhancement: server-rendered article links work without JavaScript.
const tools = document.querySelector(".article-tools");
const cards = [...document.querySelectorAll(".article-catalog [data-article-card]")];
if (tools && cards.length) {
  const filters = [...tools.querySelectorAll("[data-article-filter]")];
  const search = tools.querySelector("[data-article-search]");
  const status = document.querySelector("[data-article-results]");
  const empty = document.querySelector("[data-article-empty]");
  let category = "all";
  const normalize = value => value.normalize("NFKC").replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآ]/g,"ا").toLowerCase().trim();
  const indexed = cards.map(card => [card, normalize(card.textContent)]);
  function render() {
    const query = normalize(search.value);
    let count = 0;
    indexed.forEach(([card, content]) => {
      card.hidden = (category !== "all" && card.dataset.category !== category) || !query.split(/\s+/).every(word => content.includes(word));
      if (!card.hidden) count++;
    });
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.articleFilter === category)));
    empty.hidden = count !== 0;
    status.textContent = "عدد المقالات المعروضة: " + count;
  }
  filters.forEach(button => button.addEventListener("click", () => { category = button.dataset.articleFilter; render(); }));
  search.addEventListener("input", render);
  empty.querySelector("[data-article-reset]").addEventListener("click", () => { category = "all"; search.value = ""; render(); search.focus(); });
  render();
  tools.removeAttribute("inert");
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
