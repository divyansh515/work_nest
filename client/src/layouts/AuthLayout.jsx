import { Link } from 'react-router-dom';
import logo from '../assets/logo.svg';

const AuthLayout = ({ title, subtitle, children }) => (
  <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 px-4 py-12 sm:px-6 lg:px-8">
    <div className="mx-auto w-full max-w-md">
      <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
        <img src={logo} alt="WorkNest" className="h-9 w-9" />
        <span className="text-2xl font-bold tracking-tight text-slate-900">WorkNest</span>
      </Link>

      <div className="card p-7 sm:p-8">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  </div>
);

export default AuthLayout;
