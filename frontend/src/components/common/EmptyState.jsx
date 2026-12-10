import React from 'react';
import { SearchX, FileX, BookX, AlertCircle } from 'lucide-react';

const ICONS = {
  search: SearchX,
  file: FileX,
  book: BookX,
  alert: AlertCircle,
};

export default function EmptyState({
  icon = 'search',
  title = 'No results found',
  description = '',
  action = null,
  className = '',
}) {
  const Icon = ICONS[icon] || SearchX;
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 text-center ${className}`}>
      <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-slate-400" />
      </div>
      <h3 className="font-semibold text-slate-700 mb-2">{title}</h3>
      {description && <p className="text-sm text-slate-500 max-w-sm leading-relaxed mb-5">{description}</p>}
      {action}
    </div>
  );
}
