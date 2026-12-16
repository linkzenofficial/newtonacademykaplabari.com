import { useState, useEffect } from 'react';
import { Star, Quote, ChevronDown, MessageSquareQuote, HelpCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { AvatarImage } from '../ui/SafeImage';
import { SkeletonCard, EmptyState, ErrorAlert } from '../ui/FeedbackStates';
import { stripHtml } from '../../utils/formatters';

export const HomeTestimonialsAndFaq = ({
  testimonials = [],
  faqs = [],
  loadingTestimonials = false,
  loadingFaqs = false,
  testimonialsError = null,
  faqsError = null,
  onRetryTestimonials,
  onRetryFaqs,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [openFaqId, setOpenFaqId] = useState(undefined);

  useEffect(() => {
    if (testimonials.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [testimonials.length]);

  const effectiveOpenFaqId =
    openFaqId === undefined ? (faqs[0]?.id ?? 0) : openFaqId;

  const currentTestimonial = testimonials[activeSlide];

  return (
    <section className="py-16 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Testimonials Carousel */}
        <div className="lg:col-span-6 flex flex-col">
          <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
            Community Voices
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-slate-900 mb-6">
            Parent & Student Testimonials
          </h2>

          {testimonialsError ? (
            <ErrorAlert message={testimonialsError} onRetry={onRetryTestimonials} />
          ) : loadingTestimonials ? (
            <SkeletonCard lines={4} />
          ) : testimonials.length === 0 ? (
            <EmptyState
              icon={MessageSquareQuote}
              title="Content syncing soon"
              description="Stories from parents, students, and alumni of Newton Academy will appear here once synced."
            />
          ) : (
            <div className="bg-slate-50 border border-slate-200/90 rounded-3xl p-7 sm:p-9 flex-1 flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <Quote className="w-10 h-10 text-gold/50" />
                  <div className="flex items-center gap-1" aria-label={`Rated ${currentTestimonial.rank || 5} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, idx) => {
                      const filled = idx < Number(currentTestimonial.rank ?? 5);
                      return (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${
                            filled ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <p className="text-lg sm:text-xl font-serif text-slate-800 leading-relaxed mb-8">
                  "{stripHtml(currentTestimonial.description)}"
                </p>
              </div>

              <div className="pt-5 border-t border-slate-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <AvatarImage
                    src={currentTestimonial.image_url}
                    name={`${currentTestimonial.name || ''} ${currentTestimonial.surname || ''}`.trim()}
                    className="w-12 h-12 rounded-full border border-gold/40"
                    textClassName="text-sm"
                  />
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {[currentTestimonial.name, currentTestimonial.surname].filter(Boolean).join(' ')}
                    </p>
                    <p className="text-xs text-slate-500">Newton Academy Community</p>
                  </div>
                </div>

                {testimonials.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + testimonials.length) % testimonials.length)
                      }
                      aria-label="Previous testimonial"
                      className="p-2 rounded-full border border-slate-300 text-slate-600 hover:border-gold hover:text-gold-dark bg-white transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % testimonials.length)}
                      aria-label="Next testimonial"
                      className="p-2 rounded-full border border-slate-300 text-slate-600 hover:border-gold hover:text-gold-dark bg-white transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* FAQ Accordion */}
        <div className="lg:col-span-6 flex flex-col">
          <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
            Have Questions?
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-slate-900 mb-6">
            Frequently Asked Questions
          </h2>

          {faqsError ? (
            <ErrorAlert message={faqsError} onRetry={onRetryFaqs} />
          ) : loadingFaqs ? (
            <div className="space-y-4">
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </div>
          ) : faqs.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="Content syncing soon"
              description="Frequently asked questions will appear here automatically once the local CMS bundle is synced."
            />
          ) : (
            <div className="space-y-3">
              {faqs.map((faq, idx) => {
                const key = faq.id ?? idx;
                const isOpen = effectiveOpenFaqId === key;
                return (
                  <div
                    key={key}
                    className={`rounded-2xl border transition-colors ${
                      isOpen
                        ? 'bg-amber-50/40 border-gold/50'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : key)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="font-serif text-lg font-semibold text-slate-900">
                        {faq.title}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-gold-dark shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-200/60 pt-3">
                        {stripHtml(faq.description)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HomeTestimonialsAndFaq;
