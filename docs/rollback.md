# Rollback

The branch `backup-before-improvements` records the baseline before the documentation improvements. Fetch the repository and inspect `git log --oneline backup-before-improvements..main` before reverting. Revert only the selected improvement commits, newest first, using `git revert <commit>`; review conflicts and test before pushing. Avoid force-pushing shared history. GitHub contribution attribution is independent of whether a change is later reverted.
