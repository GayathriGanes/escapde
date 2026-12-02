import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  isSample?: boolean;
  accentColor?: 'bronze' | 'olive' | 'amber' | 'teal' | 'terracotta' | 'sandstone';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  isSample = false,
  accentColor = 'bronze',
  onClick,
}) => {
  const colorMap = {
    bronze: {
      bg: 'bg-[#FBF6EF]',
      border: 'border-[#E8CDA9]',
      text: 'text-[#915C27]',
    },
    olive: {
      bg: 'bg-[#F6F8EF]',
      border: 'border-[#D4DFB1]',
      text: 'text-[#647332]',
    },
    amber: {
      bg: 'bg-[#FAF3E4]',
      border: 'border-[#E8CDA9]',
      text: 'text-[#82520F]',
    },
    teal: {
      bg: 'bg-[#EDF5F4]',
      border: 'border-[#B8D5D6]',
      text: 'text-[#2D6467]',
    },
    terracotta: {
      bg: 'bg-[#FCF0ED]',
      border: 'border-[#F4E7D5]',
      text: 'text-[#A33E32]',
    },
    sandstone: {
      bg: 'bg-[#F2EEE7]',
      border: 'border-[#DDD6CB]',
      text: 'text-[#514A41]',
    },
  };

  const scheme = colorMap[accentColor] || colorMap.bronze;

  return (
    <div
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs transition-all duration-200 hover:border-[#BDB3A5] hover:shadow-md ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold tracking-wider text-[#746B60] uppercase">
              {title}
            </p>
            {isSample && (
              <span className="rounded bg-[#F2EEE7] px-1.5 py-0.2 text-[10px] font-medium text-[#746B60] border border-[#DDD6CB]">
                Sample
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[#29271F] lg:text-3xl font-display">
              {value}
            </span>
            {subtitle && (
              <span className="text-xs text-[#746B60]">{subtitle}</span>
            )}
          </div>
        </div>
        <div className={`rounded-xl p-3 ${scheme.bg} ${scheme.border} border`}>
          <Icon className={`h-5 w-5 ${scheme.text}`} />
        </div>
      </div>

      {trend && (
        <div className="mt-4 flex items-center gap-2 border-t border-[#E8E2D8] pt-3 text-xs">
          <span
            className={`font-semibold ${
              trend.isPositive ? 'text-[#505C28]' : 'text-[#746B60]'
            }`}
          >
            {trend.value}
          </span>
          <span className="text-[#746B60]">{trend.label || 'vs last month'}</span>
        </div>
      )}
    </div>
  );
};
