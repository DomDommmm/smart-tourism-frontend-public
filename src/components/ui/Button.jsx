import { cn } from '../../utils/cn';

const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  className, 
  ...props 
}) => {
  const variants = {
    primary: 'bg-primary text-white hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30',
    secondary: 'bg-surface text-dark-bg border border-slate-200 hover:bg-slate-50 hover:shadow-md',
    outline: 'bg-transparent border-2 border-primary text-primary hover:bg-primary/5',
    danger: 'bg-danger text-white hover:bg-danger/90 hover:shadow-lg hover:shadow-danger/30',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-600',
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg font-bold',
    icon: 'p-3',
  };

  return (
    <button 
      className={cn(
        'rounded-xl font-semibold transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
