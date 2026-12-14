(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s)),
    reduce = matchMedia("(prefers-reduced-motion:reduce)");
  let category = "all",
    goal = "";
  const items = $$(".service-row"),
    filters = $$("[data-filter]");
  const goalNames = {
    launch: "إطلاق مشروع",
    improve: "تطوير نشاط قائم",
    operate: "تنظيم العمليات",
  };
  function render() {
    let n = 0;
    items.forEach((el) => {
      const on =
        (category === "all" || el.dataset.category === category) &&
        (!goal || el.dataset.goal === goal);
      el.hidden = !on;
      if (on) n++;
    });
    filters.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.filter === category)),
    );
    $("#resultcount").textContent = n + " " + (n === 1 ? "نتيجة" : "نتائج");
    $("#empty").hidden = n !== 0;
    $("#clear").hidden = category === "all" && !goal;
    $("#activegoal").hidden = !goal;
    $("#activegoal").textContent = goal ? "الهدف: " + goalNames[goal] : "";
  }
  function reset() {
    category = "all";
    goal = "";
    render();
  }
  filters.forEach((b) =>
    b.addEventListener("click", () => {
      category = b.dataset.filter;
      goal = "";
      render();
    }),
  );
  $("#clear").addEventListener("click", reset);
  $("#reset").addEventListener("click", reset);
  $$("[data-pick]").forEach((b) =>
    b.addEventListener("click", () => {
      reset();
      goal = b.dataset.pick;
      render();
      $("#catalog").scrollIntoView({
        behavior: reduce.matches ? "instant" : "smooth",
      });
      $("#catalog h2").setAttribute("tabindex", "-1");
      $("#catalog h2").focus({ preventScroll: true });
    }),
  );
  render();
})();
