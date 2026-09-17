import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', hover = false }) => {
  return (
    <div
      className={`bg-slate-800/80 border border-slate-700/60 rounded-xl p-5 shadow-lg backdrop-blur-md ${
        hover ? 'transition-all duration-200 hover:border-slate-600 hover:shadow-xl' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
