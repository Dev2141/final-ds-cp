import React from 'react';
import { UrgencyLevel } from '../../types/intelligence';
import { AlertTriangle, Clock, ShieldAlert, CheckCircle } from 'lucide-react';

interface UrgencyBadgeProps {
  urgency: UrgencyLevel | string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const UrgencyBadge: React.FC<UrgencyBadgeProps> = ({
  urgency,
  size = 'md',
  showIcon = true,
}) => {
  const normalized = (urgency || '').toLowerCase();

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';
  let IconComponent = Clock;

  if (normalized === 'critical') {
    colorClasses = 'bg-rose-600 text-white border-rose-600 shadow-sm';
    IconComponent = ShieldAlert;
  } else if (normalized === 'high') {
    colorClasses = 'bg-orange-100 text-orange-800 border-orange-200';
    IconComponent = AlertTriangle;
  } else if (normalized === 'medium') {
    colorClasses = 'bg-amber-100 text-amber-800 border-amber-200';
    IconComponent = Clock;
  } else if (normalized === 'low') {
    colorClasses = 'bg-emerald-100 text-emerald-800 border-emerald-200';
    IconComponent = CheckCircle;
  }

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-0.5',
    lg: 'text-sm px-3.5 py-1 font-semibold',
  }[size];

  const iconSizes = {
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${colorClasses} ${sizeClasses}`}
    >
      {showIcon && <IconComponent className={iconSizes} />}
      <span className="capitalize">{urgency}</span>
    </span>
  );
};
