# The reference system is an anchor, not where every lesson's hands-on work happens

ADR 0007 had every ml-systems core lesson run the reference system and modify it, and #207 gave the Thursday lab the same run, observe, explain and modify sequence. Deciding the reference system's role (#210) changed that. Making every lesson's hands-on work happen inside one whole system ties each lesson to that system's setup, its server UIs, and its particular choices. Some concepts also look different from system to system, and one system can't show them all. So a core lesson now has two layers. Its **lesson notebook** demonstrates the lesson's concept on its own, small and self-contained, in Colab by default: one notebook on data ingestion and validation, for example. Then, where it helps the reader, an **"In the reference system"** part shows where and how the reference system does the same thing, with a zoomed view of its architecture diagram. ADR 0007's Modify step happens in the lesson notebook. Hands-on work in the reference system happens in a course's labs, plus an optional "try it in the reference system" step in a lesson. When a concept needs a system the reference system can't be, a lesson uses a **one-off demonstration** instead.

## Considered Options

- **Every lesson runs and modifies the reference system** (ADR 0007 as written): rejected. A path reader would need a Codespace for most lessons, and the reference system would have to expose every lesson's choice as configuration.
- **Lessons stand alone and the reference system is course-only**: rejected. Readers would never see the pieces fit together, which is the point of the path.
- **"In the reference system" in every lesson**: rejected. Lessons like the introduction and problem framing gain nothing from it, so it appears only where it helps.

## The current reference system

The reference system forecasts hourly electricity demand for a day ahead, for about six U.S. grid operators. It uses EIA-930 demand data and Open-Meteo's archived weather forecasts, replacing the Rossmann store-sales system for Spring 2027 (#228, `docs/research/reference-system-data-source.md`). It lives in a new repository named for its problem (`grid-demand-forecasting`), apart from any course. It's built in the order of Google's MLOps maturity levels, which stage 1 introduces, and each level is tagged so the lesson can show the same system at each one:

- **`level-0-manual`**: notebooks, with a person training the model and handing the file to a serving script.
- **`level-1-pipeline`**: an automated pipeline (ingest, validate, train, evaluate, register) that runs on a schedule as new data arrives, with validation, a registry and monitoring.
- **`main`**, at level 2: tests and CI/CD on the pipeline itself, in a container. Retraining produces a candidate on a schedule, but promoting it waits for a person, so stage 5's decision to retrain, investigate or roll back stays a human one.

The original `rossmann-forecasting` repository and its branches drop out of the path. Data source, scope, failure scenarios and what runs where are recorded in #210's closing comment.

## Consequences

- ADR 0007 is amended: the reference system *should* expose its choices as configuration where labs need it, rather than *must* for every core lesson.
- Lesson notebooks and one-off demonstrations live on the path, in `paths/ml-systems/`. They use the reference system's data by default, so the step into the reference system feels familiar.
- One reference system serves path readers and BANA 7075 alike. Anything course-specific (roles, checkpoints, the project) lives in `courses/bana-7075/`. Teams create their project repositories from it as a GitHub template.
- `uc-bana-7075-reference-system` stays untouched as the Rossmann fallback until the go/no-go on 2027-01-15, then is archived.
