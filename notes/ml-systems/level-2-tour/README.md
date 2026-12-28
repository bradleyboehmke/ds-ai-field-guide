# Level 2 tour (parked)

Cut from Running the Reference System on 2026-12-28 to keep that lesson an introduction at levels 0 and 1. Reuse it in a later lesson (serving in stage 4, monitoring and people in the loop in stage 7). The widget files beside this note are `level-compare.js/.css` and its test; move them back to `paths/ml-systems/widgets/` and `tests/widgets/` when a lesson embeds it. The numbers were verified against the reference system at commit 5f6b36c.

## Level 2: improving the system safely

You've now seen what level 1 automates: running the system. Every day the pipeline and the daily job do their work without anyone touching them. But think about what happens when the team wants to *change* the system: tighten a validation rule, add a feature, fix a bug in how forecasts are scored. At level 1, someone edits the code, checks it as carefully as they remember to, and puts the new version in place by hand. Each change is a small level 0 moment, with the same risk you saw in the level 0 picture: nothing checks it automatically, and a mistake can quietly reach tomorrow's forecast.

In Google's description of the maturity levels, **level 2** closes that gap by automating changes to the system itself. It rests on two practices from software engineering, which together go by **CI/CD**:

- **Continuous integration (CI):** every proposed change runs through an automated set of tests before it's allowed in. A change that breaks something is caught while it's still a proposal.
- **Continuous delivery (CD):** a change that passes is packaged and put in place automatically, the same way every time, instead of by someone following a checklist.

Level 1 automated running the system; level 2 automates improving it. The payoff is speed with safety: a team can make small changes often, because each one is checked the same way.

The reference system's level 2 is finished, and it's saved under the tag `level-2-ci-cd`, as levels 0 and 1 are under theirs. Switch between the levels below to see what changed. Each step is coloured by who does it, a machine or a person.

```{=html}
<link rel="stylesheet" href="widgets/level-compare.css">
<div class="level-compare"></div>
<script src="widgets/level-compare.js"></script>
```

Two kinds of change stand out. The first is Google's: CI now tests every change to the code, and builds and tries the container the API runs in, before the change goes in. The second is the reference system's own choice, and it may surprise you: level 2 adds *people*. A candidate that passes the gate now waits for a person to approve it, and a forecast that disagrees sharply with the operator's own waits for a person to look at it. Google's definition doesn't ask for either. The system adds them because its forecasts feed decisions about a power grid, and the gate checks only one window of weeks and one measure of error. A person can weigh what it can't, such as the season ahead or news about an operator. Stage 7 comes back to when a person belongs in the loop.

### Tour the level 2 system

You can see level 2 two ways. The quick way needs no setup: open the reference system's [Live system page](https://bradleyboehmke.github.io/grid-demand-forecasting/live/). It's rebuilt after every daily run and gives each part of the running system a health check, healthy, needs a look, or broken, followed by its latest forecasts, errors, drift and retraining. Read the health checks and pick one that needs a look: can you tell from its detail why?

The fuller way is hands-on, in the Codespace you just used. You'll give the system a month of history, train a candidate that has to wait for approval, and then do the two jobs level 2 gives a person.

**What you'll do.** Three steps in the terminal, then a visit to the app, a small website for the people who run the system, with a page for each job:

- **Monitoring:** how each operator's forecasts have done, day by day.
- **Review queue:** forecasts that need a person's look before they're used.
- **Approvals:** candidates that passed the gate and are waiting for a person to approve them.

**Predict before you run.**

1. **The candidate.** You'll retrain with the same change you made in the Modify section, the one that passed the 10% gate there. Will it become champion this time?
2. **The review queue.** A day lands in the queue when the model's forecast and the operator's own forecast differ by more than 15%. Which operator do you expect to find there? [Framing an ML Problem](framing-an-ml-problem.qmd) gives you a strong hint.
3. **The API.** You'll ask the API for ERCOT's forecast at 6 p.m. on 30 November. The daily job already forecast that hour in step 7 above. Will the two numbers match?

