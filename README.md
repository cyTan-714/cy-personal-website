# cy-personal-website

The frontend of my personal website: **[tancheeyang.com](https://tancheeyang.com)**

I built this site to learn modern .NET by shipping something real. The backend lives in a separate repo: [cy-personal-website-api](https://github.com/cyTan-714/cy-personal-website-api).

## Tech stack

- React + TypeScript, built with Vite
- Tailwind CSS for styling
- React Router for the pages
- Sign-in with an HttpOnly login cookie set by the API
- i18next for interface text (English for now, ready for more languages without a rewrite)
- Hosted on Cloudflare Workers, deployed automatically on every push to `main`
- Split into downloads: the site's own pages load at once, while the tracker (`src/pages/trackerPages.ts`, every `/dashboard` page in one file, so it keeps working offline once open) and the public tracker pages (`publicTrackerPages.ts`) download the first time one opens. If a download is gone after a deploy, the page reloads once to fetch the new one (`src/lib/lazyPage.ts`); offline, or if that didn't help, it says so (`PageErrorBoundary`)
- A service worker in the installed phone app only (`src/sw.ts`, built by vite-plugin-pwa in injectManifest mode): it keeps the app's own files on the phone so the app opens without signal, and shows "New version ready" after a deploy instead of switching mid-workout. Member data is never kept by it, and browser tabs don't get it
- Cloudflare Web Analytics for visitor stats (no cookies)
- My own visitor stats as well: page views and a few clicks sent to the API with `navigator.sendBeacon`, shown on a private `/dashboard/stats` page that only the owner account can open. No cookies; each visit keeps a shortened IP address (the last part becomes 0), deleted after 60 days

## Project layout

| Folder | What's in it |
|---|---|
| `src/pages/` | One component per page |
| `src/components/` | Shared pieces: navbar, footer, cards, buttons, the pop-up `Dialog` |
| `src/components/tracker/` | The exercise tracker's pieces: the exercise picker, an exercise's details, the weight step buttons, the workout chooser, the exercise card for editing a saved session, and the logging screens' parts (the top bar, the exercise you're on live or added afterwards, the − and + for a set's weight and reps, the list of the other exercises, the rest countdown, the When card, the bar at the bottom with Review or Save session, the end of the page with Discard session, and the saved screen); for bouldering, the place chooser and list, the add-a-place and review forms, the problem logger on the page, the dialog for changing a problem and the list of problems; a saved session's row in a list, the who-can-see-it choice, and body weight's number with − and + and its chart |
| `src/components/dashboard/` | The dashboard's tiles: this week, the streak, body weight, the activity grid, the grade pyramid, personal records and recent sessions |
| `src/components/publicTracker/` | The public pages' pieces: the headline numbers, a card for each session (its sets, or its problems as chips), the note that tells signed-in members what they see, and the personal records |
| `src/components/place/` | A place's page: its four numbers, a review, the grades table and the other branches |
| `src/hooks/` | Shared logic, such as calling the API, copying text, or dragging a list into a new order (`useDragReorder`) |
| `src/auth/` | Who is signed in, shared with every page, and the guard for private pages |
| `src/lib/` | The small HTTP client that calls the API, visit tracking (`track.ts`), the tracker's API calls and types (`tracker.ts`), the public pages' (`publicTracker.ts`: the tracker page and a place's sessions), the session you're logging, kept on the device until it's saved (`pendingSession.ts`), the logging screens' helpers (`liveLog.ts`: stepping a set, what comes next, the one-line summaries), the arithmetic of dragging a list (`dragOrder.ts`) and of the body-weight ruler (`weightRuler.ts`), your week in a sentence for Home and the saved screen (`weekLine.ts`), and the share card: what it says (`shareCard.ts`) and drawing it (`drawShareCard.ts`) |
| `src/content/` | The page content (profile, projects, experience), kept separate from the layout |
| `public/images/tracker/` | The tracker screenshots on its project page, a light and a dark WebP of each, made from a demo account with the render harness (not in git) so they can be made again when the screens change |
| `src/locales/` | Short interface labels, one file per language |

## Run it locally

```bash
npm install
npm run dev
```

The Ping buttons call `POST /api/pings` on the API at `VITE_API_URL` (set in `.env.development`). To see them work locally, run the API as well: `dotnet run` in the API repo, with its development database set up as its README explains.

### On a phone

To try your local changes on a real phone on the same Wi-Fi as your computer:

1. Run the API as usual (`dotnet run`), then `npm run dev:phone` here.
2. Vite prints a **Network** address, like `http://192.168.1.23:5173`. Open it on the phone.
3. If the phone can't load it, let Node.js through Windows Firewall on private networks (Windows usually asks the first time).

Opened from another device, the site sends its API calls to the dev server, which passes them on to the API on your computer (the proxy in `vite.config.ts`), so signing in works too. Links in emails the API writes to its console still say `localhost:5173`: swap in the Network address to open one on the phone. This is for development only; the live site is unchanged.

## Signing in

`/sign-in` and the private `/dashboard` aren't in the menu; the Dashboard link appears once I'm signed in, and the tracker's More tab (below) has your account, **Sign out** and, for the owner account only, the visitor stats at `/dashboard/stats`. The owner is the account in the API's `Site:OwnerEmail` setting; anyone else who opens `/dashboard/stats` is sent back to the dashboard, and the API answers 403. The API sets an HttpOnly login cookie, and the site sends it back on each call with `credentials: 'include'`.

- Sign-up at `/sign-up` stays closed unless the API's `Auth:AllowRegistration` setting is `true`, as it is in the API's development settings.
- The cookie only works when the site and the API are on the same site: `localhost`, or `tancheeyang.com` with `api.tancheeyang.com`. Preview links on `workers.dev` can't sign in.
- To try it locally, run the API (`dotnet run`) and this site (`npm run dev`), then create an account at http://localhost:5173/sign-up. On your computer the owner is `test@example.com` (the API's development settings), so sign in with that account to see the visitor stats.

## Public tracker

`/tracker`, in the menu as Tracker, is my training log for anyone to see: the sessions shared in the last 12 months, the streak, the hardest send and the best bench press; a year of activity; the latest sessions, each in full or as a summary, with older ones a page at a time; my personal records and the grade pyramid. Each viewer gets only what a session's visibility allows: visitors the public summaries and public sessions, signed-in members the community ones too, all in full. Signed in, **See it as a visitor** shows the page the way visitors see it. The API decides all of this (`/api/public/tracker`), so the page only shows what it's sent. A session's place links to that place's page (below).

## Place pages

`/places/:slug`, such as `/places/bump-jaya-one`, is a bouldering place's public page: its website and directions, how it's graded, its rating, the sessions shared there by everyone (a page at a time) and its reviews. A place graded in BUMP's dots also gets a table of the grades with Gear Loop's rough V and Font estimates, and a place with other branches lists them. Each session says who logged it, by display name; mine link to `/tracker`, and a member with a handle links to their page. Who sees which sessions follows the same rule as the tracker page (`/api/places/{slug}/sessions`), and **See it as a visitor** works here too. Signed in, you can write a review, or change yours, on the page. Place names on `/tracker` link here, and so does **Place page** on `/dashboard/places`.

## Member pages

`/u/:handle`, such as `/u/aina`, is a member's training log, laid out like `/tracker`: their four numbers, a year of activity, their shared sessions a page at a time, their records and grade pyramid. Only members who chose a handle in **Settings > Sharing** have one. The page shows their display name (or "A member") and their handle, never their email. Who sees which sessions follows the same rule as the tracker page (`/api/u/{handle}`), and **See it as a visitor** works here too. The owner's handle goes to `/tracker`, and an unknown one says so.

Each session on `/tracker`, on a member's page and in the Community has a **Kudos** button for signed-in members: tap to give one, tap again to take it back (`PUT` and `DELETE /api/sessions/{id}/kudos`). The count changes at once and goes back if the API says no. Visitors, and you on your own sessions, see only the count.

## Community

`/dashboard/feed`, linked from Home and More, is everyone's shared sessions, newest first, for approved members (`/api/feed`): each with who it's by (linking to their page), shown the way members see it, with a **Kudos** button. Your own say "You" and who gave them kudos instead, and so does each session's own page in History. Home shows the newest three with **See all**, and More has a Community section with the feed and your own page (`/tracker` for me, `/u/handle` for a member with a handle). Notes, comments and Only me sessions never show. Place pages work the same way: your own sessions say "You" and show only their count, and everyone else's have a Kudos button.

## Exercise tracker

Private pages under `/dashboard`, so they need sign-in and aren't counted in the visitor stats. They use the API's tracker endpoints.

Five tabs move between them: **Home** (`/dashboard`), **History** (`/dashboard/sessions`), **Log**, **Weight** (`/dashboard/weight`) and **More** (`/dashboard/more`). Log opens the start sheet over the page you're on (below). On a phone they're a bar at the bottom of the screen, with Log raised in the middle, and the site's menu shrinks to your name and the theme switch (More links to the site's other pages); from 640px wide they're a row at the top of the page. Every tab keeps its own URL, so Back and links work as before. While a session is in progress on the device, Log becomes **Live** (or **Resume** for one you're adding afterwards) and opens it, and a dark bar on every tracker page shows its title, clock and progress with a **Resume** button. The screens you log a session on (`/dashboard/log/live`, `/past`, `/bouldering` and `/finish`) get the whole screen on a phone: no tabs and no menu (focus mode). The frame is `TrackerLayout`, wrapped around the `/dashboard` routes in `App.tsx`; `src/lib/trackerRoutes.ts` says which page belongs to which tab.

- `/dashboard/more`: the pages that don't need a tab of their own (workouts, places, the body-weight goal, settings), your public tracker page and the visitor stats (for the site's owner), your account with **Sign out**, and the site's pages.

