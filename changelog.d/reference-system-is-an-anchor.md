# ADR 0011: the reference system is an anchor (#210)

Decisions from the #210 grilling on the reference system's role on the Designing ML Systems path and in BANA 7075.

- **[ADR 0011](/docs/adr/0011-reference-system-is-an-anchor.md)** (new): a core lesson's **lesson notebook** demonstrates its concept on its own, and an "In the reference system" part shows the concept in the whole system where that helps. Modify happens in the notebook. Course labs do the hands-on work in the reference system. **One-off demonstrations** cover concepts the reference system can't show. The current system forecasts day-ahead electricity demand (EIA-930 plus Open-Meteo weather, #228), lives in a new course-neutral repository, and is built and tagged in the order of Google's MLOps maturity levels for stage 1's maturity lesson.
- **[ADR 0007](/docs/adr/0007-ml-systems-core-lessons-stop-at-modify.md)** amended: the reference system *should* expose its choices as configuration where labs need it, rather than *must* for every core lesson.
- **Glossary:** **Lesson notebook** and **Reference system** are redefined to match, and **One-off demonstration** is new.
- **Not in the ADR:** the failure scenario for each stage, what runs where, and the system's must-contain list are in #210's closing comment.
