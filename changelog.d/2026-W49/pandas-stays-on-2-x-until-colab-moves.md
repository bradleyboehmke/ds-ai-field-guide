# pandas stays on 2.x until Colab moves (#25)

Students run lesson code in Colab, which still runs pandas 2.2.3. Moving the site to pandas 3 would make lessons show `str` dtypes and `ChainedAssignmentError` where students see `object` and `SettingWithCopyWarning`. The wrangling and ml paths stay on pandas 2.3.0, and the pandas 3 upgrade (closed PR #84) waits until Colab's default runtime ships pandas 3. MIGRATION_PLAN.md decision 1 and the comments in both `pyproject.toml` files say so.
