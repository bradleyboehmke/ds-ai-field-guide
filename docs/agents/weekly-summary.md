# The weekly summary job

A scheduled cloud session runs this every Monday at about 05:45 US Eastern. It files last week's change notes and writes that week's summary in `CHANGELOG.md`, then opens a PR that merges itself once the `changelog` check passes. Background: [ADR 0006](../adr/0006-change-notes-and-weekly-summaries.md), and the terms *change note*, *weekly summary* and *week* in `GLOSSARY.md`.

Nobody reads the PR before it merges, so do only what this page says. If any step goes wrong in a way this page doesn't cover, stop, leave things as they are, and say what happened in your final message.

## 1. Stop if an earlier summary is still open

```bash
gh api 'repos/bradleyboehmke/ds-ai-field-guide/pulls?state=open&per_page=100' \
  --jq '.[] | select(.title | startswith("Weekly summary")) | "\(.number) \(.title)"'
```

If this prints anything, stop: report the open PR's number and do nothing else. The owner fixes or merges it, then runs the job again by hand.

## 2. File the finished weeks

Start from the latest `main`, on the branch this session was given:

```bash
git fetch origin main && git checkout -B <your-branch> origin/main
python3 scripts/changelog.py prepare
```

`prepare` moves every change note from a finished week into its week folder (`changelog.d/2026-W50/`) and adds the week's section to `CHANGELOG.md`, with the links in place and a placeholder line where the summary goes. It usually files one week. It files more when an earlier run was missed, and it can add a late note to a week already summarized.

If it prints `Nothing to file`, stop: there's no PR to open this week.

## 3. Write each summary

For each week `prepare` filed, read every change note it lists. Then replace the placeholder line with the summary. When `prepare` added a late note to a week already summarized, revise that week's summary to cover the new note instead.

- **The reader** keeps up with the guide, a co-instructor or TA for example. They want to know what changed for students and teachers, not how it was built.
- **Length:** one to three short paragraphs, under about 250 words. Group the changes by path, course or kind (lessons, Explainers, decks, labs, tooling). Lead with what matters most to a teacher.
- **Cover everything.** Every note's change belongs to a group even if it gets no sentence of its own. Leave out test names, fixture details and file paths unless the change is about them.
- **Say only what the notes say.** Don't add judgments ("a big week"), don't guess at reasons, and don't name issue numbers in the prose; the links carry them.
- **Link** an ADR when the week adds or changes one, with a link from the repo root (`docs/adr/...`), as `CHANGELOG.md` sits there.
- **Plain words,** per `STYLE_GUIDE.md`'s voice: short sentences, no em dashes.
- **Don't touch** the heading, the bullets or the change notes themselves.

Then end each new week's summary with its review-tier line, as its own short paragraph after the prose:

```bash
python3 scripts/changelog.py slips --week 2026-W50
```

It prints one sentence, such as `Review tiers: 10 PRs merged (low 6, mid 4); 1 reverted (mid 1); 0 fixed after merging.` Paste it as printed. It counts the PRs that merged that week per review tier, and the reverts and post-merge fixes that week against the tier of the PR they undid or fixed ([ADR 0012](../adr/0012-review-tiers.md)). The owner reads these counts to decide when a kind of change moves between tiers; don't comment on them in the prose. A week revised for a late note keeps the line it has.

## 4. Check

```bash
python3 scripts/changelog.py check --base origin/main
```

It must print `Changelog OK.` If it doesn't, fix what it names, if the fix is in the summary you wrote. Anything else is a problem in the repo: stop and report it.

## 5. Open the PR and turn on auto-merge

Commit (`Weekly summary: 2026-W50`, with every filed week named), push, and open the PR against `main`:

```bash
gh api repos/bradleyboehmke/ds-ai-field-guide/pulls \
  -f title="Weekly summary: 2026-W50" -f head=<your-branch> -f base=main \
  -f body="Files the change notes of 2026-W50 and writes its summary in CHANGELOG.md (docs/agents/weekly-summary.md). Merges itself once the changelog check passes."
```

The title must start with `Weekly summary`, so step 1 can find the PR next week. Then turn on squash auto-merge:

```bash
gh api -X PUT repos/bradleyboehmke/ds-ai-field-guide/pulls/<number>/ccr/auto_merge -f merge_method=squash
```

Outside a cloud session, use `gh pr merge <number> --auto --squash` instead.

Then end the session. Don't wait for the check or merge the PR yourself: GitHub merges it when `changelog` passes. If the check fails, the PR stays open and next week's run stops at step 1.
