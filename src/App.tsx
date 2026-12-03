import { Route, Routes } from 'react-router'
import AuthProvider from './auth/AuthProvider'
import RequireAuth from './auth/RequireAuth'
import Layout from './components/Layout'
import About from './pages/About'
import Contact from './pages/Contact'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import ProjectDetail from './pages/ProjectDetail'
import Projects from './pages/Projects'
import Resume from './pages/Resume'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import Stats from './pages/Stats'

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
          <Route path="sign-in" element={<SignIn />} />
          <Route path="sign-up" element={<SignUp />} />
          {/* RequireAuth works like Laravel's auth middleware: signed-out
              visitors are sent to /sign-in */}
          <Route
            path="dashboard"
            element={
              <RequireAuth>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="dashboard/stats"
            element={
              <RequireAuth>
                <Stats />
              </RequireAuth>
            }
          />
          {/* "*" matches any URL not listed above */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
