import { useState, useMemo } from 'react';
import { Bell, Calendar, Download, ExternalLink, Search, X } from 'lucide-react';
import { schoolApi } from '../services/api';
import { useSchool } from '../context/useSchool';
import { useApiQuery } from '../hooks/useApiQuery';
import SeoHead from '../components/ui/SeoHead';
import { PageHeader, SkeletonCard, EmptyState, ErrorAlert } from '../components/ui/FeedbackStates';
import { SafeMediaImage } from '../components/ui/SafeImage';
import { formatDate, resolveNoticeAttachment, stripHtml } from '../utils/formatters';

const NewsPage = () => {
  const { school } = useSchool();
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedNotice, setSelectedNotice] = useState(null);

  const { data: rawItems, loading, error, refetch } = useApiQuery(
    (signal) => schoolApi.getNews(signal, school.tenantId),
    [],
    [school.tenantId]
  );
  const items = useMemo(() => (Array.isArray(rawItems) ? rawItems : []), [rawItems]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (item.show_web !== undefined && item.show_web !== 1 && item.show_web !== true) {
        return false;
      }
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        (item.title || '').toLowerCase().includes(query) ||
        stripHtml(item.description || '').toLowerCase().includes(query);

      const matchesDate =
        !dateFilter || (item.date && String(item.date).startsWith(dateFilter));

      return matchesSearch && matchesDate;
    });
  }, [items, searchQuery, dateFilter]);

  return (
    <>
      <SeoHead
        title="Notifications & Notice Board"
        description={`Official notices, circulars, examination schedules, and upcoming school events at ${school.name}.`}
      />

      <PageHeader
        eyebrow="Notice Board"
        title="Notifications & Events"
        subtitle="Stay up to date with official circulars, academic schedules, examination announcements, and campus events."
      />

      <section className="py-12 sm:py-16 bg-[#FAFAFA] min-h-[55vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          {/* Search & Date Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 mb-8 shadow-sm flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notices by title or keyword..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-gold"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  aria-label="Filter notices by date"
                  className="pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-gold"
                />
              </div>

              {(searchQuery || dateFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDateFilter('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {error ? (
            <ErrorAlert message={error} onRetry={refetch} />
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <SkeletonCard lines={3} hasImage />
              <SkeletonCard lines={3} hasImage />
              <SkeletonCard lines={3} hasImage />
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={Bell}
              title={items.length === 0 ? 'Content syncing soon' : 'No Matching Notices'}
              description={
                items.length === 0
                  ? 'Official notices and school circulars will appear here automatically once the local CMS bundle is synced.'
                  : 'Try adjusting your search keywords or date filter to view other announcements.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((notice) => {
                const attachment = resolveNoticeAttachment(notice);
                return (
                  <article
                    key={notice.id}
                    className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {notice.image_url && (
                        <SafeMediaImage
                          src={notice.image_url}
                          alt={notice.title}
                          className="w-full h-48 object-cover border-b border-slate-100"
                          placeholderLabel="School Notice"
                        />
                      )}

                      <div className="p-6">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark bg-amber-50 border border-gold/25 px-2.5 py-1 rounded-full">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDate(notice.date) || 'Announcement'}
                          </span>
                        </div>

                        <h2 className="text-xl font-serif font-semibold text-slate-900 mb-3">
                          {notice.title}
                        </h2>

                        <p className="text-sm text-slate-600 leading-relaxed line-clamp-4">
                          {stripHtml(notice.description)}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      {attachment ? (
                        <a
                          href={attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-gold-dark text-xs font-semibold transition-colors"
                        >
                          {attachment.type === 'file' ? (
                            <Download className="w-3.5 h-3.5" />
                          ) : (
                            <ExternalLink className="w-3.5 h-3.5" />
                          )}
                          <span>{attachment.label}</span>
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No attachment</span>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedNotice(notice)}
                        className="text-xs font-semibold text-gold-dark hover:underline"
                      >
                        View Details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Detail Modal */}
      {selectedNotice && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedNotice(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark bg-amber-50 px-3 py-1 rounded-full mb-2">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(selectedNotice.date) || 'Announcement'}
                </span>
                <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-slate-900">
                  {selectedNotice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                aria-label="Close notice details"
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedNotice.image_url && (
              <SafeMediaImage
                src={selectedNotice.image_url}
                alt={selectedNotice.title}
                className="w-full max-h-72 object-cover rounded-2xl mb-5"
              />
            )}

            <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line mb-6">
              {stripHtml(selectedNotice.description)}
            </div>

            {(() => {
              const att = resolveNoticeAttachment(selectedNotice);
              if (!att) return null;
              return (
                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-sm font-semibold transition-colors"
                  >
                    {att.type === 'file' ? (
                      <Download className="w-4 h-4" />
                    ) : (
                      <ExternalLink className="w-4 h-4" />
                    )}
                    <span>{att.label}</span>
                  </a>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </>
  );
};

export default NewsPage;
