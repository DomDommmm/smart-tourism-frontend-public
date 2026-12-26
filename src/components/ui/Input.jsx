import { cn } from '../../utils/cn';

const Input = ({ label, icon: Icon, error, className, ...props }) => {
  return (
    <div className="w-full space-y-2">
      {label && (
        <label className="text-sm font-semibold text-slate-700 ml-1">
          {label}
        </label>
      )}
      <div className="relative group">
        {Icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">
            <Icon size={18} />
          </div>
        )}
        <input
          className={cn(
            'w-full bg-surface border border-slate-200 rounded-xl px-4 py-3 outline-none transition-all duration-200',
            'focus:border-primary focus:ring-4 focus:ring-primary/5',
            Icon && 'pl-11',
            error && 'border-danger focus:border-danger focus:ring-danger/5',
            className
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-danger ml-1">{error}</p>}
    </div>
  );
};

export default Input;
