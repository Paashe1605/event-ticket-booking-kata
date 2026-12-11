---
description: Execute one vertical slice using strict Red -> Green -> Refactor TDD with local atomic commits
---

Follow `.agent/rules/craftsperson.md` strictly for the assigned slice:

1. **Scope Check**: Restate the single acceptance criterion for this slice in 2 sentences. Do not touch unrelated files.
2. **RED + Local Commit**:
   - Write the failing test first. Run the test command in the terminal and prove it fails for the right reason.
   - Check `git status --short`, stage only the test file(s), and run a local `git commit` (`test: ...`) with the mandatory two-blank-line `Co-authored-by: Antigravity <antigravity@users.noreply.github.com>` trailer.
3. **GREEN + Local Commit**:
   - Write the minimal production code to pass the test. Run the full test suite and verify 100% green.
   - Check `git status --short`, stage only the modified source file(s), and run a local `git commit` (`feat: ...` or `fix: ...`) with the mandatory `Co-authored-by` trailer.
4. **REFACTOR + Local Commit (if needed)**:
   - Check function length (<= 25 lines), naming clarity, SOLID boundaries, and duplication. Re-run tests and linter.
   - If any refactor changes were made, stage and run a local `git commit` (`refactor: ...`) with the mandatory `Co-authored-by` trailer.
5. **HALT & REPORT (NEVER `git push`)**:
   - Do NOT run `git push` and do NOT start the next slice.
   - Output Test Evidence, Design Rationale (max 3 bullets), Line-by-Line Walkthrough, and the output of `git log -n 3 --stat`.