import { Link } from 'react-router-dom';
import { ArrowRight, Users, Quote } from 'lucide-react';
import { useSchool } from '../../context/useSchool';
import { AvatarImage } from '../ui/SafeImage';
import { SkeletonCard, EmptyState, ErrorAlert } from '../ui/FeedbackStates';
import { truncateText } from '../../utils/formatters';

export const HomePrincipalHighlight = ({ principal, loading = false }) => {
  const { school, sectionPath } = useSchool();
  if (loading) {
    return (
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <SkeletonCard lines={4} />
        </div>
      </section>
    );
  }

  // Per spec: "When data is non-null, display portrait photo_url, name, qualification, and message excerpt with a link to full message."
  if (!principal) return null;

  const isManagingDirector = Boolean(
    principal.page_title &&
      principal.page_title.toLowerCase().includes('managing director')
  );
  const roleLabel = isManagingDirector ? 'Managing Director' : 'Principal';

  return (
    <section className="py-16 sm:py-20 bg-white border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 lg:p-14 relative overflow-hidden shadow-xl">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-gold/15 rounded-full blur-[110px] pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-4 flex flex-col items-center lg:items-start text-center lg:text-left">
              <AvatarImage
                src={principal.photo_url}
                name={principal.name || roleLabel}
                className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl border-2 border-gold/40 shadow-lg mb-5"
                textClassName="text-4xl"
              />
              <h3 className="text-2xl font-serif font-semibold text-white">
                {principal.name}
              </h3>
              {principal.qualification && (
                <p className="text-gold-light text-sm font-medium mt-1">
                  {principal.qualification}
                </p>
              )}
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400 mt-1">
                {roleLabel}, {school.name}
              </p>
            </div>

            <div className="lg:col-span-8">
              <p className="text-gold uppercase tracking-[0.2em] text-xs font-semibold mb-3">
                {principal.page_title || "From the Principal's Desk"}
              </p>
              <Quote className="w-10 h-10 text-gold/40 mb-4" />
              <p className="text-lg sm:text-xl text-slate-200 font-light leading-relaxed mb-8">
                {truncateText(principal.message, 320)}
              </p>
              <Link
                to={sectionPath('/leadership')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold text-slate-950 hover:bg-gold-light font-semibold text-sm uppercase tracking-wider transition-colors"
              >
                Read Full Message
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const HomeCommitteePreview = ({ committee = [], loading = false, error = null, onRetry }) => {
  const { sectionPath } = useSchool();
  const sorted = [...committee]
    .sort((a, b) => Number(a.sort_order ?? 999) - Number(b.sort_order ?? 999))
    .slice(0, 4);

  return (
    <section className="py-16 sm:py-20 bg-[#FAFAFA] border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
              Governance & Vision
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-slate-900">
              Management Committee
            </h2>
          </div>
          <Link
            to={sectionPath('/leadership')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-gold-dark hover:text-slate-900 transition-colors"
          >
            View Leadership & Faculty
            <ArrowRight className="w-4 h-4" />
          </Link>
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
            icon={Users}
            title="Leadership & Faculty Directory"
            description="Explore our dedicated teaching staff and academic departments while management committee profiles are being updated."
            action={
              <Link
                to={sectionPath('/teachers')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-sm font-semibold transition-colors"
              >
                Browse Teachers Directory
                <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {sorted.map((member) => (
              <div
                key={`${member._sectionBadge || 's'}-${member.id}`}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 text-center shadow-sm hover:shadow-md transition-all"
              >
                <AvatarImage
                  src={member.photo_url}
                  name={member.name}
                  className="w-24 h-24 rounded-full mx-auto mb-4 border-2 border-gold/30"
                  textClassName="text-2xl"
                />
                {member._sectionBadge && (
                  <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-gold-dark border border-gold/25 mb-2">
                    {member._sectionBadge}
                  </span>
                )}
                <h3 className="text-xl font-serif font-semibold text-slate-900">
                  {member.name}
                </h3>
                {member.designation && (
                  <p className="text-sm text-gold-dark font-medium mt-1">
                    {member.designation}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
