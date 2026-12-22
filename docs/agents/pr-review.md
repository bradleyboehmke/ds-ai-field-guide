# The PR review job

A scheduled cloud session runs this every hour from 7am to 11pm US Eastern. It turns on auto-merge for low-tier PRs, reviews mid- and high-tier PRs against their issue and this repo's style guides, fixes what's clearly wrong, and hands the owner the PRs that need judgement. Background: [ADR 0012](../adr/0012-review-tiers.md), and the terms *review tier* and *post-merge fix* in `GLOSSARY.md`.

The owner doesn't read low- or mid-tier PRs before they merge, so do only what this page says. If a step goes wrong in a way this page doesn't cover, leave that PR as it is, say what happened in your final message, and go on to the next PR.

Throughout, `$REPO` is `bradleyboehmke/ds-ai-field-guide`.

## 0. Start from the latest main, with full history

```bash
git fetch --unshallow origin 2>/dev/null || git fetch origin
git checkout -B <your-branch> origin/main
```

`<your-branch>` is the branch this session was given. The tier script compares each PR with its merge base, which a shallow clone may not have. Don't reset or delete anything else.

## 1. List the open PRs

```bash
gh api "repos/$REPO/pulls?state=open&per_page=100" \
  --jq '.[] | select(.draft | not) | "\(.number)\t\(.head.sha)\t\(.head.ref)\t\([.labels[].name] | join(","))\t\(.title)"'
```

Draft PRs are still being written: leave them alone. Skip PRs whose title starts with `Weekly summary`: that job turns on its own auto-merge (`docs/agents/weekly-summary.md`). Skip PRs from forks (a `head.repo` other than `$REPO`).

Take each remaining PR in turn, oldest first. Work out its tier again and set its label, then use the tier this prints:

```bash
python3 scripts/tier.py pr <number> --apply
```

The **Review tier** workflow sets the label on every push, but not when the owner labels the issue afterwards; this catches that. It never lowers a tier. Never set or change a tier label any other way, except to raise a mid-tier PR to high in step 4.

## 2. Low tier: turn on auto-merge

```bash
gh api -X PUT "repos/$REPO/pulls/<number>/ccr/auto_merge" -f merge_method=squash
```

Outside a cloud session, use `gh pr merge <number> --auto --squash` instead. That's all: no review. GitHub merges the PR once its required checks pass. Leave it alone if auto-merge is already on (`auto_merge` isn't null in the PR's JSON).

**If every check has already passed,** GitHub refuses with HTTP 422, "Pull request is in clean status": there's nothing left for auto-merge to wait for. Then merge it yourself, the one merge this job does, and only when GitHub still reports the PR clean at the commit you checked:

```bash
gh api "repos/$REPO/pulls/<number>" --jq '.mergeable_state, .head.sha'   # must print clean, then <head sha>
gh api -X PUT "repos/$REPO/pulls/<number>/merge" -f merge_method=squash -f sha=<head sha>
```

`clean` means every required check passed and there's no conflict, so this merge has the same evidence auto-merge would have waited for. Passing `sha` makes GitHub refuse if a commit landed since you checked. If the state is anything other than `clean`, or the merge is refused, leave the PR and say why in your final message.

## 3. Mid and high tier: find what needs a review

Each reviewed PR has one review comment, which starts with a hidden marker naming the commit it reviewed:

```text
<!-- pr-review sha=<head sha> -->
```

Find it:

```bash
gh api "repos/$REPO/issues/<number>/comments?per_page=100" \
  --jq '.[] | select(.body | startswith("<!-- pr-review ")) | "\(.id)\t\(.body | split("\n")[0])"'
```

If its SHA is the PR's head SHA, that commit has been reviewed: skip the PR. Otherwise review it, as below. A high-tier PR that has been reviewed and then gets new commits (the owner's, say) is reviewed again.

## 4. Review

### Get the work and its spec

```bash
git fetch origin main <head-ref>
git checkout -B <head-ref> origin/<head-ref>
python3 scripts/word_count.py --check --base origin/main
```

Keep the word-count output: it's part of the standards below. A lesson it reports between 3,000 and 4,500 words passes, but the review should ask whether the extra length earns its place.

The **spec** is the issue the PR body closes (`Closes #12`), or, if it closes none, the issue it's part of (`Part of #3`). Read it and its comments:

```bash
gh api "repos/$REPO/issues/<issue>" --jq '.title, .body'
gh api "repos/$REPO/issues/<issue>/comments?per_page=100" --jq '.[].body'
```

A PR that names no issue has no spec: review against the standards only, and say so in the comment.

### Run the review

Run `/mattpocock-skills:code-review` with:

- **the fixed point:** `git merge-base origin/main HEAD`;
- **the spec:** the issue above, named explicitly, not found from commit messages;
- **the standards:** `STYLE_GUIDE.md`, `SLIDE_STYLE_GUIDE.md` (for decks), the ADRs in `docs/adr/`, `GLOSSARY.md` (its terms and their _Avoid_ lists) and the word-count output;
- **code smells** only for Python in `scripts/` and `tests/` and widget JavaScript (`paths/*/widgets/`), as notes that never block. Lessons, decks and notebooks aren't application code: don't apply the smell baseline to them.

### Sort the findings

Sort every finding into one of three kinds:

- **Fix:** a hard violation of a written rule (a banned word, an em dash, a glossary term used where its entry says _Avoid_, a style-guide rule stated as a rule), or a small piece the spec spells out that's missing (a link the issue lists, a change note, a sentence the issue asks for).
- **Note:** a code smell, or a suggestion the standards don't require. Notes go in the comment and never block.
- **Judgement:** anything else. In particular: scope creep (the PR does what its issue didn't ask), something that looks wrong (a claim, a number, a result that doesn't add up), a question about teaching content (what to teach, in what order, how deep), a missing piece bigger than a small addition, or a fix that would change what a lesson teaches.

### Mid tier

1. **Clean** means no fix findings and no judgement findings remain. Notes are fine.
2. If there are fix findings and no judgement findings, make the fixes in one commit, `Review fixes (#<issue>)`, and push it to the PR's branch. Then review again from the new head. Do at most two rounds of fixes.
3. If the PR is clean, write the comment (step 5) and turn on auto-merge as in step 2, merging it yourself only in step 2's clean-status case.
4. If any judgement finding remains, or fix findings remain after two rounds, or the push is refused, **raise the PR to high tier**: write the comment, saying why it was raised, then

   ```bash
   gh api -X DELETE "repos/$REPO/issues/<number>/labels/tier%3Amid"
   gh api "repos/$REPO/issues/<number>/labels" -f 'labels[]=tier:high'
   ```

   Don't push fixes for judgement findings: list them for the owner.

After the push, the **Review tier** workflow works out the tier again from the new head. If it comes back high (the fixes touched a file that's always high tier, say), treat the PR as high tier: don't turn on auto-merge.

### High tier

1. Make the fix findings' fixes in one commit, `Proposed review fixes (#<issue>)`, and push it to the PR's branch, so the owner sees the original work and exactly what the review changed. If the push is refused, list the fixes in the comment instead.
2. Write the comment (step 5). Don't turn on auto-merge, don't merge, and don't raise or lower anything. The owner reviews and merges by hand.

## 5. The review comment

One comment per PR: edit the existing one if there is one (`gh api -X PATCH "repos/$REPO/issues/comments/<id>" -F body=@comment.md`), otherwise create it (`gh api "repos/$REPO/issues/<number>/comments" -F body=@comment.md`). Its first line is the marker with the head SHA you reviewed last, after any fixes you pushed:

```markdown
<!-- pr-review sha=<head sha> -->
## Review: tier:mid, clean, auto-merge on

**Spec:** #240 (closes). **Rounds:** 1, fixes in 1a2b3c4.

**Fixed:**
- ...

**For the owner:** (high tier, or the reasons this PR was raised)
- ...

**Notes:**
- ...

**Word count:** paths/ml/shap.qmd: 3,420 words of prose (was 3,100), over the 3,000 target.
```

The heading says the tier and the outcome: `clean, auto-merge on`, `raised to tier:high`, or `ready for the owner`. Keep it short: one line per finding, with the file and what's wrong. Leave out empty sections. End with the footer:

```markdown
---
_Generated by [Claude Code](https://claude.ai/code)_
```

## 6. Finish

End the session with a final message that lists what each PR got (auto-merge on, reviewed clean, raised, ready for the owner, skipped and why).

Notify the owner only when a PR needs them: when this run raised a PR to high tier or finished a high-tier review. Then start the final message with `Needs you:` and the PR links, and send a push notification if you have a tool for it. Otherwise start it with `Nothing needs you.` and send none. The owner's queue is every open `tier:high` PR with a review comment.

## Rules for every run

- Only this job pushes to a PR once it's marked ready for review. Authoring agents stop then (`CLAUDE.md`).
- Never lower a tier, and never turn on auto-merge for or merge a high-tier PR. The only merge this job does is step 2's, for a low-tier or clean mid-tier PR whose checks have all passed.
- Never edit a PR's change note into something other than what the PR did, and never edit `CHANGELOG.md`.
- A slip that reaches `main` is fixed by a new PR labelled `post-merge-fix`, whose body says `Post-merge fix for #<the PR it fixes>`, so the weekly summary can count it. Open one only if the owner asks.