Now the steps:

1. **Give the system a month of history.** This replays the daily job over the snapshot's last four weeks, as if it had run every day:

   ```bash
   uv run python -m grid_forecast.batch --since 2026-11-02 --today 2026-11-29
   ```
2. **Train a candidate that waits.** In the file list on the left, open `config`, then `model.yaml`. Change `learning_rate: 0.05` to `learning_rate: 0.1`, the same change as in the Modify section, and save the file (**Ctrl + S**, or **Cmd + S** on a Mac). Then retrain, the way the Monday schedule does at level 2:

   ```bash
   uv run python -m grid_forecast.pipeline --await-approval
   ```
3. **Start everything.** This starts MLflow's page, the API and the app together:

   ```bash
   bash scripts/serve_all.sh
   ```

   Open the **Ports** tab and select the globe icon beside the port labelled Streamlit, which is the app.
4. **Monitoring.** The app opens on this page. Look at each operator's error over the last two weeks beside the naive and operator forecasts, and at the daily chart below it.
5. **Review queue.** Pick the first day in the list and compare the model's and the operator's forecasts hour by hour. Type your name, then choose **Accept the model forecast** or **Override: serve the operator forecast**. Decide before reading on.
6. **The API.** Back in the **Ports** tab, open the port labelled FastAPI, and add `/docs` to the end of the address in your browser. This page lets you try the API by hand. Open **POST /forecast**, select **Try it out**, and then **Execute**: the example request already asks for ERCOT at 6 p.m. on 2026-11-30.
7. **Approvals.** In the app, open the Approvals page. Read the waiting candidate's scores beside the champion's and the gate's reason. Type your name and approve it.
8. When you're done, press **Ctrl + C** in the terminal to stop everything, then stop the Codespace: on [github.com/codespaces](https://github.com/codespaces), open the menu beside it and select **Stop codespace**.

**What you should have seen.**

- **The candidate waited.** The terminal said the gate passed, with the same scores as in the Modify section, and then: "awaiting approval: version 1 stays champion until a person approves version 2". The machine still decides whether a candidate is *allowed* to take over. A person now decides whether it *does*. Once you approved it, the Approvals page named version 2 as champion, approved by you, and added a row to its history. Tomorrow's forecast will use it.
- **PSCO waited in the review queue,** for both days the system hadn't scored yet, with the model's forecast about 22% above PSCO's own. The right call is **Accept**. PSCO's own forecast has run 20% to 29% low since spring 2026, so here the operator is the one that's wrong. The queue can't tell which forecast is wrong, only that they disagree, and that's why a person makes the call. Your decision was saved with your name and the time, and the system scores the model's forecast and the served one, so the Monitoring page can later show whether reviews like yours helped.
- **The API matched the daily job:** about 50,729 MW for ERCOT at 6 p.m., the same as hour 18 in the table the daily job printed. The API builds its features with the same code as training and the daily job, so it can't drift apart from them. If it gave a different number, one of them would be wrong, and nobody could say which.

**Why take this tour?** Because level 2 doesn't take people out of the system. It moves them. At level 0 a person does every step. At level 1 machines run the system and a person reads the reports. At level 2 machines also check every change to the code, and people sit at the two decisions where judgment matters most: which model to trust, and which forecast to send. Each of those decisions leaves a record, with a name and a time, so anyone can later see who decided what. When you design a system of your own, the question isn't only what to automate. It's also where a person should stay in charge, and what they need in front of them to decide well. The Approvals page put the scores, the gate's reason and the history in one place for exactly that reason.

The other half of level 2, tests that run on every change, you'll see for yourself in [Changing the System Through a Pull Request](changing-the-system.qmd): you'll propose a change, watch the automated tests run on it, and merge it only once they pass. Stage 6 builds out that testing in depth.

