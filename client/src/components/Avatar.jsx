const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const sizeMap = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
};

const Avatar = ({ name, color = '#2563EB', size = 'sm' }) => (
  <div
    className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-sm ${sizeMap[size] || sizeMap.sm}`}
    style={{ backgroundColor: color || '#2563EB' }}
    title={name}
  >
    {getInitials(name)}
  </div>
);

export default Avatar;
