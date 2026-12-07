const sizeClasses = {
  sm: 'h-4 w-4 border-2',
  md: 'h-7 w-7 border-2',
  lg: 'h-10 w-10 border-[3px]',
};

const LoadingSpinner = ({ size = 'md', label = '' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-6">
    <div
      className={`animate-spin rounded-full border-blue-600 border-t-transparent ${sizeClasses[size] || sizeClasses.md}`}
      role="status"
      aria-label="Loading"
    />
    {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
  </div>
);

export default LoadingSpinner;
