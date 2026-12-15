# Is there an open, growing data source that would make a better reference system than Rossmann?

Research for [issue #228](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/228), which feeds **The reference system's role on the path and in 7075** ([#210](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/210); map: [#203](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/203)). Rossmann is a static Kaggle snapshot. A source that keeps growing would let the reference system show real ingestion, real drift and real retraining. This file checks candidates against the issue's four hard requirements, scores the ones that pass against Rossmann, and recommends one. It does not redesign the system.

Researched 2026-12-10. Every fetch method below was tried with `curl` from the research session, with no key and no login, on that date. Licenses were read on the publishers' own pages. A timing test trained the current system's LightGBM settings on a real EIA-930 extract (details under that candidate). Nothing was run in Colab.

## Answer in brief

- **Decided 2026-12-10: EIA-930, for Spring 2027.** See **Decision** at the end. The modeling check under **The modeling question, checked hands-on** shifted the comparison: the scores below are from before that check.
- **One candidate passes every hard requirement and beats Rossmann on the reason this issue exists: EIA-930 hourly electricity demand** from the U.S. Energy Information Administration. It is public domain, updated every day (the file fetched on 2026-12-10 ran through the last hour of 2026-12-09), downloadable as plain CSV with no key, and it already contains each utility's own day-ahead forecast, so the system has a real benchmark to beat and a real promotion gate.
- **It beats Rossmann narrowly overall, not clearly.** Weighted, it scores 48 of 55 against Rossmann's 45. It wins on ground truth arriving later and on natural drift. It loses on business relevance (utility operations, not retail) and on how much of the current system carries over (features, validation suites, the API schema and the app's wording all change).
- **The best business fit fails the cadence requirement.** Iowa Liquor Sales (store × product sales, CC BY 4.0, no key) is almost a drop-in for Rossmann and scores 49, but it is published monthly (the 2026 file ran through 2026-11-30 and was last updated 2026-12-05). It is also on a portal that changed in 2026: the old Socrata API no longer answers.
- **Other passing candidates are weaker than Rossmann:** Chicago Food Inspections (classification, 37), Wikipedia pageviews (38), TSA checkpoint volumes (36).
- **Recommendation:** EIA-930 is the only candidate worth switching for, and only if real ingestion and real drift are worth a port about twelve weeks before the 2027-03-01 launch. If they are not, the issue's fallback applies: stay on Rossmann. Details under **Recommendation**.

## Hard requirements

| Candidate | 1. Grows at least weekly | 2. No account or key | 3. License | 4. Fits free Colab |
|---|---|---|---|---|
| **Rossmann (baseline)** | **Fails:** static, 2013-01 to 2015-07 | Kaggle login to download; students use the committed sample | Kaggle rules permit reuse (D-37 in `uc-bana-7075`) | Yes, already sized for it |
| **EIA-930 electricity demand** | Yes: hourly data, refreshed daily | Yes: CSV file URL | Public domain, reuse allowed with a source line | Yes: 375,000 rows trained in 2.5 s on 2 threads (laptop) |
| **Chicago Food Inspections** | Yes: "Updated daily"; latest inspection 2026-12-09 | Yes: Socrata API, unthrottled use needs a free app token but none is required | City terms allow derived use with a disclaimer | Yes: about 320,000 rows in all |
| **Wikipedia pageviews** | Yes: daily | Yes: REST API; a descriptive User-Agent is expected | CC0 | Yes |
| **TSA checkpoint volumes** | Yes: "updated Monday through Friday by 9 a.m." | Yes: HTML table | U.S. government work (not checked on a TSA license page) | Yes: one series |
| **Iowa Liquor Sales** | **Fails:** monthly in practice (not stated on the page) | Yes: CSV/JSON file URL | CC BY 4.0 | Yes after aggregation; raw 2026 file is 495 MB |

## Decision matrix

