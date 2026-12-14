# Classification foundations deck: review fixes (#182)

A review of the stage 3 deck (#239) against #182 and the slide style guide found four places it left the template. This fixes them.

- **Predict Its:** Logistic Regression had three, and the template allows one or two per section. A Line on 0s and 1s becomes a concept slide; its notes still ask the room what goes wrong, as a question rather than a vote. The section keeps Which \$100 Step? and Are Students Riskier?.
- **Ask AI answer slide (Check the Reply):** it now shows the lesson's recorded Claude Sonnet reply, cut to four points, beside the notebook's check cell run for real on the reply's threshold (27 of 69 caught, 25 false alarms, \$44,600). Before, the reply was only in the notes, and the visible code defined a `cost()` function it never called. The hidden checks now share one cost formula (`miss_cost`, `call_cost`, as the lecture notebook names them), and Would More Calls Pay? uses it too.
- **Which \$100 Step?:** the notes name the presets to click: \$1,000 and \$1,100, then \$1,900 and \$2,000.
- **More in Your Readings:** stage 3 has no optional extension lessons, so the callout reads "Want more? Read ahead" and the notes say so, as stages 5 and 6 do.
- **The Plan's alt text** no longer mentions the 8,000 training customers, which the picture doesn't show.
- **Section timing:** [`SLIDE_STYLE_GUIDE.md`](/SLIDE_STYLE_GUIDE.md)'s ML decks section now records stage 3's 25/25/14 split next to stage 2's, and says why.
