import { useState, useEffect, useMemo } from 'react';
import { Calendar, Images, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { schoolApi } from '../services/api';
import { useSchool } from '../context/useSchool';
import { useApiQuery } from '../hooks/useApiQuery';
import SeoHead from '../components/ui/SeoHead';
import { PageHeader, SkeletonCard, EmptyState, ErrorAlert } from '../components/ui/FeedbackStates';
import { SafeMediaImage } from '../components/ui/SafeImage';
import { formatDate, stripHtml } from '../utils/formatters';

function isVideoUrl(url = '') {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

const GalleryPage = () => {
  const { school } = useSchool();
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [mediaIndex, setMediaIndex] = useState(0);

  const { data: rawAlbums, loading, error, refetch } = useApiQuery(
    (signal) => schoolApi.getGallery(signal, school.tenantId),
    [],
    [school.tenantId]
  );
  const albums = useMemo(() => (Array.isArray(rawAlbums) ? rawAlbums : []), [rawAlbums]);

  const activeMediaList = activeAlbum
    ? (Array.isArray(activeAlbum.images_url) && activeAlbum.images_url.length > 0
        ? activeAlbum.images_url
        : activeAlbum.thumb_image_url
        ? [activeAlbum.thumb_image_url]
        : [])
    : [];

  useEffect(() => {
    if (!activeAlbum) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveAlbum(null);
      if (e.key === 'ArrowRight' && activeMediaList.length > 1) {
        setMediaIndex((prev) => (prev + 1) % activeMediaList.length);
      }
      if (e.key === 'ArrowLeft' && activeMediaList.length > 1) {
        setMediaIndex((prev) => (prev - 1 + activeMediaList.length) % activeMediaList.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeAlbum, activeMediaList.length]);

  const openAlbum = (album) => {
    setActiveAlbum(album);
    setMediaIndex(0);
  };

  return (
    <>
      <SeoHead
        title="Photo & Video Gallery"
        description={`Browse campus moments, annual events, cultural programs, and academic highlights at ${school.name}.`}
      />

      <PageHeader
        eyebrow="Campus Life"
        title="Photo & Video Gallery"
        subtitle="Explore memorable moments from classrooms, science exhibitions, sports days, and cultural celebrations."
      />

      <section className="py-12 sm:py-16 bg-[#FAFAFA] min-h-[55vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          {error ? (
            <ErrorAlert message={error} onRetry={refetch} />
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <SkeletonCard lines={2} hasImage />
              <SkeletonCard lines={2} hasImage />
              <SkeletonCard lines={2} hasImage />
            </div>
          ) : albums.length === 0 ? (
            <EmptyState
              icon={Images}
              title="Content syncing soon"
              description="Photo and video albums will appear here automatically once the local CMS bundle is synced."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {albums.map((album) => {
                const count = Array.isArray(album.images_url) ? album.images_url.length : 0;
                return (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => openAlbum(album)}
                    className="text-left bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-lg hover:border-gold/50 transition-all group flex flex-col"
                  >
                    <div className="relative w-full h-56 overflow-hidden">
                      <SafeMediaImage
                        src={album.thumb_image_url}
                        alt={album.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        placeholderLabel={album.title}
                      />
                      <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-slate-950/80 text-white text-xs font-semibold backdrop-blur-sm">
                        {count} {count === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      {album.date && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gold-dark mb-2">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDate(album.date)}
                        </span>
                      )}
                      <h2 className="text-xl font-serif font-semibold text-slate-900 group-hover:text-gold-dark transition-colors mb-2">
                        {album.title}
                      </h2>
                      {album.description && (
                        <p className="text-sm text-slate-600 line-clamp-2">
                          {stripHtml(album.description)}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {activeAlbum && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6"
          onClick={() => setActiveAlbum(null)}
        >
          {/* Top Bar */}
          <div
            className="max-w-6xl mx-auto w-full flex items-center justify-between text-white gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-xl sm:text-2xl font-serif font-semibold">{activeAlbum.title}</h3>
              {activeMediaList.length > 0 && (
                <p className="text-xs text-slate-300">
                  Item {mediaIndex + 1} of {activeMediaList.length}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveAlbum(null)}
              aria-label="Close lightbox"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Media */}
          <div
            className="relative max-w-5xl mx-auto w-full flex-1 flex items-center justify-center my-4"
            onClick={(e) => e.stopPropagation()}
          >
            {activeMediaList.length === 0 ? (
              <p className="text-slate-300 text-sm">No media items available in this album.</p>
            ) : (
              <>
                {activeMediaList.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setMediaIndex(
                        (prev) => (prev - 1 + activeMediaList.length) % activeMediaList.length
                      )
                    }
                    aria-label="Previous media"
                    className="absolute left-2 sm:-left-12 p-3 rounded-full bg-white/15 hover:bg-white/25 text-white z-10"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                {isVideoUrl(activeMediaList[mediaIndex]) ? (
                  <video
                    src={activeMediaList[mediaIndex]}
                    controls
                    className="max-h-[70vh] max-w-full rounded-xl shadow-2xl"
                  />
                ) : (
                  <img
                    src={activeMediaList[mediaIndex]}
                    alt={`${activeAlbum.title} ${mediaIndex + 1}`}
                    className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-2xl"
                  />
                )}

                {activeMediaList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMediaIndex((prev) => (prev + 1) % activeMediaList.length)}
                    aria-label="Next media"
                    className="absolute right-2 sm:-right-12 p-3 rounded-full bg-white/15 hover:bg-white/25 text-white z-10"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {activeMediaList.length > 1 && (
            <div
              className="max-w-4xl mx-auto w-full flex items-center justify-center gap-2 overflow-x-auto pb-1"
              onClick={(e) => e.stopPropagation()}
            >
              {activeMediaList.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setMediaIndex(idx)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                    idx === mediaIndex ? 'border-gold scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default GalleryPage;
