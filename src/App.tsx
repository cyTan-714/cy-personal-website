import { Route, Routes } from 'react-router'
import AuthProvider from './auth/AuthProvider'
import RequireAuth from './auth/RequireAuth'
import RequireOwner from './auth/RequireOwner'
import Layout from './components/Layout'
import { useNotificationTaps } from './hooks/useNotificationTaps'
import { lazyPage } from './lib/lazyPage'
import About from './pages/About'
import ConfirmEmail from './pages/ConfirmEmail'
import Contact from './pages/Contact'
import ForgotPassword from './pages/ForgotPassword'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import ProjectDetail from './pages/ProjectDetail'
import ResetPassword from './pages/ResetPassword'
import Projects from './pages/Projects'
import Resume from './pages/Resume'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'

// The site's own pages (above) are in the main download, so they open at once. The tracker and the
// public tracker pages download the first time one of them opens, each group as one file, so a visitor
// to the home page doesn't download the whole tracker. It's like Laravel loading only what a route
// needs. See lazyPage for what happens if a download fails, and trackerPages.ts for why it's one file.
const tracker = () => import('./pages/trackerPages')
const TrackerLayout = lazyPage(() => tracker().then((pages) => pages.TrackerLayout))
const Dashboard = lazyPage(() => tracker().then((pages) => pages.Dashboard))
const Feed = lazyPage(() => tracker().then((pages) => pages.Feed))
const Visit = lazyPage(() => tracker().then((pages) => pages.Visit))
const BuildIsland = lazyPage(() => tracker().then((pages) => pages.BuildIsland))
const More = lazyPage(() => tracker().then((pages) => pages.More))
const Stats = lazyPage(() => tracker().then((pages) => pages.Stats))
const Members = lazyPage(() => tracker().then((pages) => pages.Members))
const Workouts = lazyPage(() => tracker().then((pages) => pages.Workouts))
const WorkoutEdit = lazyPage(() => tracker().then((pages) => pages.WorkoutEdit))
const Settings = lazyPage(() => tracker().then((pages) => pages.Settings))
const PrivacyZones = lazyPage(() => tracker().then((pages) => pages.PrivacyZones))
const Setup = lazyPage(() => tracker().then((pages) => pages.Setup))
const LogStart = lazyPage(() => tracker().then((pages) => pages.LogStart))
const LogLive = lazyPage(() => tracker().then((pages) => pages.LogLive))
const LogPast = lazyPage(() => tracker().then((pages) => pages.LogPast))
const LogBoulder = lazyPage(() => tracker().then((pages) => pages.LogBoulder))
const LogFoot = lazyPage(() => tracker().then((pages) => pages.LogFoot))
const LogActivity = lazyPage(() => tracker().then((pages) => pages.LogActivity))
const OwnActivities = lazyPage(() => tracker().then((pages) => pages.OwnActivities))
const LogFinish = lazyPage(() => tracker().then((pages) => pages.LogFinish))
const Places = lazyPage(() => tracker().then((pages) => pages.Places))
const Sessions = lazyPage(() => tracker().then((pages) => pages.Sessions))
const SessionDetail = lazyPage(() => tracker().then((pages) => pages.SessionDetail))
const SessionEdit = lazyPage(() => tracker().then((pages) => pages.SessionEdit))
const SessionShare = lazyPage(() => tracker().then((pages) => pages.SessionShare))
const Weight = lazyPage(() => tracker().then((pages) => pages.Weight))
const WeightGoal = lazyPage(() => tracker().then((pages) => pages.WeightGoal))

const publicTracker = () => import('./pages/publicTrackerPages')
const Tracker = lazyPage(() => publicTracker().then((pages) => pages.Tracker))
const PlaceDetail = lazyPage(() => publicTracker().then((pages) => pages.PlaceDetail))
const MemberPage = lazyPage(() => publicTracker().then((pages) => pages.MemberPage))

