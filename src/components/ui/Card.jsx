import { cn } from '../../utils/cn';

export const Card = ({ children, className, ...props }) => {
  return (
    <div 
      className={cn(
        'bg-surface rounded-2xl shadow-soft border border-slate-100 overflow-hidden',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className }) => (
  <div className={cn('p-6 border-b border-slate-50', className)}>
    {children}
  </div>
);

export const CardBody = ({ children, className }) => (
  <div className={cn('p-6', className)}>
    {children}
  </div>
);

export const CardFooter = ({ children, className }) => (
  <div className={cn('p-6 bg-slate-50/50 border-t border-slate-50', className)}>
    {children}
  </div>
);
