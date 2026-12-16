import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export const PageHeader = ({ eyebrow, title, subtitle, action = null }) => (
  <section className="relative bg-slate-900 text-white pt-32 pb-16 overflow-hidden border-b border-gold/20 no-print">
    <div className="absolute -top-24 -right-24 w-96 h-96 bg-gold/15 rounded-full blur-[120px] pointer-events-none" />
    <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-sky-500/10 rounded-full blur-[120px] pointer-events-none" />

    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
      <div className="max-w-3xl">
        {eyebrow && (
          <p className="text-gold-light uppercase tracking-[0.22em] text-xs font-semibold mb-3">
            {eyebrow}
          </p>
        )}
        <h1 className="text-4xl sm:text-5xl font-serif font-semibold tracking-tight text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 text-slate-300 text-base sm:text-lg font-light leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  </section>
);

export const SkeletonCard = ({ lines = 3, hasImage = false }) => (
  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm animate-pulse">
    {hasImage && <div className="w-full h-44 bg-slate-200 rounded-xl mb-5" />}
    <div className="h-4 bg-slate-200 rounded w-1/3 mb-3" />
    <div className="h-6 bg-slate-200 rounded w-3/4 mb-4" />
    <div className="space-y-2.5">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={`h-3.5 bg-slate-100 rounded ${i === lines - 1 ? 'w-2/3' : 'w-full'}`}
        />
      ))}
    </div>
  </div>
);

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'Nothing published yet',
  description = 'Information for this section has not been published yet. Please check back soon.',
  action = null,
}) => (
  <div className="bg-white border border-slate-200/90 rounded-2xl p-10 sm:p-14 text-center shadow-sm">
    <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-gold/30 flex items-center justify-center text-gold-dark mb-4">
      <Icon className="w-7 h-7" strokeWidth={1.5} />
    </div>
    <h3 className="text-2xl font-serif font-semibold text-slate-900 mb-2">{title}</h3>
    <p className="text-slate-600 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const ErrorAlert = ({ message, fieldErrors = null, onRetry = null }) => {
  if (!message && !fieldErrors) return null;

  return (
    <div
      role="alert"
      className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-sm sm:text-base">{message || 'Something went wrong.'}</p>
          {fieldErrors && (
            <ul className="mt-2 space-y-1 text-xs sm:text-sm text-rose-700 list-disc list-inside">
              {Object.entries(fieldErrors).map(([field, err]) => (
                <li key={field}>
                  <span className="font-semibold capitalize">{field.replace(/_/g, ' ')}:</span> {err}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-100 text-sm font-medium transition-colors shrink-0 self-start"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      )}
    </div>
  );
};