Scores run 1 (poor) to 5 (strong), against the issue's weighed criteria 5 to 8 plus one added row, **carry-over**, because the issue asks what of `uc-bana-7075-reference-system` survives. Business relevance carries the most weight because the readers are MSBA and MBA students. Maximum 55.

| Criterion | Weight | Rossmann (baseline) | EIA-930 demand | Chicago Food Inspections | Wikipedia pageviews | TSA volumes | Iowa Liquor (fails req. 1) |
|---|---|---|---|---|---|---|---|
| Business relevance | 3 | 5: retailer, stores, promotions, holidays | 4: utility demand planning and energy buying; demand forecasting, not retail | 3: operations and risk for a city regulator, less for a business | 2: attention as a demand proxy at best | 4: airline and airport staffing | 5: store × product sales with cost, price and vendor |
| Ground truth arrives later | 2 | 2: only through packaged holdout batches | 5: actuals next day; the utility's own day-ahead forecast is in the same file as a benchmark | 4: result arrives when the place is inspected, days to months later, and only for places inspected | 5: next day | 5: next weekday | 3: about a month later |
| Failure scenarios | 2 | 4: drift batches exist; other failures easy to add | 5: natural seasonal drift and heat waves; real anomalies; real revisions that make a training-serving skew | 4: label and category changes; selection bias | 4: bot and news spikes | 2: one series, little to validate | 4: returns, store renames, new products |
| Tabular, mostly clean, real mess | 2 | 4: clean with closed stores and missing competition data | 4: tidy CSV; missing hours, zero and negative demand, DST misreports, generation-only areas | 4: tidy rows; free-text violations, odd result values | 3: clean counts, little to validate | 2: two columns | 5: rich columns; negative sales rows, renames |
| Carry-over of the current system | 2 | 5: it is the current system | 4: same shape (entity × time regression with LightGBM); features, suites, API schema and labels change | 2: becomes a classifier; target, metrics, suites, API, app all change | 4: same shape, new features | 3: one series makes LightGBM and per-store views overkill | 5: same shape; stores stay stores |
| **Weighted total (max 55)** | | **45** | **48** | **37** | **38** | **36** | **49** |

Rossmann fails hard requirement 1, which is the point of the issue; it stays in the matrix as the baseline. Iowa also fails it and is shown because it is the closest business fit.

## Shortlisted candidates

### EIA-930 hourly electricity demand (recommended if switching)

