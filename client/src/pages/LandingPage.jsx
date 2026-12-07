import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  FolderKanban,
  KanbanSquare,
  ShieldCheck,
  Users,
} from 'lucide-react';
import logo from '../assets/logo.svg';
import { useAuth } from '../hooks/useAuth';

const FEATURES = [
  {
    icon: Users,
    title: 'Multi-Workspace Isolation',
    description:
      'Separate projects, tasks, and team roles cleanly across academic teams, startups, and client workspaces.',
  },
  {
    icon: FolderKanban,
    title: 'Structured Project Tracking',
    description:
      'Monitor active and completed projects with deadlines, assigned members, and live completion percentages.',
  },
  {
    icon: KanbanSquare,
    title: 'Interactive Kanban Workflow',
    description:
      'Visualize tasks across To Do, In Progress, and Done columns with instant status transitions and drag-and-drop.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    description:
      'Track completion rates, overdue items, and status or priority breakdowns powered directly by MongoDB data.',
  },
  {
    icon: Bell,
    title: 'Smart Deadline Alerts',
    description:
      'Receive automated dashboard notifications for new task assignments, approaching deadlines, and overdue tasks.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Security',
    description:
      'JWT authentication, bcryptjs password hashing, and workspace owner vs. member access controls.',
  },
];

const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-100 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={logo} alt="WorkNest" className="h-8 w-8" />
            <span className="text-xl font-bold tracking-tight text-slate-900">WorkNest</span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary">
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
              Project & Workflow Management SaaS
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Organize projects, align teams, and ship on schedule.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600">
              WorkNest brings workspaces, task tracking, visual Kanban boards, deadline
              notifications, and live productivity analytics into one focused MERN SaaS platform.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary px-6 py-3 text-base">
                {isAuthenticated ? 'Open Workspace' : 'Create Free Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Try Demo Workspace
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                Role-based workspaces
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                Live Kanban & Analytics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                Activity logs & notifications
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Everything modern teams need in one workspace
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Built for small teams, student capstone groups, freelancers, and growing organizations.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="card p-6 transition hover:border-blue-200 hover:shadow-md">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <img src={logo} alt="WorkNest" className="h-6 w-6" />
            <span className="font-semibold text-slate-800">WorkNest</span>
          </div>
          <p>MERN Stack Project & Workflow Management Platform</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