export default function App() {
  // A notification tapped while the app is open goes to its page
  useNotificationTaps()
  // AuthProvider shares the sign-in state with every page and the navbar
  return (
    <AuthProvider>
      <Routes>
        {/* Layout route: it has no path of its own. Every page below is
            shown inside the Layout, where <Outlet /> sits. */}
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="projects" element={<Projects />} />
          {/* :slug is a URL parameter, like {slug} in a Laravel route.
              /projects/this-website gives slug = 'this-website' */}
          <Route path="projects/:slug" element={<ProjectDetail />} />
          <Route path="resume" element={<Resume />} />
          <Route path="contact" element={<Contact />} />
          {/* The public tracker page: anyone can open it, and the API decides what each viewer sees */}
          <Route path="tracker" element={<Tracker />} />
          {/* A bouldering place's public page, such as /places/bump-jaya-one, by the same rule */}
          <Route path="places/:slug" element={<PlaceDetail />} />
          {/* A member's page, such as /u/aina, for members who chose a handle. The owner's goes to /tracker. */}
          <Route path="u/:handle" element={<MemberPage />} />
          <Route path="sign-in" element={<SignIn />} />
          <Route path="sign-up" element={<SignUp />} />
          {/* Where the link in the confirmation email lands, signed in or not */}
          <Route path="confirm-email" element={<ConfirmEmail />} />
          {/* Forgot password: ask for a link by email, then choose a new password from the link */}
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          {/* RequireAuth works like Laravel's auth middleware: signed-out visitors are
              sent to /sign-in. Wrapped around TrackerLayout (the tabs, with an <Outlet /> for
              the page), it covers every page inside, like Route::middleware('auth')->group(...) */}
          <Route
            element={
              <RequireAuth>
                <TrackerLayout />
              </RequireAuth>
            }
          >
            <Route path="dashboard" element={<Dashboard />} />
            {/* The Community: everyone's shared sessions, linked from Home and More */}
            <Route path="dashboard/feed" element={<Feed />} />
            {/* Visiting one member's small island there, and going inside a place on it (one page, so it can zoom in) */}
            <Route path="dashboard/feed/:handle/:place?" element={<Visit />} />
            {/* What stands on your own */}
            <Route path="dashboard/build-island" element={<BuildIsland />} />
            {/* The More tab: the pages without a tab of their own, your account and the site's pages */}
            <Route path="dashboard/more" element={<More />} />
            {/* The visitor stats are the site owner's alone: RequireOwner sends anyone else to
                their dashboard, like a gate on top of the auth middleware */}
            <Route
              path="dashboard/stats"
              element={
                <RequireOwner>
                  <Stats />
                </RequireOwner>
              }
            />
            {/* The owner's Members page: approving or rejecting sign-ups */}
            <Route
              path="dashboard/members"
              element={
                <RequireOwner>
                  <Members />
                </RequireOwner>
              }
            />
            {/* The exercise tracker. "new" is matched before :id, so it isn't read as an id */}
            <Route path="dashboard/workouts" element={<Workouts />} />
            <Route path="dashboard/workouts/new" element={<WorkoutEdit />} />
            <Route path="dashboard/workouts/:id" element={<WorkoutEdit />} />
            <Route path="dashboard/settings" element={<Settings />} />
            <Route path="dashboard/settings/privacy-zones" element={<PrivacyZones />} />
            <Route path="dashboard/setup" element={<Setup />} />
            {/* Logging a session: the start screen; the gym live or added afterwards; bouldering
                (both ways on one page); then the wrap-up for either */}
            <Route path="dashboard/log" element={<LogStart />} />
            <Route path="dashboard/log/live" element={<LogLive />} />
            <Route path="dashboard/log/past" element={<LogPast />} />
            <Route path="dashboard/log/bouldering" element={<LogBoulder />} />
            <Route path="dashboard/log/foot" element={<LogFoot />} />
            <Route path="dashboard/log/activity" element={<LogActivity />} />
            <Route path="dashboard/log/activities" element={<OwnActivities />} />
            <Route path="dashboard/log/finish" element={<LogFinish />} />
            <Route path="dashboard/places" element={<Places />} />
            {/* Your saved sessions: the list, one session, changing it, and its share card */}
            <Route path="dashboard/sessions" element={<Sessions />} />
            <Route path="dashboard/sessions/:id" element={<SessionDetail />} />
            <Route path="dashboard/sessions/:id/edit" element={<SessionEdit />} />
            <Route path="dashboard/sessions/:id/share" element={<SessionShare />} />
            {/* Body weight and its goal */}
            <Route path="dashboard/weight" element={<Weight />} />
            <Route path="dashboard/weight/goal" element={<WeightGoal />} />
          </Route>
          {/* "*" matches any URL not listed above */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