- `/dashboard/workouts`: your workouts in your order. Hold a workout's grip (the six dots) and drag it to a new place, with a mouse, a finger or a pen, or use the up and down arrows (they're also how a keyboard or screen reader moves them). The new order is saved straight away. Every account starts with its own Push, Pull and Leg day.
- `/dashboard/workouts/new` and `/dashboard/workouts/:id`: a workout's name and exercises, which you put in order the same way: drag the grip or use the arrows. **Add exercises** opens a picker with search and muscle-group filters, where you can also add an exercise of your own. Tapping an exercise's name opens its details: your own exercises can change their name, group and equipment, and any exercise can have its own weight step.
- `/dashboard/settings`: your weekly target (how many sessions a week, for the streak), the rest timer, your display name and your handle (your page's address, `/u/handle`: it says whether one is free as you type, and has a Save button), who sees new sessions by default, and the weight steps by equipment. Changes are saved as you make them.

- The start sheet (the Log tab), and `/dashboard/log` for a link or bookmark: **Now** or **Done earlier**, then tap what you did. Your workouts come first, with the one you did longest ago marked **Up next** (one you haven't done yet counts as longest ago; ties go by your order), then the places you've climbed at most recently. **Another workout** and **Another place** open the full lists, where you can also add a place. **Log today's weight instead** goes to the body-weight page. On `/dashboard/log`, a session that isn't saved yet shows first, to continue or discard.
- `/dashboard/log/live`: a gym session as you train, one set at a time. A bar at the top with the clock and **Finish**; its back arrow goes to Home and the session keeps running (the resume bar brings you back). Under it, which exercise you're on, the sets done so far and a segment per exercise that fills as you go. The exercise you're on shows its done sets, then the next set with − and + for its weight (by the exercise's weight step) and reps (tap the number to type one), filled in from last time, and a big **Done**. It warns you when the set will be a **PR**, and a done set says when it beat last time ("+1 rep on last time"). Tap a done set to change it in the same − and +; it stays done (**Untick** if it didn't happen). **Remove this set**, **+ Add a set**, **Add a note** and **Remove exercise** sit under it. When every set is done, **Next** goes to the next exercise with sets left. The other exercises are listed below to jump between, with **+ Add an exercise**. After each set a rest countdown floats at the bottom (no sound) with −15s, +15s and **Skip**; when it's over it says **Go again** and which exercise is next. Only ticked sets are saved.
- `/dashboard/log/past`: a gym session you're adding afterwards. The **When** card comes first: tap the day (Today, Yesterday or one of the last few days, or **Earlier…** for an older one), the start time and, if you remember it, the length, then **Next**, which fills in the sets from the last session before then (a line says from when). After that the card stays open, and changing the day or time counts straight away; a time that doesn't work shows why, and the wrap-up checks it again. One exercise is open at a time as kg × reps fields with **+ Add a set**, **Add a note**, **Remove last set** and **Remove exercise**; the others are listed below with their sets, to jump between, with **+ Add an exercise**. **Review · 9 sets** stays at the bottom. Every set you fill in is saved.
- `/dashboard/log/bouldering`: a bouldering session, live (the top bar has the clock, the place and **Finish**) or added afterwards (the **When** card first, then **Review** at the bottom). Sends, the hardest send and flashes add up at the top. **Log a problem** is right on the page: tap the grade (one row that scrolls, in the place's grade system, with Gear Loop's rough V estimates for BUMP's dots), set the attempts, then **Not yet** or **Sent** (**Flash** on the first go). **+ Hold colour or a note** opens those under it; they fold away once the problem is logged. The problems are listed newest first, with the time for a live session; tap one to change or remove it in a dialog. **Change the place** and **Discard session** are at the end.
- `/dashboard/log/finish`: the wrap-up. The session in a card with when it was and its totals, who can see it (each choice with a line saying what it means, and **Your default** on the one from your settings), a note, then **Save session** at the bottom. Once it's saved: your new records first (one big, or a line each when there are several; for bouldering, a new hardest send like "First 7 dots"), then the session in a card that opens it, your week ("That's 3 sessions this week, so your streak is now 7 weeks.", from `/api/dashboard` after saving, and left out if that call fails), a rating for a place you haven't rated yet, then **Share to Stories** (below) and **Done**.
- `/dashboard/places`: the bouldering places. Rate one (1 to 5 stars and a few words, one review per place), add one that's missing, or change one you added. BUMP Bouldering's three branches are built in. Places are public, and **Place page** opens each one's page.
- `/dashboard`: the Home tab. **Up next** at the top, with **Start** to begin that workout now (hidden while a session is in progress). Then this week against your weekly target (sessions, weight lifted, boulders sent, a dot per day), your streak of weeks that reached the target, body weight against your goal, a year of activity (one square a day, darker for longer sessions; a session without a length gets the lightest one), the grade pyramid of the last 90 days, your latest personal records and your recent sessions (with the same **PR** badge as History). It all comes from one call to `GET /api/dashboard`, plus the body-weight page's data for the small weight chart.
- `/dashboard/weight`: your body weight. One weigh-in a day with − and +, a ruler under the number to scroll (it snaps to every 0.1 kg; with a mouse you drag it), or type it, any day you like; your goal and how far along it you are; the last 12 weeks as dots with a 7-day average line; and your recent weigh-ins to change or delete.
- `/dashboard/weight/goal`: your goal. Gain, lose or keep, a target weight (with the same − and +, ruler and typing) and, if you like, a date. Nothing is suggested: a new goal's target starts at your current weight and you move it yourself.
- `/dashboard/sessions`: the History tab. Every session you've saved, newest first, by month, 20 at a time, with **All**, **Gym** and **Bouldering** to narrow it down (kept in the address as `?type=gym` or `?type=bouldering`, and sent to the API the same way). Each row shows the day, the length or place, who can see it, a **PR** badge when the session set a personal record (the API's `recordCount`; screen readers hear how many), and the weight lifted or the sends.
- `/dashboard/sessions/:id`: one session with its totals, records, sets or problems and note. Change who can see it, add comments (how it felt the next day), share it to Stories, edit it or delete it.
- `/dashboard/sessions/:id/edit`: changing a saved session: its title, when it was, its sets or its place and problems, the note and who can see it. It uses the same exercise cards and problem dialog as logging, and the API works the records out again.
- `/dashboard/sessions/:id/share`: a share card for Instagram Stories, a 1080 × 1920 picture drawn in the browser on a `<canvas>`. It has your photo if you add one (it stays on your device and is never uploaded), your weight that day if you weighed in and choose to show it (with the change since your goal started), the session's totals and records, and your name and link at the bottom. The site's owner gets their `/tracker` link, a member with a handle their page (`/u/handle`), and anyone else the site's address. On a phone, **Share** opens the share sheet to send it to Instagram or any app; **Save image** downloads it. The browser remembers whether you show your weight.

The session you're logging is kept in the browser's `localStorage` until the API has saved it, so closing the page or losing signal doesn't lose it, and there's one at a time. If the free server is asleep, saving keeps trying every few seconds for about two minutes. Each session carries an id made on the phone (`clientId`), so sending it twice saves it once.

Records are worked out the same way as the API: a set that's heavier than your earlier best, or as heavy for more reps. The first time you do an exercise isn't a record. Dumbbell weights are per dumbbell and count twice in the totals.

Who can see a session: **Only me**; **Community**, where signed-in members see everything and it stays off the public site; **Public summary**, where everyone sees the date, time and totals and members see everything; or **Public**, where everyone sees everything. New accounts start at Only me. The API decides who gets what (`SessionAccess.cs`), so the site only offers the choice.

## Roadmap

Where the site is heading. Part numbers are the commits on the way; versions are the big steps.
Version numbers are names, not the order we build in.

**Done: v2, the tracker revamp**
- Done: tabs, the resume bar and focus mode (Part 31); the start sheet, Up next and History's filters (Part 32); gym logging one set at a time (Part 33); bouldering with the logger on the page, adding a session afterwards, the wrap-up and the saved screen with your streak (Part 34); drag to reorder workouts and a workout's exercises, and the body-weight ruler (Part 35).
- Done: a **PR** badge on History's rows and Home's recent sessions. The API counts each session's records (`recordCount`), worked out on the fly since records aren't stored.
- Done: a smaller first download. The tracker and the public tracker pages download when first opened, so the home page loads less than before.
- What new members see, in three parts (mockups in the design canvas):
  - A, done: empty states on Home (Up next, Recent), History and Body weight, with a link to the public tracker as an example of sharing.
  - B, API, done: new accounts start with no workouts (Push, Pull and Leg day become templates), and the welcome card's flags.
  - C, done: the welcome card on Home, a first-time setup page (/dashboard/setup), and "Start from" a template on a new workout. That closes v2.

- Done: phones get a tidier Home (This week across the top, Streak and Body weight side by side) and the website's pages under "The website" on More.

**Done: v5, accounts.** Sign-up that waits for approval, with a "How do you know me?" box; password reset; emails.
- Part 36, API, done: sign-up asks how you know me and emails a link to confirm your address; confirmed accounts wait for my approval and can't see anything members see until then; Members endpoints to approve or reject; unconfirmed accounts are deleted after a week. Emails go to the log for now.
- Part 37, site, done: the "How do you know me?" box, "Check your email", the confirm page, "Waiting for approval", and a Members page under a new "Owner privileges" section on More (with the visitor stats).
- Part 38, done: forgot password. "Forgot password?" on Sign in emails a link that works for an hour and only once; choosing a new password signs you out everywhere else within a few minutes and emails you that it changed.
- Part 39, done: real emails. The API sends them through Resend from no-reply@tancheeyang.com once its key is set, and keeps writing them to the console when it isn't.
- Sign-up is open. The way in stays low-key: no Sign in in the navbar, but signed-out visitors see "Log your own training" at the end of the public Tracker page, and Sign in and Sign up link to each other.
- Done: live gym logging shows a row for every set. Sets still to come are greyed out, the box says "Set 2 of 4", and a set you add glows for a moment, so you can see how many are left.
- Website content update, in two parts: Part 1, done, brings the Projects, About and homepage text up to what the tracker does now (the Exercise tracker and This website cards and pages, a link from the tracker's page to the public Tracker page). Part 2, done, shows signed-out visitors the inside of the tracker: phones fanned out on its card (Home's "Currently building" tile included) and at the top of its page, and a 3D gallery of five screens to swipe through on /projects/exercise-tracker. The screenshots come from a made-up demo account, in light and dark, and follow the site theme. Part 3, done: a "Lately in training" tile on the homepage under Career, live from the public tracker (my streak, this week, the last 12 weeks and the last session I shared). It loads once it nears the screen, says when the free server is waking up, tries again by itself and offers Try again. Part 4, done: the tracker's page puts Overview and Tech side by side first, then the screenshot gallery in place of the phone banner, then What it does, What I learned and the links.
- Member privacy, in two parts. Part 40, API: signing up with an email that already has an account looks exactly like a new sign-up, and the address's owner gets an email instead, so nobody can use sign-up to find out who has an account; members can change or clear their display name, which can't contain @. Part 41, site: the sign-up form says the display name is shown to everyone (and never the email), and Settings > Sharing lets members change it. A member's email is never shown to anyone but me and them: that's now a must rule in both repos.

**Done: v6, community.** A feed of members' sessions, and profiles at `/u/handle` (mockups in the design canvas, branches community-api and community).
- Part 42, API, done: handles. A member can choose one (3 to 20 letters, numbers and `_`, never the start of their email); no handle, no page.
- Part 43, API, done: member pages. `/api/u/{handle}` is the tracker page's numbers and sessions for any member with a handle, with their name on top, and place pages say each author's handle.
- Part 44, API, done: the feed. `/api/feed` gives approved members everyone's shared sessions, newest first, each with who it's by, a page at a time.
- Part 45, API, done: kudos, one per member per session. Every shared session says how many it has and whether you gave one, and your own say who gave them.
- Part 46, site, done: the handle in Settings > Sharing (it says whether a handle is free as you type), and share cards link to your page.
- Part 47, site, done: member pages at `/u/handle`, with a Kudos button on each session there and on `/tracker`, and place pages link members' names to their pages.
- Part 48, site, done: the Community page at `/dashboard/feed`, the newest three on Home, a Community section on More, and kudos on place pages. v6 is finished and live.
- Part 49, site, done (branch session-kudos): your own session's page (`/dashboard/sessions/:id`) lists who gave it kudos, by name, linking to their page when they have a handle. An Only me session says why it has none.
- Part 50, API, done (branch place-kudos-api): place sessions say `isYours`, true only on your own, so place pages can show "You" and give a Kudos button on everyone else's.
- Part 51, site, done (branch place-kudos): place pages use `isYours`. Your own sessions there say "You", and every other session gets a Kudos button, members without a handle included.

**Done: avatars.** Members choose a picture instead of their initials (plan and mockups in the design canvas, row "Avatars"; branches avatars-api and avatars).
- Part 52, API, done: your picture is a key from a fixed list, 12 sport icons or your initials, on one of 6 colours (`PUT /api/auth/avatar`). Every place that shows a person says their `avatar`: the feed, place pages, reviews, kudos, member pages and the owner's Members list. No choice means your initials on green, as before.
- Part 53, site, done: choose your picture in Settings > Sharing, or tap it on More for the same choices in a sheet. The picture shows wherever the initials circle was (Community, Home, who gave kudos, member pages, place reviews) and, small, next to names on place pages. More and reviews now draw initials the same way as everywhere else.
- Part 54, API, done: photo uploads. A member can upload a small photo (WebP, JPEG or PNG, up to 150 KB) as their picture, switch to an icon and back, or remove it; I can remove anyone's from Members. Photos are kept in the database, each at a random address that's cached for a year and says nothing about the account.
- Part 55, site, done: upload a photo as your picture, from Settings > Sharing or the sheet on More. You fit it in a circle (drag, pinch, scroll or the slider), the browser cuts it to a small 256px square, and it shows wherever your picture does. Your photo stays as a choice when you switch to an icon, until you remove it.
- Part 56, site, done (branch runs-hikes-content): my Members page shows everyone's picture, and a member who uploaded a photo gets a Remove photo button under their name. It asks first, then their picture goes back to their initials, with no email.

**Done: first-time tour.** New members get a short tour of what the tracker does (mockups in the design canvas, row "First-time tour"; branch tracker-tour). Site only: nothing new in the API.
- Part 57, done: the first time a new member opens Home, a sheet rises from the bottom (a window in the middle on a computer). It asks what you train (gym, bouldering or both), then shows a card for each thing the tracker does: gym logging set by set, bouldering in two taps, logging live or adding a session later, your progress, sharing, and Settings. It ends on "Set up my week". Skip, Esc or any way out counts as seen, and this browser remembers it. It only shows next to the welcome card, so it never shows once you've logged a session.
- Part 58, done: "Take the tour" on the welcome card and on More opens the tour again, for anyone, existing members too. On a phone you can swipe between cards: the card follows your finger, slides off when you let go far or fast enough (left for the next, right for the one before) and springs back when you don't. At the first and last card it only gives a little. With less motion asked for, the card stays still and simply changes.

**Done: the tracker as a phone app.** Members can add the tracker to their phone's Home Screen and open it full screen like an app, on iPhone and Android, free and with nothing to download from a store (mockups in the design canvas, row "Phone app"; branch pwa). Site only: nothing new in the API.
- Part 59, done: installable. The app is called Tracker, has a dumbbell icon and always opens on Home, whichever page you added it from. The phone's status bar follows light and dark. Home, History and Community load again when you come back to the app after a minute away, and the site's own pages (a member's page, a place page) get a Back button inside the app, which has no browser Back button. In a browser tab nothing looks different.
- Part 60, done: "Install the app" on More, for approved members on an iPhone or Android phone (not on a computer, and not once it's installed). It opens "Before you install" first: an honest list of what the app can and can't do on that phone (sign in once on iPhone, links open in the browser, no notifications yet, needs internet...). "Got it, show me how" then shows the steps: Share, then Add to Home Screen on iPhone (the name it suggests is Tracker), or an Install button on Android. Chrome's own install bar is kept back so visitors never see it. The confirm-email and reset-password pages remind phone users to go back to the app and sign in there.

**Now: the phone app, Step 2** (opening offline and notifications; plan in the project's pwa/step2-plan.md, mockups in the design canvas, row "Phone app, Step 2"; branches offline-push-api and offline-push). Notifications only come to the installed app, on iPhone and Android: computers and browser tabs get none.
- Part 80, site, done: the installed app opens without signal. Its own files (pages, styles, fonts, icons; not the map or pictures) are kept on the phone, so it opens straight away. Offline, a "You're offline" bar shows, and Home, History and Community say they can't load until you're back, then load by themselves. A session you save offline stays on the phone and saves by itself when the signal returns, with a note saying so. After a deploy, "New version ready" with Later and Refresh shows above the tab bar (never while you're logging), instead of the app switching by itself. "Before you install" now says the app opens without signal and updates itself.
- Part 81, API: push notifications (kudos, grouped when several come close together; new sign-ups for the owner).
- Part 82, site: Settings > Notifications in the installed app, and both "Before you install" lists say what notifications do.

**Done: v3, runs and hikes.** Runs and hikes count in the tracker like the gym and bouldering: in your week, streak and History. Import a GPX file from Zepp, Strava or AllTrails (or add one by hand), see it on a map, and hide where you start and finish with privacy zones (plan in the project's v3/v3-plan.md, mockups in the design canvas, row "v3 · Runs and hikes"; branches runs-hikes-api and runs-hikes).
- Part 61, API, done: runs and hikes as two new kinds of session, with a distance, a time and the climb if you know it. They count toward your weekly target and streak, and the dashboard adds up this week's runs, hikes and climb.
- Part 62, API, done: a run or hike imported from a GPX file keeps its route. The API works out the distance, the climb and each kilometre's time from every point, then keeps a few hundred points to draw the line. The file itself, heart rate included, is never stored.
- Part 63, API, done: privacy zones. Pick places like home, and everyone else sees a gap where your routes pass through them; the first and last 200 m of every route are hidden too, unless you turn that off. The gap's middle is moved at random, so its edges don't point at your door.
- Part 64, API, done: run and hike records (fastest 1K, 5K and 10K, longest run, longest hike, biggest climb), and a small outline of the route on other people's pages and the Community feed, cut by your zones.
- Part 65, site, done: runs and hikes in the tracker. Add one by hand from the Log sheet (day, start, distance, time and climb, with the pace worked out as you type), and see them everywhere sessions show: History (with Runs and Hikes filters), Home's week and records, the session page, editing, the wrap-up and saved screen, the Community feed and the share card. Runs are blue with footprints, hikes violet with a pine tree.
- Part 66, site, done: import a GPX file from your watch or app (Zepp, Strava, AllTrails). It's read in the browser: the route's outline, distance, time, climb and pace fill in, run or hike is guessed, and a file you may have imported already is flagged. Only the route goes to the API, never heart rate or the device.
- Part 67, site, done: the route on a map. A run's or hike's page shows its route on an OpenFreeMap map (free, no key) that follows light and dark, with zoom and "show the whole route" buttons; one finger or the plain wheel scrolls the page, two fingers or Ctrl and the wheel move the map. Under the stats: an elevation profile and splits per km with a pace bar and the climb. The map is its own download, only on pages with a route, and if it can't load the route's shape shows instead.
- Part 68, site, done: privacy zones. Settings > Sharing > Privacy zones: place a zone (200 m, 500 m or 1 km) by tapping a map, name it, and remove it again; hide or show the first and last 200 m of every route. "See what others see" there and on a run's or hike's page shows the route cut the way everyone else gets it.
- Part 69, site, done: runs and hikes shared. Feed cards, the tracker page and members' pages show a shared run's or hike's outline (cut by its author's privacy zones) and the records it set; History and Home show a small outline beside each run and hike; the share card draws the route others see when there's no photo. The tour mentions runs and hikes, and Home's "Coming later" card is gone. Needs the API's Part 69 change (outlines in your own lists).
- Part 70, site, done: a guide for your first run or hike. Pop-ups point at the real buttons: From a file or By hand, Choose a GPX file, Run or Hike (which records each counts toward) Review (who can see it, the hidden first and last 200 m) and a new Privacy zones link on that page (how to add a zone). No file is needed: from Run or Hike on it walks through a sample hike that's never kept or sent. It shows once for a member with no runs or hikes yet, with Next, Back, Skip and Esc, and "Show me around" on Add a run or hike plays it again. The first route page you open adds one last tip on See what others see, with Set up privacy zones.
- v3 (runs and hikes) is complete.
- Website text after v3, done (branch runs-hikes-content): the Exercise tracker and This website projects, About, the public Tracker page and the phone app's description now say what the tracker does today: runs and hikes with maps and privacy zones, the Community feed, member pictures and the phone app. "A look inside" has two more screens from the demo account: Runs and hikes (a hike's GPX file read on the phone) and Community (a shared run's route and a new fastest 5K).

**Done: v4, the site in 中文** (Simplified Chinese) as well as English: the website, the tracker, emails and the API's messages (mockups in the design canvas, row "v4 · 中文"; branches cn-lang-api and cn-lang).
- Part 71, site, done: the plumbing. A CN / EN button next to the light and dark switch, on every page and at every width, and Language at the top of tracker Settings. A link with `?lang=zh` opens the site in Chinese and remembers it on that device. Chinese text uses the device's own Chinese font, nothing to download. The button stays hidden, and Chinese browsers still get English, until the translations are finished, so each part can go live on its own.
- Part 72, site, done: the website pages in Chinese: Home, About, Projects and each project's page, Resume, Contact, the footer and the page-not-found page. Names, links, company names and tech stay as they are.
- Part 73, site, done: the tracker's own screens in Chinese: Home, starting and logging gym, bouldering, runs and hikes, History, each session's page, the share card, Settings, places and reviews, weight and its goal, workouts, privacy zones and the first-visit tour. The sentences on Home that join two parts now join them the Chinese way, without a space.
- Part 74, site, done: the rest of the tracker in Chinese: signing in and up, password resets, Members, visitor stats, installing the app, the public tracker, pictures, Community, members' pages and place pages. The 80 built-in exercises and the Push, Pull and Leg day templates show in Chinese too, and the exercise search finds them by their English or Chinese name. Exercises, workouts and session titles that members typed stay as they wrote them. A GPX file named in Chinese (跑步, 徒步, 登山) is recognised as a run or a hike.
- Part 75, API, done: every error comes with a code next to its English text, so the site can show it in Chinese, and each member has a language (English unless they choose Chinese), so their emails come in Chinese. PUT /api/auth/language chooses it, /api/auth/me says it, and sign-up takes the site's language at the time.
- Part 76, site: uses Part 75. Done: API errors show in the reader's language from their codes, sign-up sends the language, and the account and device languages are kept in step.
- Part 77, site, done: the switch is on. A Chinese browser opens the site in Chinese, everyone else gets English, and the CN / EN button shows on every page. The Chinese project page shows the tracker's screenshots in Chinese (the English ones were re-shot so they show the new button), and every website and tracker page was checked in Chinese at phone and desktop width, light and dark.
- Part 79, site, done (branch session-expand): built-in exercise and template names follow a language switch straight away, on a page that's already open, instead of after a reload.

**Done: shorter session lists** (branch session-expand, site only).
- Part 78, done: a shared session that shows everything (Public, or Public summary and Community to signed-in members) starts closed, looking like a summary: its totals, distance and pace, and any New PR badge. "Show details" opens the sets, problems, run records and route outline, and "Hide details" closes them again. Who sees what is unchanged. On the tracker page, members' pages, place pages and the Community feed; your own session's page stays as it was.

**Next: Parts 81 and 82** (notifications). Ideas for later: comments from other members on a session.

## Copyright

© 2026 Tan Chee Yang. All rights reserved.
This code is public so you can see how the site is built. It isn't licensed for reuse.
