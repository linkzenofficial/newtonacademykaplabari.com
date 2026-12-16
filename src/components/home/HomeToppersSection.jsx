import { Award, Trophy } from 'lucide-react';
import { AvatarImage } from '../ui/SafeImage';
import { SkeletonCard, EmptyState, ErrorAlert } from '../ui/FeedbackStates';

const HomeToppersSection = ({ results = [], loading = false, error = null, onRetry }) => {
  const sorted = [...results].sort((a, b) => {
    const orderA = Number(a.sort_order ?? a.rank ?? 999);
    const orderB = Number(b.sort_order ?? b.rank ?? 999);
    return orderA - orderB;
  });

  return (
    <section className="py-16 sm:py-20 bg-[#FAFAFA] border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
            Academic Pride
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-slate-900 mb-3">
            Academic Results & Toppers
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Celebrating the dedication, perseverance, and outstanding board & institutional achievements of our scholars.
          </p>
        </div>

        {error ? (
          <ErrorAlert message={error} onRetry={onRetry} />
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </div>
        ) : sorted.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Content syncing soon"
            description="Merit lists and top achiever profiles will appear here automatically once the local CMS bundle is synced."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {sorted.map((topper) => (
              <div
                key={`${topper._sectionBadge || 's'}-${topper.id}`}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 text-center shadow-sm hover:shadow-md hover:border-gold/40 transition-all"
              >
                {topper._sectionBadge && (
                  <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 mb-3">
                    {topper._sectionBadge}
                  </span>
                )}
                <div className="relative inline-block mb-4">
                  <AvatarImage
                    src={topper.photo_url}
                    name={topper.student_name}
                    className="w-24 h-24 rounded-full border-4 border-amber-50 shadow-sm mx-auto"
                    textClassName="text-2xl"
                  />
                  {topper.rank && (
                    <span className="absolute -bottom-1 -right-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 text-gold-light text-xs font-semibold shadow">
                      <Award className="w-3 h-3" />
                      {String(topper.rank).startsWith('#') ? topper.rank : `Rank ${topper.rank}`}
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-serif font-semibold text-slate-900 mb-2">
                  {topper.student_name}
                </h3>

                {topper.percentage !== undefined && topper.percentage !== null && (
                  <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-amber-50 border border-gold/30 text-gold-dark text-sm font-bold">
                    {String(topper.percentage).includes('%')
                      ? topper.percentage
                      : `${topper.percentage}%`}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default HomeToppersSection;
