# Does the reference system's stack run in free Colab and Codespaces today?

Research for [issue #206](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/206), which feeds **The reference system's role in the path** (map: [#203](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/203)). The system in question is `uc-bana-7075-reference-system`, a simplified Rossmann forecaster. The question: does its stack (Great Expectations, MLflow, Evidently, FastAPI, Streamlit, LightGBM) install and run, at current versions, in a free Google Colab runtime and in a GitHub Codespace on a GitHub Free account, within the course's budget (full pipeline under 5 minutes, training under 2)? This file reports what works and what the risks are. It does not redesign the system.

Researched 2026-12-10, twelve weeks before the first class (2027-03-01). The session could reach PyPI and GitHub but not Google, GitHub Docs, MLflow or GX documentation sites. So facts come from PyPI metadata, GitHub release pages, the source repositories behind the docs (`github/docs`, `googlecolab/colabtools`, `googlecolab/backend-info`), and the installed packages' own code. A scratch install and smoke test (below) backs the compatibility claims. Nothing was run in a real Colab runtime or Codespace, and the sections say where that matters.

## Answer in brief

- **Installs together on Colab's Python.** Colab runs Python 3.13.18 (since 2026-08-19). The latest versions of all six libraries resolve together on 3.13, and they also resolve against Colab's preinstalled versions with one forced change (cryptography 51.0.0 → 50.0.2, because MLflow caps it below 51). In the scratch venv the whole stack installed and the smoke test passed: train, SHAP, GX checkpoint with Data Docs, MLflow registry, Evidently report, FastAPI, Streamlit.
- **The repo's code trips on three things.** (1) GX: `validate_data.py` is 0.x code; `SimpleCheckpoint` no longer imports on 1.x (REF-05 already plans the port). (2) MLflow: the `./mlruns` file store is refused by default and is in "maintenance mode"; the registry *stages* API still works but warns that it will be removed in a future major release. (3) FastAPI's `@app.on_event` is deprecated but still works.
- **Notebook work in Colab: yes. Server UIs in Colab: not reliably.** Colab's helper for opening a kernel port in a new tab is marked deprecated and broken by browser changes. Only the in-output iframe is supported, and the MLflow server refuses both a proxied `Host` header and iframing unless started with extra flags. Static outputs (GX Data Docs, Evidently HTML) and in-process calls (FastAPI `TestClient`, `mlflow.search_runs`) work without a server.
- **Codespaces on GitHub Free: works, with a budget.** 120 core-hours and 15 GB-month per month, or 60 hours on the default 2-core machine. Verified students get the Pro quota (180 core-hours, 20 GB-month). Idle timeout is 30 minutes by default. Ports forward privately to the codespace's owner. One open risk: the MLflow server's host check may reject the forwarded `*.app.github.dev` host; test this in a real Codespace.
- **One finding outside the reference system:** the course's DataOps material pins `great_expectations==1.3.1`, which requires Python < 3.13 and **will not install on today's Colab**. GX 1.7.0 is the first release that allows 3.13.

## What the reference system uses

Read from the repo at its current state (REF-04 done; REF-05, REF-06, REF-08, ENV-01 still pending):

| Library | Where | API the code uses | Declared in `pyproject.toml` |
|---|---|---|---|
| Great Expectations | `src/data/validate_data.py`, `great_expectations/` and `gx/` | 0.x: `RuntimeBatchRequest`, `SimpleCheckpoint`, `context.get_validator(expectation_suite_name=...)` | `>=0.18.0,<1.0.0` |
| MLflow | `src/utils/mlflow_utils.py`, `src/models/model_registry.py`, `deployment/api/main.py`, `scripts/*.sh` | `mlflow.lightgbm.log_model(model, name="model", registered_model_name=...)` (the 3.x `name=` argument), then the **stages** API: `transition_model_version_stage`, `get_latest_versions(stages=...)`, `models:/name/Production`. Tracking URI `./mlruns` (`config/params.yaml`); `mlflow server` in the launch scripts | `>=2.8.0` |
| Evidently | `src/monitoring/drift_detection.py` | 0.7 API: `Report`, `Dataset.from_pandas`, `DataDefinition`, `evidently.presets.DataDriftPreset`. It discards the return value of `report.run(...)` and computes its own drift summary, so no HTML report is saved. No performance (regression) report is built | `>=0.4.0` |
| FastAPI | `deployment/api/main.py` | `FastAPI`, `CORSMiddleware`, `@app.on_event("startup")` | `>=0.104.0` |
| Streamlit | `deployment/streamlit/` (Home plus 3 pages) | `st.cache_resource`, plotly charts; the Monitoring page imports `src/monitoring` | `>=1.28.0` |
| LightGBM | `src/models/train.py`, `src/models/explain.py` | `lgb.train(params, dataset, num_boost_round=...)`; SHAP `TreeExplainer` | `>=4.0.0` |

## Library by library

Release cadence is from PyPI upload dates of stable releases ([PyPI JSON API](https://pypi.org/pypi/mlflow/json), same pattern for each package).

| Library | Latest stable (date) | Cadence, 2026 | Requires Python | Preinstalled in Colab |
|---|---|---|---|---|
| great-expectations | 1.25.0 (2026-11-12) | 2–3 releases a month | `>=3.10,<3.15` | no |
| mlflow | 3.18.1 (2026-12-09) | minor monthly, patches between | `>=3.10` | no |
| evidently | 0.7.23 (2026-09-11) | slowed: 0.7.21 in March, 0.7.23 in September | `>=3.10` | no |
| fastapi | 0.166.0 (2026-12-09) | several a week | `>=3.11` | 0.165.0 |
| streamlit | 1.68.0 (2026-12-01) | roughly every two weeks | `>=3.11` | no |
| lightgbm | 4.7.0 (2026-07-18) | one or two a year | `>=3.10` | 4.6.0 |
| shap (for `explain.py`) | 0.54.1 (2026-10-16) | every 1–3 months | `>=3.12` | 0.54.1 |

### Great Expectations 1.x

- **Version and Python.** 1.25.0 supports Python 3.10–3.14 ([releases](https://github.com/great-expectations/great_expectations/releases): 1.24.0 notes 3.10–3.14 support). Python 3.13 support only arrived in **1.7.0** (2025-10-09). Every release from 1.3.x to 1.6.0 declares `<3.13` on PyPI ([1.3.1](https://pypi.org/project/great-expectations/1.3.1/), [1.7.0](https://pypi.org/project/great-expectations/1.7.0/)). The course's `DataOps/dataops-requirements.txt` and `youtube-data-pipeline.ipynb` pin `great_expectations==1.3.1`, so that pin fails to install on today's Colab (Python 3.13).
- **What the repo's code hits.** On 1.25.0 `from great_expectations.checkpoint import SimpleCheckpoint` raises `ImportError`. `RuntimeBatchRequest` still imports, but the 1.x flow is different: data source → asset → batch definition → `ExpectationSuite` → `ValidationDefinition` → `Checkpoint`. The 0.x YAML config in `great_expectations/` and `gx/` is not read by 1.x. REF-05 covers this port.
- **Data Docs.** Work in 1.x with a file context. The smoke test ran `get_context(mode="file")`, a two-expectation suite, a `Checkpoint` with `UpdateDataDocsAction`, and wrote `gx/uncommitted/data_docs/local_site/index.html`. Recent Data Docs changes are cosmetic: the "How to Edit This Suite" button was removed in 1.21.0, and 1.24.0 builds docs into the site of the context that owns the checkpoint ([releases](https://github.com/great-expectations/great_expectations/releases)). Data Docs are static HTML, so they can be opened from the Colab file browser or shown inline. They need no server.
- **Churn risk.** Releases change validation behavior in minor versions, for example 1.24.0 changed `ExpectColumnValuesToBeInSet` on SQL. Pin exactly.

### MLflow 3.x

- **Version.** 3.18.1 ([releases](https://github.com/mlflow/mlflow/releases)). It depends on `cryptography>=43,<51`. Colab ships cryptography 51.0.0, so installing MLflow in Colab downgrades it to 50.0.2. That was the only conflict with Colab's preinstalled packages in the resolution test.
- **File store.** Refused by default, and now permanent policy. `MLFLOW_ALLOW_FILE_STORE` is documented in the source as opting out of an error for a backend "in maintenance mode (no further updates)" (`mlflow/environment_variables.py`). Without it, `mlflow.set_tracking_uri("./mlruns")` raises: *"The filesystem tracking backend (e.g., './mlruns') is in maintenance mode … Please migrate to a database backend (e.g., 'sqlite:///mlflow.db')"*. With `MLFLOW_ALLOW_FILE_STORE=true` it still works. The default tracking URI is now `sqlite:///mlflow.db` in the working directory, unless a `./mlruns` folder already exists. A `mlflow migrate-filestore --source <dir> --target sqlite:///mlflow.db` command ships with it. Consequence for the course: the committed model in REF-06 and `config/params.yaml` should use SQLite. A small `mlflow.db` file plus an artifacts folder is easy to commit.
- **Registry stages vs aliases.** On 3.18.1 `transition_model_version_stage`, `get_latest_versions(stages=...)` and `models:/rossmann-model/Production` all still work. They emit `FutureWarning: … deprecated since 2.9.0. Model registry stages will be removed in a future major release` (`mlflow/tracking/client.py`). Aliases (`set_registered_model_alias`, `models:/rossmann-model@champion`) work. Stages should survive all of 3.x. Moving to aliases is optional but removes warnings that non-coders would see in output.
- **UI.** `mlflow server --backend-store-uri sqlite:///…` answered HTTP in about 9 s here. `mlflow ui` still exists. Two security defaults matter for any proxy:
  - **Host check:** with default settings the server returned **403** to a `Host: <name>-5000.app.github.dev` header and to a Colab-style host, and 200 to `localhost`. It allows only localhost and private-IP hosts by default (`mlflow/server/security_utils.py`, `get_default_allowed_hosts`). Starting it with `--allowed-hosts "*.app.github.dev,localhost:*"` made the proxied host return 200.
  - **Framing:** it sends `X-Frame-Options: SAMEORIGIN`, which blocks display inside a Colab output iframe. `--x-frame-options` changes this.

  Whether Codespaces forwards the original `Host` header (and so triggers the 403) was **not tested** in a real Codespace. ENV-01 should check it and, if needed, add `--allowed-hosts` to the launcher.
- **Telemetry and noise.** MLflow 3.18 contacts `config.mlflow-telemetry.io` (seen as a blocked request here). It also prints an "agent hint" line on every CLI call. `MLFLOW_DISABLE_TELEMETRY=true` (or `DO_NOT_TRACK=true`) and `MLFLOW_DISABLE_AGENT_HINT=1` turn these off (`mlflow/environment_variables.py`, `mlflow/telemetry/utils.py`). This fits the "no accounts" rule, since no sign-in is involved, but it is worth silencing for students.
- **Signature warning.** Logging a model whose input example has a pandas `category` column printed *"Failed to infer the model signature … Can not safely convert category to <U0"*. Logging still succeeded. Check whether REF-04's 12 features include a categorical column.

### Evidently

- **Version.** 0.7.23 is the latest. The code comment says 0.7.20, while `pyproject.toml` declares `>=0.4.0`; REF-08 already notes this mismatch. The new API that the code uses (`Report`, `Dataset`, `DataDefinition`, `evidently.presets`) works on 0.7.23. The old API lives under `evidently.legacy`. Release notes ([releases](https://github.com/evidentlyai/evidently/releases)) show 0.7.21 dropping Python 3.9, adding pandas 3 support, and making `Report.run` fail early on empty data. None is marked breaking. The project has not announced a 1.0.
- **Dependencies.** `plotly<6`, plus a server stack (`litestar`, `uvicorn`, `opentelemetry-proto`, `nltk`, `statsmodels`) and `iterative-telemetry`. Colab has plotly 5.24.1, so there is no conflict today. If Colab moves to plotly 6, installing Evidently will downgrade it. Telemetry respects `DO_NOT_TRACK` (`evidently/telemetry.py`).
- **Reports without the hand-rolled summary.** In 0.7, `report.run(...)` *returns* a `Snapshot`. The smoke test called `snapshot.save_html("drift.html")` (about 3.7 MB, self-contained) and `snapshot.dict()`. The dict carries per-column drift results (`DriftedColumnsCount`, `ValueDrift(column=…, method=Wasserstein distance (normed), threshold=0.1)`), so the manual extraction in `_extract_drift_summary_from_metrics` is not needed. A performance report works the same way. `DataDefinition(regression=[Regression(target=…, prediction=…)])` with `RegressionPreset()` ran alongside `DataDriftPreset()` (11 metrics). `Snapshot` has `_repr_html_`, so it renders inline in a notebook. Evidently therefore needs no server in Colab.

### FastAPI (and uvicorn)

- **Version.** 0.166.0 is the latest, and it requires Python ≥ 3.11 ([PyPI](https://pypi.org/project/fastapi/)). Colab preinstalls 0.165.0, plus uvicorn 0.55.0 and starlette 1.10.0. Releases come several times a week, so pin exactly.
- **What the repo's code hits.** `@app.on_event("startup")` still runs on 0.166.0 but emits *"on_event is deprecated, use lifespan dependencies instead"*. That is a warning, not a break.
- **Colab.** A uvicorn server starts in under a second, but its `/docs` page faces the same proxy limits as any UI (see "Viewing UIs from Colab"). For notebook Try Its, `fastapi.testclient.TestClient(app)` calls the API in-process with no server and no port. That worked in the smoke test. `requests.get("http://localhost:8000/...")` from the same notebook also works, because it never leaves the VM.

### Streamlit

- **Version.** 1.68.0 requires Python ≥ 3.11 and now pulls in `starlette`, `uvicorn`, `websockets` and `itsdangerous` ([PyPI](https://pypi.org/project/streamlit/)). It is not preinstalled in Colab, and it installs cleanly next to Colab's packages. `streamlit run --server.headless true` answered HTTP in about 1 s here.
- **Colab.** Streamlit's page talks to the server over a WebSocket. No primary source says Colab's port proxy carries WebSockets. Older forum reports say it did not, and community recipes for Streamlit in Colab use third-party tunnels such as localtunnel or ngrok ([Streamlit forum](https://discuss.streamlit.io/t/how-to-launch-streamlit-app-from-google-colab-notebook/42399)). ngrok needs an account, and an unvetted tunnel breaks the course rule. Treat Streamlit in Colab as **not viable** for students.
- **Codespaces.** Expected to work through port forwarding, but not tested here. Streamlit has `server.enableCORS`, `server.enableXsrfProtection` and `server.baseUrlPath` settings in case the proxy trips them.

### LightGBM (and SHAP)

- **Version.** 4.7.0 (2026-07-18). It sets the minimum Python to 3.10, adds official 3.14 support, deprecates `eval_set` in favor of `eval_X`/`eval_y`, and drops datatable input ([v4.7.0 release](https://github.com/microsoft/LightGBM/releases/tag/v4.7.0)). The repo calls `lgb.train(...)`, which none of this touches. Colab preinstalls 4.6.0, and either works.
- **Speed.** A 200-tree `LGBMRegressor` on 20,000 rows took about 2 s here. SHAP `TreeExplainer` on 200 rows took about 2 s. Both are far inside the 2-minute training budget at the 100-store sample's scale. This was not timed on Colab's 2-vCPU VM.
- **SHAP.** 0.54.1 requires Python ≥ 3.12 and is preinstalled in Colab.

## Colab

- **Python and image.** Colab's published runtime info shows **Ubuntu 24.04.5, Python 3.13.18** ([os-info.txt](https://github.com/googlecolab/backend-info/blob/main/os-info.txt); package list in [pip-freeze.txt](https://github.com/googlecolab/backend-info/blob/main/pip-freeze.txt), updated 2026-12-04). The move to 3.13 was the commit "Upgrade to Python 3.13" on 2026-08-19 ([history](https://github.com/googlecolab/backend-info/commits/main/os-info.txt)). Package updates land every few weeks. A Python 3.14 move before or during the spring term is possible but has no announcement. Colab also lets users pick a past runtime version from the "Change runtime type" dialog. That comes from search results about the [runtime FAQ](https://research.google.com/colaboratory/runtime-version-faq.html), which could not be fetched here.
- **Preinstalled packages that matter.** pandas 2.2.3, numpy 2.4.6, scikit-learn 1.6.1, scipy 1.16.3, plotly 5.24.1, pyarrow 23.0.1, pydantic 2.14.4, matplotlib 3.10.0, cryptography 51.0.0, fastapi 0.165.0, uvicorn 0.55.0, lightgbm 4.6.0, shap 0.54.1. **`google-colab` itself pins `pandas==2.2.3`** ([colabtools setup.py](https://github.com/googlecolab/colabtools/blob/main/setup.py)). If the lockfile pins pandas 3.x, it would upgrade pandas underneath Colab's own package. The unconstrained resolve picked pandas 3.1.2, numpy 2.5.5 and scikit-learn 1.10.0. Constrained to Colab's versions, everything still resolved.
- **Viewing UIs from Colab.** `google.colab.output.serve_kernel_port_as_window` is marked **"DEPRECATED; Browser security updates have broken this feature. Use `serve_kernel_port_as_iframe` instead"**. Its URL is "only valid for the current user while the notebook is open in Colab" ([colabtools `output/_util.py`](https://github.com/googlecolab/colabtools/blob/main/google/colab/output/_util.py)). What that means for each tool:

  | UI | From Colab |
  |---|---|
  | GX Data Docs | Yes. Static HTML: show inline or open from the file browser |
  | Evidently report | Yes. `Snapshot` renders inline; `save_html` for a file |
  | MLflow UI | Only in an output iframe, and only if the server is started with `--allowed-hosts` and `--x-frame-options` set to allow it. Untested in Colab. The same data is available as a DataFrame through `mlflow.search_runs()` and `MlflowClient` |
  | FastAPI | API calls: yes (`TestClient` or `localhost` requests). `/docs` page: iframe only, untested |
  | Streamlit | Not viable (WebSocket through the proxy unconfirmed; tunnels need accounts) |

- **Time.** The scratch install of the full stack (150 packages, about 1 GB) took 7 s with uv on this machine's network, and the whole smoke test ran in 24 s. Colab has most heavy dependencies already, so about 36 new packages arrive. Expect a `pip install` cell of roughly one to two minutes (an estimate, not measured on Colab). That sits inside the 10-minute notebook budget of ENV-02 but eats into the 5-minute full-pipeline budget if the install is counted.

## Codespaces on GitHub Free

All from the source of GitHub's docs ([github/docs](https://github.com/github/docs); rendered pages at docs.github.com):

- **Quota.** Personal accounts on GitHub Free get **120 core-hours of compute and 15 GB-month of storage a month**; Pro gets 180 and 20 ([billing](https://github.com/github/docs/blob/main/content/billing/concepts/product-billing/github-codespaces.md)). Compute is counted in core-hours: a 2-core machine uses 2 per hour, so the Free quota is **60 hours on 2-core** or 30 on 4-core ([included usage](https://github.com/github/docs/blob/main/content/codespaces/troubleshooting/troubleshooting-included-usage.md)). Without a payment method, usage is **blocked** once the quota runs out, until the next billing cycle. Organizations get **no** free quota.
- **Students.** "Verified students get free use of GitHub Codespaces, up to 180 core hours per month", which equals the Pro quota ([education reusable](https://github.com/github/docs/blob/main/data/reusables/education/student-codespaces-benefit.md)). Codespaces opened from GitHub Classroom assignment repositories are billed to the classroom's organization instead ([note](https://github.com/github/docs/blob/main/data/reusables/education/note-on-student-codespaces-usage.md)). That would cost the course money.
- **Storage.** Measured hourly in GB-months. It includes the repository, any data, extensions, prebuilds, and a **custom** dev container image. A container built from the default image plus dev container *features* is not counted ([billing](https://github.com/github/docs/blob/main/content/billing/concepts/product-billing/github-codespaces.md)). The installed stack is about 1 GB. Stopped codespaces are deleted after **30 days** by default ([retention](https://github.com/github/docs/blob/main/content/codespaces/setting-your-user-preferences/configuring-automatic-deletion-of-your-codespaces.md)).
- **Machines.** 2-core and 4-core types are offered to personal accounts ([machine type](https://github.com/github/docs/blob/main/content/codespaces/customizing-your-codespace/changing-the-machine-type-for-your-codespace.md)). RAM and disk per type were not in the fetched pages; from memory, 2-core is 8 GB RAM with 32 GB disk. Unverified.
- **Idle timeout.** 30 minutes by default, settable from 5 to 240 minutes in personal settings ([timeout](https://github.com/github/docs/blob/main/content/codespaces/setting-your-user-preferences/setting-your-timeout-period-for-github-codespaces.md)). An idle codespace stops, and its servers stop with it. Launchers must be rerun after a restart.
- **Port forwarding.** Ports print as `localhost` URLs and forward automatically. `forwardPorts` in `devcontainer.json` can preconfigure them. Visibility is private by default; it can be set to org or public, and an organization policy can restrict that ([ports](https://github.com/github/docs/blob/main/content/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace.md)). Forwarding is HTTP by default; switching a public port to HTTPS makes it private.
- **Budget check.** A 7-week course with, say, four server Try Its of an hour each, plus team project time, fits well inside 60 hours a month, provided students stop codespaces. The risk is a forgotten running codespace: 30 minutes of idle time per session adds up, and so does a codespace left on 4-core.

## Scratch install and smoke test

Run on Python 3.13.18 (same as Colab), in a throwaway venv, outside the reference system repo:

1. `uv pip compile` of `great-expectations==1.25.0 mlflow==3.18.1 evidently==0.7.23 fastapi==0.166.0 uvicorn[standard]==0.56.0 streamlit==1.68.0 lightgbm==4.7.0 shap==0.54.1` (plus pandas, numpy, scikit-learn, pyarrow, pyyaml): **resolves**.
2. The same, constrained to every Colab preinstalled version (from `pip-freeze.txt`) except where unavoidable: **resolves** with only `cryptography` (51.0.0 → 50.0.2), `mako` and `pytz` moving off Colab's versions. Without relaxing cryptography it fails: MLflow needs `<51` while Colab has 51.0.0.
3. Installed that set (150 packages) and ran:

   | Step | Result |
   |---|---|
   | LightGBM 4.7.0 train | OK, 2.1 s |
   | SHAP 0.54.1 `TreeExplainer` | OK, 2.1 s |
   | GX 1.25.0 file context, suite, checkpoint, Data Docs | OK, 3.8 s, `index.html` written |
   | GX 0.x imports | `RuntimeBatchRequest` imports; `SimpleCheckpoint` fails with `ImportError` |
   | MLflow `./mlruns` without env var | **Fails** (maintenance-mode error); OK with `MLFLOW_ALLOW_FILE_STORE=true` |
   | MLflow SQLite: log, register, stages, alias load | OK, 5.8 s; stages emit `FutureWarning` |
   | Evidently 0.7.23 drift report + `save_html` + `dict()` | OK, 3.8 s |
   | FastAPI 0.166.0 `on_event` + `TestClient` | OK, deprecation warning |
   | Streamlit 1.68.0 import, `streamlit run` | OK, serving in about 1 s |
   | `mlflow server` (SQLite) | Serving in about 9 s; 403 for proxied `Host` until `--allowed-hosts` is set |

## Risks, highest first

1. **MLflow UI behind any proxy.** Default host validation returns 403 for non-local hosts, and `X-Frame-Options: SAMEORIGIN` blocks iframes. Codespaces may need `--allowed-hosts`, and Colab would need both flags plus an untested iframe. Verify in a real Codespace during ENV-01.
2. **No server UIs in Colab.** The new-tab helper is deprecated and broken, and Streamlit is not viable. D-21 already sends server Try Its to Codespaces, and this confirms that split. Colab notebooks should use the in-process routes (`TestClient`, `search_runs`, inline reports).
3. **Pins that fight Colab.** Pin pandas to 3.x and the install cell upgrades pandas under `google-colab`, which pins 2.2.3. Do not pin cryptography ≥ 51, since MLflow 3.18 caps it. Colab's image changes every few weeks, so an install cell pinned on 2026-12-10 can meet different preinstalled versions in March.
4. **GX churn.** Minor releases change validation results, so pin exactly. The course's own DataOps pin (1.3.1) does not install on Colab's Python 3.13 and needs at least 1.7.0.
5. **MLflow stages.** They work today but will be removed in some future major release. Aliases are the replacement.
6. **Evidently's pace and `plotly<6`.** The release cadence has slowed (two releases in nine months), and Evidently will hold plotly below 6 if Colab moves.
7. **Codespaces quota.** The quota is ample if students stop or delete codespaces; it is blocked, not billed, when exhausted. Two things would cost money: using Classroom assignment repositories (billed to the organization) and a custom dev container image (adds storage).
8. **Telemetry and log noise.** MLflow, Evidently and Streamlit all phone home unless told not to. This needs no account, but set `MLFLOW_DISABLE_TELEMETRY`, `DO_NOT_TRACK` and `--browser.gatherUsageStats false` so student output stays clean.

## Candidate pins

The set that resolved against Colab and passed the smoke test, for REF-08 to take or adjust. It matches Colab where Colab already has a package, so Colab and Codespaces can install identical versions:

```
great-expectations==1.25.0
mlflow==3.18.1            # pulls cryptography==50.0.2 (Colab has 51.0.0)
evidently==0.7.23
fastapi==0.166.0
uvicorn[standard]==0.56.0
streamlit==1.68.0
lightgbm==4.7.0
shap==0.54.1
pandas==2.2.3             # = Colab; google-colab pins it
numpy==2.4.6              # = Colab
scikit-learn==1.6.1       # = Colab
scipy==1.16.3             # = Colab
plotly==5.24.1            # = Colab; Evidently needs <6
pyarrow==23.0.1           # = Colab
pydantic==2.14.4          # = Colab
```

Python 3.13 for the devcontainer image, to match Colab.

## Fallbacks for server-based activities

If Codespaces turns out unworkable:

- **In-process versions of the same activity in Colab.** `TestClient` for the API, `mlflow.search_runs()` / `MlflowClient` for runs and the registry, inline Evidently and Data Docs HTML. These cover the *inspect* part of a Try It but not the experience of clicking through a running UI.
- **Colab iframe for MLflow.** Possible in principle with `serve_kernel_port_as_iframe` and `mlflow server --allowed-hosts … --x-frame-options …`, but untested, and it loosens security flags the course would then have to explain.
- **Local Dev Containers or `uv`.** Already decided as self-service (D-22).
- **Recorded See It.** Already the documented fallback (D-21).
- **Ruled out by the course constraints:** tunnels that need accounts (ngrok), Hugging Face Spaces or other hosts that need sign-up, and Classroom-billed Codespaces (they cost money). Not checked: mybinder.org's current capacity and whether its proxy serves these UIs.

## Not verified here

- Behavior in a real Colab runtime (install time, iframe proxy, WebSockets) and in a real Codespace (`Host` header forwarding, Streamlit through the forwarder, start time against ENV-01's 5-minute target).
- Codespaces machine RAM and disk, and Colab free-tier RAM and disk: those pages were not reachable.
- The reference system's own `pytest` against these pins. It was not run, to avoid writing coverage output into that repository.
