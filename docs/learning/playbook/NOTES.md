# Teaching notes

- 2026-12-07: Learner asked for the playbook as an interactive HTML site with **at most 6 lessons**, scenarios grouped. Don't split lessons further without asking.
- Learner declined a clarifying-question dialog and re-ran the request: prefers action over upfront questions. Mission was inferred; confirm it lightly in conversation instead of a questionnaire.
- Workspace lives in `docs/learning/playbook/` (not the repo root) so the agent-skills repo stays clean.
- Grouping: L1 S1–5 · L2 S6–8 · L3 S9, S10, S12 · L4 S11, S13, S14 · L5 S15–17 · L6 S18–20. Reference pages = playbook Part IV; assessment = Part V.
- Components: `assets/style.css`, `assets/course.js` (quiz, decide, score, spaced-review status on index). Progress lives in localStorage `playbook:v1:<page>`.
- Where the playbook and `skills/*/SKILL.md` disagree, lessons follow the SKILL.md (e.g. focused PR body includes Merge Danger).
- No learning records yet: nothing demonstrated. Write one when the learner reports quiz/assessment results or shows understanding in chat.
