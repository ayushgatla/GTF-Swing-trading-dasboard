import React from 'react';

interface StatCardProps {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: string;
  badgeColor?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  badge,
  badgeColor = 'border-neutral-700 text-neutral-300'
}) => {
  return (
    <div className="p-4 bg-black border border-neutral-800 hover:border-turbo/40 transition-colors font-mono">
      <div className="flex items-center justify-between">
        <div className="text-[11px] text-neutral-400 uppercase tracking-wider">
          {title}
        </div>
        {badge && (
          <span className={`border px-1.5 py-0.2 text-[10px] font-bold ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>
      <div className="mt-2 text-2xl font-bold text-white tracking-tight">
        {value}
      </div>
      {subtitle && (
        <p className="mt-1 text-[11px] text-neutral-500 truncate">{subtitle}</p>
      )}
    </div>
  );
};

