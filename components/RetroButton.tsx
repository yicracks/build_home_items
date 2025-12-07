import React from 'react';

interface RetroButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'action';
  size?: 'sm' | 'md';
  label: string;
}

export const RetroButton: React.FC<RetroButtonProps> = ({ 
  variant = 'primary', 
  size = 'md',
  label, 
  className, 
  ...props 
}) => {
  let bgClass = 'bg-gray-300';
  let textClass = 'text-gray-800';

  if (variant === 'primary') {
    bgClass = 'bg-blue-500 hover:bg-blue-400 active:bg-blue-600';
    textClass = 'text-white';
  } else if (variant === 'danger') {
    bgClass = 'bg-red-500 hover:bg-red-400 active:bg-red-600';
    textClass = 'text-white';
  } else if (variant === 'action') {
    bgClass = 'bg-yellow-400 hover:bg-yellow-300 active:bg-yellow-500';
    textClass = 'text-black';
  }

  const paddingClass = size === 'sm' ? 'px-2 py-1 text-[10px]' : 'px-4 py-2 text-xs';

  return (
    <button
      className={`
        ${bgClass} ${textClass} 
        border-4 border-black 
        ${paddingClass}
        pixel-shadow active:translate-x-1 active:translate-y-1 active:shadow-none
        uppercase tracking-wider font-bold
        transition-all duration-75
        ${className}
      `}
      {...props}
    >
      {label}
    </button>
  );
};