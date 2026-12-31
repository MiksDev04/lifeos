import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function Card({ className = '', children, ...props }: CardProps) {
  return (
    <div
      className={`bg-surface border border-border rounded-card shadow-card ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
