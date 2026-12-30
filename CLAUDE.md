# Solidify: rules for the branch `redesign`

- Claude writes all the code on this branch. When the redesign is live, Thurein gets a course made from it. So write simple code with clear names; Thurein must be able to explain it later.
- Explain in Burmese, short messages. Code, commit messages and files are in English.
- Domain words are in `CONTEXT.md`, decisions in `docs/adr/`.
- A date is a calendar date (`YYYY-MM-DD`) and "today" comes from the browser.
- Checks: `npm test` in the root, `npm run test:db` after a change to the API or the database (needs a local Postgres), `npm run lint` and `npm run test:e2e` in `frontend/` (the browser tests; they build first and need a local Postgres).
- `docs/redesign-journal.md` tells the whole process, for Thurein to learn the project again later: the question, what was done, why, what was not chosen, how it was checked, what went wrong, and questions to answer. Add an entry in the same commit as every real change, push, migration or launch step.
- Build pages from the parts in `frontend/src/ui`; do not write a new button, field or sheet in a page. The rules are in `docs/design-system.md`, the parts are on the page `/design-system`. Change both when you change a part.
- The steps of the launch are in `docs/launch-redesign.md`.
- Commit on `redesign` without asking (Thurein, 2026-12-29). Push, merge and deploy only after Thurein's yes. `main` deploys to Vercel on every push.
- The back end moves to TypeScript on the branch `ts-migration`, with its own rules in `AGENTS.md`. Do not touch that branch from here.
