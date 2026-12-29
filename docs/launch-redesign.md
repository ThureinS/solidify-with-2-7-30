# Launch of the redesign

The order matters: **database first, then code.** The live version works on the new database; the new version does not work on the old one.

This was played through on a local database on 2026-12-30: the live version kept working while the migration ran and after it, the new version read the old data, and the live version still worked on data that the new one had written. No existing row changed.

## Before
- [x] CI is green on the last commit of `redesign` (`02882ae`, 2026-12-30). Later commits that change only documents do not need a new check here; CI runs again on `main`.
- [x] Thurein has tried a real phone, Safari and VoiceOver (2026-12-30, the demo; signed-in pages come in step 5).

## 1. A copy of the live database (Neon console, project `neon-coquelicot-leaf`)
- [x] On the branch `main`: "Create child branch". Name `before-redesign`, Auto-delete "Never" (Neon sets it to 1 day, and the copy must stay for a week), parent `main`, "Branch data and schema". It is a copy to go back to. Made on 2026-12-30.

## 2. The migration (Thurein, in a terminal)
It adds two empty columns to `items`. The connection string is the **direct** one of the branch **`main`**: Neon console, Connect, branch `main`, pooling off. After step 1 the console may still show `before-redesign`; its string would change the copy and not the live database. It never goes into a chat. The first line asks for it without showing it or saving it in the history of the shell.

```bash
cd ~/Learning/projects/solidify-redesign
read -s "DATABASE_URL_UNPOOLED?Neon direct URL: " && export DATABASE_URL_UNPOOLED
NODE_OPTIONS="--dns-result-order=ipv4first" npx prisma migrate status
NODE_OPTIONS="--dns-result-order=ipv4first" npx prisma migrate deploy
unset DATABASE_URL_UNPOOLED
```

- [x] `status` prints the address of the database. Its `ep-...` name is the one on the page "Computes" of the branch `main`. If it is another one, stop.
- [x] `status` names exactly one migration that is not applied: `20261229160000_add_question_and_undo_state`. If it names another one, stop.
- [x] `deploy` says "All migrations have been successfully applied". Done on 2026-12-30.
- A timeout on the first try is normal: the database was asleep. Run it again.

## 3. The live site still works
- [x] Sign in on the live site, which is still the old version. The notes are there. Done on 2026-12-30.

## 4. The code (Claude, after a yes from Thurein)
- [x] `main` moves to the last commit of `redesign` (a fast-forward, no merge commit) and is pushed. Done on 2026-12-30, 01:57, commit `bf33c26`.
- [x] Both Vercel projects say "Ready". For a minute the new pages can meet the old API. The demo does not need the API; signed-in pages may show an error until both are ready.

## 5. Checks on the live site
- [x] Claude, without an account: the title is Solidify, a sample note can be answered, every page opens directly by its address, `/api/v1/health` answers, no errors in the console, on a desktop and a phone size.
- [x] Thurein, with the own account: sign in, the old notes are there, add a note with a question, answer it, undo, delete it, restore it. Done on 2026-12-30.

## If something is wrong
1. In Vercel, in both projects: Deployments, the last one from before the launch, "Instant Rollback".
2. Leave the database as it is. The old version works with the two new columns.
3. The copy `before-redesign` is only for lost or damaged data. Going back to it also loses everything written since.

## After
- [ ] Delete the Neon branch `before-redesign` after a week without problems, so from 2027-01-06. It does not delete itself.
- [ ] Remove the `git` part from both `vercel.json` files when `redesign` is gone.
- [ ] Picture, video and texts for the portfolio.