- **Source.** U.S. Energy Information Administration, Form EIA-930, the data behind the [Hourly Electric Grid Monitor](https://www.eia.gov/electricity/gridmonitor/). About page: [About the EIA-930 data](https://www.eia.gov/electricity/930-content/about.html).
- **Fetch, no key.** Six-month "balance" files at a stable URL pattern, `https://www.eia.gov/electricity/gridmonitor/sixMonthFiles/EIA930_BALANCE_<YYYY>_<Jan_Jun|Jul_Dec>.csv`. Fetched `..._2026_Jul_Dec.csv` (42.6 MB, `Last-Modified` 2026-12-10 15:42 GMT) and `..._2025_Jul_Dec.csv`; `..._2019_Jan_Jun.csv` and `..._2025_Jan_Jun.csv` answer 200. Flat files go back to 2015-07-01. EIA's JSON API needs a key; the files do not, so the ingestion script should use the files.
- **Cadence and latest record.** Demand is posted about an hour after each hour; the day-ahead forecast for today by 11:00 a.m. Eastern ([About page](https://www.eia.gov/electricity/930-content/about.html)). The file fetched 2026-12-10 ran through hour 24 of 2026-12-09.
- **Content and size.** 60 balancing authorities (BAs: PJM, ERCOT, CAISO, MISO, Duke and so on) × hourly rows: 234,603 rows for 2026-07-01 to 2026-12-09. Columns include `Demand Forecast (MW)`, `Demand (MW)`, EIA's imputed and adjusted demand, net generation by fuel, and interchange.
- **License.** "U.S. government publications are in the public domain"; users may "use and/or distribute any of our data, files, databases"; EIA asks for a source line with date ([Copyrights and reuse](https://www.eia.gov/about/copyrights_reuse.php)). The logo and photographs are excluded, which does not matter here.
- **Target and ground truth.** Next-day hourly (or daily) demand per BA. Actuals arrive within hours and are re-collected at 7:00 a.m. the next day, so first-reported values can change. The BA's own forecast is the obvious benchmark and a ready-made promotion gate: "beat the utility's forecast on the last six weeks."
- **Real mess, checked in the extract.** Of 501,821 hourly rows (2025-07 to 2026-12), 63,170 have no demand (some BAs report generation only) and 220 have zero or negative demand. EIA documents DST misreports, revisions and its own imputation rules; it notes that two BAs' forecasts are not comparable to their demand.
- **Colab fit.** A 15-BA, 3-year hourly sample is roughly 400,000 rows. In the timing test, LightGBM with the current `params.yaml` settings (500 rounds, 31 leaves, `num_threads: 2`) trained on 375,498 hourly rows in 2.5 seconds on a laptop. Free Colab is slower but this is far inside the budget.
- **A first result worth teaching.** With only lagged demand, hour, weekday, month and BA, the model's MAPE over a 42-day holdout was 17.9% against 10.3% for the BAs' own forecasts (all BAs, rows with demand > 0). The naive model loses. Weather features would close much of that gap; [Open-Meteo](https://open-meteo.com/en/terms) serves historical weather with no key under CC BY 4.0, free for non-commercial use (verified by `curl`). Using observed weather for a day-ahead forecast is itself a leakage lesson; Open-Meteo also has a historical-forecast endpoint, which answered but was not examined further.
- **Packaged failure scenarios.** Invalid data: real negative and duplicated DST hours. Failed promotion gate: a candidate that does not beat the BA forecast. API schema mismatch: unchanged in kind. Drift: summer against winter, without injection. Performance degradation: heat waves or cold snaps. Architectural flaw: training on revised demand but serving on first-reported demand, a real training-serving skew.
- **Carry-over.** LightGBM single model, MLflow and the registry, Evidently, FastAPI and Streamlit carry over as code. The feature list, Great Expectations suites (new expectations for hour 1–24, demand range per BA, timestamp continuity), the API request schema (BA and timestamp in place of store and promo), the app's wording, the metric (MAPE in place of RMSPE, close in spirit) and every lesson reference to stores and promotions change.
- **Biggest risk.** Business framing. A grid operator is not a store, and MBA readers may find "megawatts" less familiar than "sales." Second risk: the port lands in the twelve weeks before launch, on top of the GX 1.x and MLflow work already pending ([reference-system-stack.md](reference-system-stack.md)).

### Chicago Food Inspections

- **Source and fetch.** City of Chicago data portal, dataset `4ijn-s7e5`, Socrata API: `https://data.cityofchicago.org/resource/4ijn-s7e5.json?$where=inspection_date>='2026-01-01'&$limit=50000`. No token needed; Socrata throttles requests without an app token (limits not checked).
- **Cadence and latest record.** Metadata: "Updated daily", January 2010 to present. Latest inspection date 2026-12-09; rows updated 2026-12-10. About 200 inspections a week in late 2026.
- **Size.** 319,688 rows in all; 15,340 in 2026.
- **License.** [Data Terms of Use](https://www.chicago.gov/city/en/narr/foia/data_disclaimer.html): data is "as is"; derived applications must carry a set disclaimer; the City "may require a user of this data to terminate any and all display, distribution or other use." No explicit permission to redistribute raw files, but derived use is anticipated.
- **Target and ground truth.** Will an establishment fail its next inspection? The result arrives when the inspection happens. 2026 results: Pass 8,321, Fail 2,780, Pass w/ Conditions 1,858, plus No Entry, Out of Business, Not Ready. The City ran this exact model itself ([Chicago/food-inspections-evaluation](https://github.com/Chicago/food-inspections-evaluation)).
- **Biggest risk.** It turns the system into a classifier, so little of the current work carries over. Labels exist only for places the city chooses to inspect, a selection bias that is a good lesson but a hard first system.

### Wikipedia pageviews

- **Fetch.** Wikimedia REST API, for example `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Costco/daily/20261201/20261209`. Answered with no key and a descriptive User-Agent.
- **Cadence.** Daily; data for 2026-12-09 was available on 2026-12-10.
- **License.** CC0 ([pageview dumps readme](https://dumps.wikimedia.org/other/pageviews/readme.html): "All Analytics datasets are available under the Creative Commons CC0 dedication").
- **Target and ground truth.** Next-day or next-week views per article; actuals the next day.
- **Biggest risk.** Weak business story. Views of brand or product pages are at most a proxy for interest, and there are no business drivers (price, promotion) to model.

### TSA checkpoint volumes

- **Fetch.** HTML table at [tsa.gov/travel/passenger-volumes](https://www.tsa.gov/travel/passenger-volumes) (current year, through 2026-12-09 when fetched), with one page per year back to 2019 (`/travel/passenger-volumes/2019` and so on). Scraping, not an API.
- **Cadence.** "Updated Monday through Friday by 9 a.m."; holiday weeks may lag.
- **License.** Not stated on the page. As a U.S. government work it should be public domain; not confirmed on a TSA policy page.
- **Target and ground truth.** National daily travelers, next weekday.
- **Biggest risk.** One national series of about 2,900 days (2019 on). Too thin for a multi-entity LightGBM model, a validation suite worth teaching, or per-store drift views; the page layout can change and break the scraper.

### Iowa Liquor Sales (near miss)

- **Fetch.** `https://idh-be.iowa.gov/api/v1/datasets/1263/rows.csv` (2026) returns a zip of four CSV parts; `rows.json` likewise. Landing page `https://data.iowa.gov/catalog/dataset/1263`, listed on [data.gov](https://catalog.data.gov/dataset/iowa-liquor-sales-2026), which also lists one dataset per year and a 2012-to-current dataset.
- **Cadence.** Not stated. The 2026 file ran through 2026-11-30 and the listing says last updated 2026-12-05, which fits a monthly release.
- **Size.** 2,243,625 invoice lines for 2026-01-01 to 2026-11-30, 495 MB of CSV; 2,253 stores, 4,957 items, 44 categories; 1,756 rows with negative `sales_dollars`.
- **License.** CC BY 4.0 (data.gov listing). Publisher: Iowa Department of Revenue, Alcohol Operations Bureau.
- **Why it matters.** It is the closest thing to Rossmann that grows: stores, products, prices, vendors, real messy retail data. Weekly sales per store or per store × category would reuse nearly everything.
- **Why it is not shortlisted outright.** It fails hard requirement 1, and the platform moved in 2026: the old Socrata endpoint (`data.iowa.gov/resource/m3tr-qhgy.json`) returns 404 and Socrata's catalog no longer knows the domain. A source that just changed its API is a stability risk for a script students run each term.

## Rejected candidates

| Candidate | Reason |
|---|---|
| Divvy bike share trips (Chicago) | Monthly files (`202611-divvy-tripdata.zip` posted 2026-12-07). Its [license](https://divvybikes.com/data-license-agreement) bars distributing the data "as a stand-alone dataset" and allows termination at any time |
| Citi Bike trips (NYC) | Monthly files (`202611-citibike-tripdata.zip` latest); license not checked |
| CTA daily boardings (Chicago, `6iiy-9s97`) | Latest date 2026-09-30 on 2026-12-10: monthly-plus lag |
| Chicago rideshare trips (`6dvr-xwnh`) | Latest trip 2026-10-31: monthly lag; trip-level, not business-facing |
| NYC restaurant inspections (`43nn-pn8j`) | Passes (latest 2026-12-07) but duplicates Chicago Food Inspections with the same classifier drawback; not examined further |
| FRED series | `fredgraph.csv?id=...` works with no key (Initial Claims ran to 2026-12-05) but the API needs a key, and a handful of national series is too thin for the system |
| EIA API, BLS, Census retail (MARTS) | EIA's API needs a key (its files do not; see EIA-930). BLS and Census retail series are monthly and aggregate. Not fetched |
| NYISO and other grid operators | NYISO's public CSVs answered with no key, but EIA-930 covers NYISO and every other U.S. operator in one file; terms not checked |

## Recommendation

**No candidate clearly beats Rossmann on every criterion. EIA-930 is the only one that beats it where this issue is aimed, and narrowly overall (48 to 45).** It is the one passing source with real business stakes, real ground truth the next day, natural drift, documented real-world mess, and a built-in benchmark forecast that gives the promotion gate and the performance-degradation scenario something honest to compare against. The cost is a less retail-flavored story and a port: new features, new Great Expectations suites, a new API schema and new wording in lessons and the app.

How to decide by 2026-12-20:

- **If real ingestion and real drift are worth the port before 2027-03-01**, move to EIA-930: hourly or daily demand for 10–15 large BAs, a committed three-year snapshot re-cut between terms, and an ingestion script that pulls the current six-month file. Plan weather features from Open-Meteo, or accept that the first model loses to the utilities' own forecasts and make that a lesson.
- **If not**, keep Rossmann, per the issue's fallback. EIA-930 could still appear as a stage 5 side example of live ingestion without replacing the reference system.
- **If the cadence requirement can relax to monthly**, Iowa Liquor Sales is the better business fit and nearly a drop-in, but its 2026 platform change argues for waiting a term to see whether the new endpoint holds.

## The modeling question, checked hands-on

After the survey, both finalists were downloaded and modeled to see what question each would actually pose. Same LightGBM settings as the current system (31 leaves, learning rate 0.05, 500 rounds, 2 threads, seed 7075).

### EIA-930: a clean question

**Question:** each morning, forecast the next 24 hours of demand for each balancing authority, using only data available by then. The answer arrives the next day. The business story is day-ahead planning: how much generation to schedule or buy for tomorrow.

**Data, July 2025 to December 2026:** 60 balancing authorities, 53 reporting demand, about 4,400 hourly rows each per half-year, under 2% missing hours. A few small authorities report zero or negative demand. SRP's demand looks broken: every forecast, its own included, misses by more than 30%.

**Test:** one model pooled across the 20 largest authorities, predicting demand as a ratio to its trailing 7-day mean. Features were hour, weekday, month, demand 48 hours and 168 hours back, and that trailing mean (no weather). It trained on 2025-07 to 2026-09 and was tested on 2026-11-01 to 2026-12-09.

| Forecast | Median MAPE across the 20 authorities |
|---|---|
| Same hour last week | 7.2% |
| LightGBM, no weather | 5.2% |
| The authority's own published day-ahead forecast | 5.5% |

The median hides a split. Well-run authorities forecast far better than a model without weather can: ERCOT 1.1%, Southern Company 1.3%, TVA 2.4%, PJM 3.1%. Some published forecasts are poor or look misreported, and there the simple model wins: PSCO 22%, NEVP 19%, CAISO 9.7%. The survey's "17.9% against 10.3%" averaged small authorities in and made the big ones look beatable. They are not, without weather.

So the system needs **weather features**, which makes it a two-source system. Open-Meteo's [Historical Forecast API](https://open-meteo.com/en/docs/historical-forecast-api) archives past weather *forecasts* from 2022, so a model can train on what was forecast at the time, the same thing it will have when it predicts. *(Corrected 2026-12-15: that archive stitches the first hours of each model run, so it is close to observed weather. The archive that keeps day-ahead forecasts is the [Previous Runs API](https://open-meteo.com/en/docs/previous-runs-api); see **Decision**.)* Its free API is for non-commercial use ([terms](https://open-meteo.com/en/terms)), and the data is CC BY 4.0 ([pricing](https://open-meteo.com/en/pricing)), so a committed snapshot with attribution is allowed. NOAA observations are a public-domain, no-key fallback but have no easy forecast archive.

### Iowa Liquor Sales: a weak signal

**What the data is:** Iowa is a liquor-control state, so each row is a licensed store **ordering from the state**, not a consumer sale. The 2026 file has 2.24 million order lines from 2,253 stores. Orders are lumpy: the median store orders 0.84 times a week.

**Test:** weekly order dollars, trained January to September 2026, tested on October to November 2026, scored by WAPE.

| Target | Last week | Mean of last 4 weeks | LightGBM |
|---|---|---|---|
| Store, for the 832 stores that order in at least 90% of weeks | 49% | 40% | 40% |
| County × category | 47% | 39% | 41% |
| Store × top-10 category, regular series | 88% | 74% | 69% |

At weekly grain the model barely beats a 4-week average, because when a store restocks is mostly noise. Monthly targets would be smoother but slow the ground truth that stage 5 needs. For comparison, the current Rossmann model scores about 16% on daily store sales. Iowa drops out.

## Decision

Decided on 2026-12-10, in [#228](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/228) and the grilling on [#210](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/210):

- **EIA-930 replaces Rossmann, for Spring 2027.** The second data source, its license, and its availability are taught on purpose (stage 2, and stage 8's dependencies), not worked around.
- **Weather comes from Open-Meteo.** The repo commits a weather snapshot with CC BY attribution, and the README says why course use is non-commercial. NOAA is the documented fallback.
- **The model trains on archived weather forecasts**, not observed weather. *Amended 2026-12-15 ([grid-demand-forecasting#1](https://github.com/bradleyboehmke/grid-demand-forecasting/issues/1#issuecomment-7718859574)):* the archive is Open-Meteo's Previous Runs API, using the forecast made 48 hours before each hour (`_previous_day2`), not the Historical Forecast API, whose stitched short-lead values are close to observed weather. `_previous_day1` would, for afternoon and evening target hours, use forecasts issued after the 13:00 ET issue time. The Previous Runs archive is patchy before February 2024, so weather and training rows start 2024-02-01. The stage 8 variant trains on observed weather from the Historical Weather API. A documented variant that trains on observed weather (better offline, worse in production) is stage 8's architectural-flaw scenario. Next-morning revisions to demand are a stage 2 or stage 5 data issue.
- **About six balancing authorities, chosen on purpose:** strong published forecasts (ERCOT, PJM), poor ones (PSCO, NEVP), CAISO between them, and SRP for validation. Each has one weather point, its largest city, named as a simplification. The exact list is settled while building.
- **Prediction:** once a day, for the next 24 hours, using demand at least 48 hours old plus the next day's weather forecast. Each forecast is scored the next day against actual demand and against the authority's own forecast.
- **Go/no-go:** the reference system goes first in the build order. If it doesn't run end to end (ingest, validate, train, register, serve, monitor) by **2027-01-15**, Spring 2027 falls back to Rossmann and EIA-930 moves to the following year. The Rossmann-specific REF-04 and REF-05 work is retired; its patterns (one LightGBM model, Great Expectations 1.x, MLflow on SQLite) carry over, the code does not.

## Not verified here

- Anything in a real Colab runtime. The timing test ran on a 10-core laptop limited to 2 LightGBM threads; Colab will be slower.
- EIA-930's long-term outlook (funding, survey changes). The URL pattern was confirmed for 2019 to 2026 files only.
- Socrata's unauthenticated rate limits for the Chicago portal.
- TSA's license terms on a TSA policy page; Citi Bike's and NYISO's license terms.
- Iowa Liquor Sales' official update schedule; monthly is inferred from the file's last date and the listing's update date.
- Whether Open-Meteo's free tier counts course use as non-commercial in all cases (its terms say free use is for "non-commercial purposes").
