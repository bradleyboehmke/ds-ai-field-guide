// Run to reveal, for lesson widgets on slides (#70; SLIDE_STYLE_GUIDE.md § Widgets).
//
//   ::: {.slide-widget .run-to-reveal}
//   <div class="branch-tracer" ...></div>
//   :::
//
// The widget's inputs and code show, but its answers (True/False marks, what it
// prints, the explanation) stay hidden until the Run button above it is clicked,
// so the room can predict first. Changing any input hides the answers again.
// Which parts count as answers is set per widget in slides/styles.css, under
// `.run-to-reveal.pending`. The widgets themselves are unchanged.
(function () {
  function setUp(wrap) {
    const run = document.createElement("button");
    run.type = "button";
    run.className = "sw-run";
    run.textContent = "Run";
    wrap.before(run);

    const hide = function () { wrap.classList.add("pending"); run.disabled = false; };
    const show = function () { wrap.classList.remove("pending"); run.disabled = true; };
    hide();

    run.addEventListener("click", show);
    wrap.addEventListener("input", hide);
    wrap.addEventListener("change", hide);
    // A widget's own Run button (the call binder's) reveals; any other button is an input.
    wrap.addEventListener("submit", function () { setTimeout(show); });
    wrap.addEventListener("click", function (e) {
      // Picking a row (the branch tracer's values) is a new question too.
      if (e.target.closest("tr[tabindex]")) { hide(); return; }
      const button = e.target.closest("button");
      if (!button) return;
      if (button.classList.contains("cb-go")) setTimeout(show);
      else hide();
    });
  }

  const start = function () { document.querySelectorAll(".slide-widget.run-to-reveal").forEach(setUp); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
