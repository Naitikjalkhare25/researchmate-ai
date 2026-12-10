import React from 'react';

export default function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8', xl: 'w-10 h-10' };
  return (
    <div className={`${sizes[size] || sizes.md} border-2 border-blue-600 border-t-transparent rounded-full animate-spin ${className}`} />
  );
}

export function FullPageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}

export function InlineSpinner({ text = 'Loading...' }) {
  return (
    <div className="flex items-center gap-3 py-8 justify-center">
      <Spinner />
      <span className="text-sm text-slate-500">{text}</span>
    </div>
  );
}
