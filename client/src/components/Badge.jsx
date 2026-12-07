const VARIANT_CLASSES = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
};

export const statusMeta = {
  todo: { label: 'To Do', variant: 'slate' },
  in_progress: { label: 'In Progress', variant: 'blue' },
  done: { label: 'Done', variant: 'green' },
  active: { label: 'Active', variant: 'blue' },
  completed: { label: 'Completed', variant: 'green' },
};

export const priorityMeta = {
  low: { label: 'Low', variant: 'slate' },
  medium: { label: 'Medium', variant: 'amber' },
  high: { label: 'High', variant: 'red' },
};

const Badge = ({ children, variant = 'slate', className = '' }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.slate} ${className}`}
  >
    {children}
  </span>
);

export default Badge;
