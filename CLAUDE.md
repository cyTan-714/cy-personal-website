# cy-personal-website: notes for Claude Code

My personal site (React 19, TypeScript, Vite, Tailwind v4, React Router, i18next) with a private exercise tracker under /dashboard. The API is a separate repo, CyPersonalWebsite.Api (ASP.NET Core, .NET 10, EF Core, PostgreSQL).

## Git: hands off
- Never run git commit, push, merge, rebase, reset or tag, and never create, merge or close a pull request. I review the changes, commit, merge and deploy myself in GitHub Desktop.
- Reading is fine: git status, git diff, git log.
- When a part is done, give me a commit message to paste. Leave out Co-Authored-By and Claude-Session lines.

## How we work
- I'm a PHP/Laravel developer learning C#/.NET and React. We build in numbered parts, one at a time, on the branch I name, one commit per part.
- End each part with: what changed, explained with Laravel comparisons; steps for me to check it; the commit message; and a short "try it yourself" exercise.
- Keep the README's Roadmap section current in every part.
- Before calling a part done, run `npx tsc -p tsconfig.app.json --noEmit`, `npm run lint` and `npm run build`, and look at the changed screens at phone width (390px) and desktop, in light and dark.
- Ask before installing, upgrading or removing packages.
- Free tiers only: nothing that can charge me.
- Secrets live in Render or Cloudflare settings, or .NET user secrets. Never put a secret, or the site owner's email, in the repo.
- Design for many members, not just the site's owner (me).
- Keep each file's line endings as they are (CRLF).

## Code conventions
- ESLint's react-hooks rules: no setState directly in an effect body, only in callbacks (promise handlers, timers, events).
- A component file exports only components; helpers and types go in src/lib.
- Every text is a key in src/locales/en.json, with _one/_other plurals. Remove keys that become unused.
- Comments are plain English and say why, not what.
- Match the existing look: the accent-* colours (emerald), slate greys, dark: variants, 44px touch targets.

## Where we are: the UI revamp (branch ui-revamp)
- Done: Part 31 (tracker tabs, resume bar, focus mode, More page), Part 32 (start sheet, Up next, History filters) and Part 33 (gym logging one set at a time on /dashboard/log/live: LiveExercise, SetStepper, ExerciseList, RestBar, LogHeader; ExerciseCard is now only for past sessions and editing).
- Next, Part 34: bouldering, adding a session afterwards, the wrap-up and a saved screen (with the streak line from /api/dashboard after saving). Reuse LogHeader for their top bars and ExerciseList (it already has a summary for past sessions) under the Past screen's open exercise.
- Part 35: drag to reorder (a grip handle with pointer events, no library; keep the up/down buttons) for the workouts list and a workout's exercises, plus a scrolling weight ruler on KgStepper (snaps every 0.1 kg, about 60px per kg; keep −/+ and typing).
- Later, to close v2: a PR badge on History rows (an API part first: records are worked out on the fly, not stored) and mockups for what new members see. Then v3 (runs and hikes), v4 (to be decided), v5 (sign-up approval, password reset, email) and v6 (community feed, /u/handle profiles).
- The mockups are in a claude.ai design artifact. If you need to see one, ask me for a screenshot.
