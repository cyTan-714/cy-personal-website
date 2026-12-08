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

## Member privacy: a MUST rule
- Never show a member's email address to anyone but the site's owner and the member themself, and never let anyone else find it out. Visitors and other members must not see it or be able to guess it: not on a page, a share card, an error message, or anything sent to someone else.
- The username is the email (the API's Identity UserName), so this rule covers it too.
- An email may appear only on your own screens (Dashboard, More, the waiting screen, Check your email) and on the owner's Members page. Anywhere that shows another person uses their display name, or "A member" when they have none. Never fall back to their email or the part before the @ (memberName in lib/accounts.ts is for the owner's Members page and your own screens only).
- Never word a sign-up, sign-in or password screen so it tells someone whether an email has an account. The API answers the same either way, and the page must too.
- The display name is public, so its field always says so (auth.displayNameHint). The API turns away names with an @.
- Check this rule in every part that touches accounts, users or anything other people can see. The API's CLAUDE.md has the same rule for responses.

## Code conventions
- ESLint's react-hooks rules: no setState directly in an effect body, only in callbacks (promise handlers, timers, events).
- A component file exports only components; helpers and types go in src/lib.
- A new /dashboard page goes in src/pages/trackerPages.ts and in App.tsx as lazyPage(...), never imported straight into App.tsx: that would pull the whole tracker back into the main download. A new public tracker page goes in publicTrackerPages.ts the same way.
- Every text is a key in src/locales/en.json, with _one/_other plurals. Remove keys that become unused.
- Comments are plain English and say why, not what.
- Match the existing look: the accent-* colours (emerald), slate greys, dark: variants, 44px touch targets.

