import { Route, Routes } from 'react-router'
import AuthProvider from './auth/AuthProvider'
import RequireAuth from './auth/RequireAuth'
import RequireOwner from './auth/RequireOwner'
import Layout from './components/Layout'
import TrackerLayout from './components/tracker/TrackerLayout'
import About from './pages/About'
import Contact from './pages/Contact'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import LogBoulder from './pages/LogBoulder'
import LogFinish from './pages/LogFinish'
import LogLive from './pages/LogLive'
import LogPast from './pages/LogPast'
import LogStart from './pages/LogStart'
import More from './pages/More'
import NotFound from './pages/NotFound'
import PlaceDetail from './pages/PlaceDetail'
import Places from './pages/Places'
import ProjectDetail from './pages/ProjectDetail'
import Projects from './pages/Projects'
import Resume from './pages/Resume'
import SessionDetail from './pages/SessionDetail'
import SessionEdit from './pages/SessionEdit'
import SessionShare from './pages/SessionShare'
import Sessions from './pages/Sessions'
import SignIn from './pages/SignIn'
import Settings from './pages/Settings'
import SignUp from './pages/SignUp'
import Stats from './pages/Stats'
import Tracker from './pages/Tracker'
import Weight from './pages/Weight'
import WeightGoal from './pages/WeightGoal'
import WorkoutEdit from './pages/WorkoutEdit'
import Workouts from './pages/Workouts'

export default function App() {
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
          <Route path="sign-in" element={<SignIn />} />
          <Route path="sign-up" element={<SignUp />} />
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
            {/* The exercise tracker. "new" is matched before :id, so it isn't read as an id */}
            <Route path="dashboard/workouts" element={<Workouts />} />
            <Route path="dashboard/workouts/new" element={<WorkoutEdit />} />
            <Route path="dashboard/workouts/:id" element={<WorkoutEdit />} />
            <Route path="dashboard/settings" element={<Settings />} />
            {/* Logging a session: the start screen; the gym live or added afterwards; bouldering
                (both ways on one page); then the wrap-up for either */}
            <Route path="dashboard/log" element={<LogStart />} />
            <Route path="dashboard/log/live" element={<LogLive />} />
            <Route path="dashboard/log/past" element={<LogPast />} />
            <Route path="dashboard/log/bouldering" element={<LogBoulder />} />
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
