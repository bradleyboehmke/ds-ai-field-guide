# Grading guides are ignored on every branch

- **`.gitignore`:** a new `grading-guide*` rule ignores a project's Grading guide, and any reference file named for it, wherever it sits. A Grading guide holds rubrics, reference results and scored example answers. It's instructor-only, so it is kept next to the project it grades and never published. That placement comes from ADR 0003 in [brads-canvas-connector](https://github.com/bradleyboehmke/brads-canvas-connector/blob/main/docs/adr/0003-grading-guides-beside-the-project.md).
- **Why on `main`:** until now the rule was an uncommitted edit on one feature branch. On any other branch, a guide such as `courses/bana-4080/churn-project/grading-guide.md` could be committed by accident. With the rule on `main`, every branch protects it.
- **Next:** the Regork churn project's guide gets a section for the final project's modeling-competition question (bradleyboehmke/brads-canvas-connector#19). The rule keeps it local.
