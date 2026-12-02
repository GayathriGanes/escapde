import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'bronze' | 'olive' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
}) => {
  const variantStyles = {
    bronze: 'bg-[#FBF6EF] text-[#915C27] border border-[#E8CDA9]',
    olive: 'bg-[#EAF0D8] text-[#3C451F] border border-[#D4DFB1]',
    success: 'bg-[#F6F8EF] text-[#505C28] border border-[#D4DFB1]',
    warning: 'bg-[#FAF3E4] text-[#82520F] border border-[#E8CDA9]',
    danger: 'bg-[#FCF0ED] text-[#A33E32] border border-[#F4E7D5]',
    info: 'bg-[#EDF5F4] text-[#2D6467] border border-[#B8D5D6]',
    neutral: 'bg-[#F2EEE7] text-[#514A41] border border-[#DDD6CB]',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 font-medium rounded',
    md: 'text-xs px-2.5 py-1 font-semibold rounded-md',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 transition-colors ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status.toUpperCase()) {
    case 'PUBLISHED':
    case 'ACCEPTED':
    case 'COMPLETED':
    case 'CONVERTED':
      return <Badge variant="success">{status}</Badge>;
    case 'NEW':
    case 'QUALIFIED':
      return <Badge variant="info">{status}</Badge>;
    case 'SENT':
    case 'DRAFT':
      return <Badge variant="bronze">{status}</Badge>;
    case 'CONTACTED':
    case 'PENDING':
    case 'FOLLOW_UP':
      return <Badge variant="warning">{status}</Badge>;
    case 'DECLINED':
    case 'EXPIRED':
    case 'LOST':
    case 'OVERDUE':
      return <Badge variant="danger">{status}</Badge>;
    case 'ARCHIVED':
      return <Badge variant="neutral">{status}</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};