## Where we are: v2 (the tracker revamp) is finished; v5 (accounts) is under way
- Done: Part 31 (tracker tabs, resume bar, focus mode, More page), Part 32 (start sheet, Up next, History filters), Part 33 (gym logging one set at a time on /dashboard/log/live: LiveExercise, SetStepper, ExerciseList, RestBar, LogHeader) and Part 34 (ProblemLogger on the bouldering page, WhenCard and PastExercise for sessions added afterwards, LogFooter, SessionEnd, the new wrap-up and SavedView with the week line from lib/weekLine.ts). ExerciseCard and PastWhen are now only used by the edit page (SessionEdit), ProblemDialog only for changing a problem.
- Part 35 done too: drag to reorder with useDragReorder and DragGrip (pointer events, no library; the up/down buttons stay) on the workouts list and a workout's exercises, and WeightRuler under KgStepper (60px per kg, snaps to 0.1 kg). Moving rows use the CSS translate property, because the reveal animation holds transform.
- Code split done (branch code-split): the tracker and the public tracker pages download on first use (lazyPage, PageErrorBoundary, PageLoading).
- PR badge done: the API's sessions list and dashboard recent sessions have recordCount (branch pr-badge-api), and SessionRow shows PR on History and Home (branch pr-badge-site).
- What new members see, done (site branch new-members, API branch new-members-api; mockups in the design canvas): empty states on Home, History and Body weight (Part A); new accounts start with no workouts, Push, Pull and Leg day are templates (GET /api/workouts/starters), and tracker_settings has WelcomeDismissedAt and SetUpAt (Part B); the welcome card on Home, /dashboard/setup, and "Start from" on a new workout (Part C). Settings and Setup share WeeklyTargetSetting and RestTimerSetting. That closes v2.
- Member UI on phones done (branch member-ui-update): Home's top tiles in a grid below sm, the Streak rule behind an ⓘ bubble, the website's pages under "The website" on More. Phone-only: desktop stays as it was.
- v5 so far (site branch accounts, API branch accounts-api): Part 36 (API: email confirmation, approval, Members endpoints, the "pending" claim and default policy, IMailer logging emails) and Part 37 (site: "How do you know me?" on SignUp, ResendConfirmation, /confirm-email, WaitingForApproval shown by RequireAuth, /dashboard/members, "Owner privileges" on More with Members and Stats). User.approved from /api/auth/me; only an explicit false means waiting (isApproved).
- Part 38 done: password reset. API: /api/auth/forgot-password and /reset-password (PasswordResetEndpoints, a one-hour PasswordResetTokenProvider, IMemoryCache spacing emails 2 minutes apart, sign-ins rechecked every 5 minutes). Site: "Forgot password?" on SignIn, /forgot-password, /reset-password.
- Part 39 done: real emails (API only). ResendMailer posts to Resend's HTTP API (no package, User-Agent set, 10 s timeout) when Resend:ApiKey is set (Render: Resend__ApiKey), else LogMailer. Resend:From is in appsettings.json; the domain is verified with Cloudflare DNS records on send and resend._domainkey.
- Sign-up is open (Auth__AllowRegistration on Render). On purpose there's no Sign in link in the navbar: JoinTile on the public Tracker page (signed out only) and links between SignIn and SignUp are the way in.
- Upcoming sets done (branch live-upcoming-sets): LiveExercise draws every set in order, the box at its own place (renderBox), later sets as grey dashed rows that can't be tapped, "Set N of M" on the box, and the just-added utility (index.css) on a set "Add a set" made.
- Website content update (branch website-content-update): Part 1 done, the project, About and homepage text in src/content/en matches the tracker as it is now; a project link that starts with / is a page of this site (Link, same tab). Part 2 done: tracker screenshots from a made-up demo account (light and dark WebP in public/images/tracker, ThemedImage shows the one for the theme), PhoneFrame, the 'phones' cover (ProjectCover size banner on the project page; also on Home's Currently building tile, which CY may take back with showCover={false}) and ScreenGallery (coverflow, lib/screenshots.ts). To redo the screenshots: tracker-screens.mjs then capture-screens.mjs in the render harness. Part 3 done: LatelyTrainingTile on Home (below Career; the tracker card spans two rows on md and lg) from GET /api/public/tracker via useLatelyTraining (starts when near the screen, waking note after 4 s, 4 tries 5 s apart on no reply or 502+, 404 means not public, summary cached 10 minutes in sessionStorage) and lib/latelyTraining.ts (type-only import from publicTracker.ts, so no tracker code in the main download). Part 4 done: on ProjectDetail a project with a gallery shows Overview and Tech side by side, then ScreenGallery (no cover banner), then highlights and learned beside role and links; projects without one keep the banner and the old order.
- Member privacy (site branch privacy, API branch privacy-api): Part 40 (API: sign-up answers a taken email the same as a new one and emails the address's owner instead; PUT /api/auth/display-name; DisplayNames.Clean turns away @ and names over 40 characters) and Part 41 (site: "Display name (optional)" with a public hint and autoComplete nickname on SignUp, a line on Check your email about existing accounts, DisplayNameSetting in Settings > Sharing). The MUST rule above came with them.
- Phone testing (branch phone-testing): `npm run dev:phone` (vite --host). From any host but localhost, the dev build calls /api on the dev server (API_URL is '' in lib/api.ts) and Vite's server.proxy passes /api on to VITE_API_URL. No API change; production unchanged.
- v6 under way (API branch community-api, site branch community; mockups in the design canvas, row "v6 · Community"): Part 42 done (API: AppUser.Handle, unique and lower case, Data/Handles.cs, GET /api/auth/handle/check, PUT /api/auth/handle, handle in /api/auth/me; migration AddHandles) and Part 43 done (API: GET /api/u/{handle} and /sessions in MemberPageEndpoints, reusing PublicTrackerEndpoints.LoadPageAsync and LoadOlderAsync; SessionAuthor.Handle on place sessions) and Part 44 done (API: GET /api/feed in FeedEndpoints, approved members, FeedItem = PublicSession + SessionAuthor + isYours; SessionAuthors.LoadAsync shared with place sessions; per-author records via PublicTrackerEndpoints.RecordsForAsync). Part 45 done (API: session_kudos table, migration AddKudos; PUT/DELETE /api/sessions/{id}/kudos in KudosEndpoints; PublicSession.kudosCount and gaveKudos everywhere; kudosFrom on your own feed cards; kudos on GET /api/sessions/{id}). Next: site 46 handle setting and share card link, 47 /u/:handle, 48 feed on Home and /dashboard/feed. Later v3 (runs and hikes: GPX import, privacy zones). v4 is undecided, maybe the site in 中文. Version numbers are names, not the build order.
- The mockups are in a claude.ai design artifact. If you need to see one, ask me for a screenshot.
