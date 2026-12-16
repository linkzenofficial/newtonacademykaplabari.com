import { Link } from 'react-router-dom';
import { Calendar, Download, ExternalLink, Bell, ArrowRight } from 'lucide-react';
import { useSchool } from '../../context/useSchool';
import { SkeletonCard, EmptyState, ErrorAlert } from '../ui/FeedbackStates';
import { formatDate, resolveNoticeAttachment, truncateText } from '../../utils/formatters';

const HomeNoticesSection = ({ news = [], loading = false, error = null, onRetry }) => {
  const { sectionPath } = useSchool();
  const publishedNews = news
    .filter((item) => item.show_web === undefined || item.show_web === 1 || item.show_web === true)
    .slice(0, 3);

  return (
    <section className="py-16 sm:py-20 bg-white border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
              Notice Board
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-slate-900">
              Latest Announcements & Events
            </h2>
          </div>
          <Link
            to={sectionPath('/news')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-gold-dark hover:text-slate-900 transition-colors shrink-0"
          >
            View All Notices
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {error ? (
          <ErrorAlert message={error} onRetry={onRetry} />
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SkeletonCard lines={3} />
            <SkeletonCard lines={3} />
            <SkeletonCard lines={3} />
          </div>
        ) : publishedNews.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Content syncing soon"
            description="School notices, circulars, and event schedules will appear here automatically once the local CMS bundle is synced."
            action={
              <Link
                to={sectionPath('/news')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:border-gold hover:text-gold-dark text-sm font-medium transition-colors"
              >
                Visit Notice Board
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {publishedNews.map((item) => {
              const attachment = resolveNoticeAttachment(item);
              return (
                <article
                  key={`${item._sectionBadge || 's'}-${item.id}`}
                  className="bg-slate-50/70 hover:bg-white border border-slate-200/90 hover:border-gold/50 rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 shadow-sm hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-gold-dark bg-amber-50 border border-gold/20 px-2.5 py-1 rounded-full">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(item.date) || 'Notice'}
                      </span>
                      {item._sectionBadge && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                          {item._sectionBadge}
                        </span>
                      )}
                      {attachment && (
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {attachment.type === 'file' ? 'Attachment' : 'External Link'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-serif font-semibold text-slate-900 mb-2.5 line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-5">
                      {truncateText(item.description, 130) || 'Open the notice board to view full circular details.'}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200/70 flex items-center justify-between gap-3">
                    {attachment ? (
                      <a
                        href={attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-gold-dark transition-colors"
                      >
                        {attachment.type === 'file' ? (
                          <Download className="w-3.5 h-3.5 text-gold-dark" />
                        ) : (
                          <ExternalLink className="w-3.5 h-3.5 text-gold-dark" />
                        )}
                        <span className="truncate max-w-[180px]">{attachment.label}</span>
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">Official Circular</span>
                    )}

                    <Link
                      to={sectionPath('/news')}
                      className="text-xs font-semibold text-gold-dark hover:underline shrink-0"
                    >
                      Read More
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default HomeNoticesSection;
