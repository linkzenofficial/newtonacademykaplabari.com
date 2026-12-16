import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, Navigation, Pagination } from 'swiper/modules';
import { ArrowRight, FileCheck2, GraduationCap, MapPin, Layers } from 'lucide-react';
import { useSchool } from '../../context/useSchool';
import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

function getAlignmentClasses(position) {
  switch (position) {
    case 'left':
    case 'c-left':
      return 'items-center justify-start text-left';
    case 'right':
    case 'c-right':
      return 'items-center justify-end text-right';
    case 'center':
    case 'c-center':
    default:
      return 'items-center justify-center text-center';
  }
}

const HeroCarousel = ({ sliders = [], loading = false }) => {
  const { school, isJuniorSection, sectionPath, switchSection } = useSchool();
  const activeSliders = sliders.filter((item) => item.active !== 0 && item.active !== false);

  if (loading) {
    return (
      <section className="relative pt-[100px] lg:pt-[110px] bg-slate-900 min-h-[540px] lg:min-h-[640px] flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 w-full py-16 animate-pulse">
          <div className="h-4 w-48 bg-slate-700 rounded mb-5" />
          <div className="h-12 sm:h-16 w-3/4 bg-slate-700 rounded mb-4" />
          <div className="h-6 w-1/2 bg-slate-800 rounded mb-8" />
          <div className="flex gap-4">
            <div className="h-12 w-40 bg-gold/40 rounded-lg" />
            <div className="h-12 w-40 bg-slate-800 rounded-lg" />
          </div>
        </div>
      </section>
    );
  }

  const fallbackSlides = [
    {
      id: 'fallback-campus',
      image_url: '/hero-bg.png',
      title: isJuniorSection
        ? 'Strong Foundations, Brighter Futures'
        : 'Empowering Minds, Inspiring Excellence',
      subtitle: isJuniorSection
        ? 'Newton Academy - Junior Section nurtures young learners with joyful foundational academics, caring mentors, and creative curiosity.'
        : 'Newton Academy blends rigorous academic foundations with dedicated mentorship, modern learning facilities, and character-driven education.',
      position: 'left',
    },
    {
      id: 'fallback-science',
      image_url: '/program-science.png',
      title: 'Modern Laboratories & Academic Rigor',
      subtitle:
        'Hands-on scientific inquiry, experienced subject specialists, and dedicated guidance across Science, Arts, and foundational classes.',
      position: 'left',
    },
    {
      id: 'fallback-arts',
      image_url: '/program-arts.png',
      title: 'Creative Expression & Holistic Growth',
      subtitle:
        'Encouraging artistic talent, critical thinking, and confident leadership from our Junior Section through Higher Secondary.',
      position: 'left',
    },
  ];

  const slidesToRender = activeSliders.length > 0 ? activeSliders : fallbackSlides;

  return (
    <section className="relative pt-[100px] lg:pt-[110px] bg-slate-950">
      <Swiper
        modules={[Autoplay, EffectFade, Navigation, Pagination]}
        effect="fade"
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        navigation={slidesToRender.length > 1}
        pagination={{ clickable: true }}
        loop={slidesToRender.length > 1}
        className="w-full h-[500px] sm:h-[560px] lg:h-[620px]"
      >
        {slidesToRender.map((slide) => (
          <SwiperSlide key={slide.id} className="relative w-full h-full">
            {slide.image_url ? (
              <img
                src={slide.image_url}
                alt={slide.title || school.name}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-100"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-slate-950" />
            )}

            {/* Directional gradient keeps the right side vivid while ensuring crisp text contrast */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/45 to-slate-950/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />

            <div
              className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-full flex pb-14 ${getAlignmentClasses(
                slide.position
              )}`}
            >
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/60 backdrop-blur-md border border-gold/40 text-gold-light text-xs font-medium tracking-wider uppercase mb-5">
                  <MapPin className="w-3.5 h-3.5" />
                  {school.name} &bull; {school.contact.address}
                </div>

                {slide.title && (
                  <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white leading-[1.08] drop-shadow-md mb-4">
                    {slide.title}
                  </h1>
                )}

                {slide.subtitle && (
                  <p className="text-base sm:text-lg text-slate-100 font-light leading-relaxed mb-7 max-w-2xl drop-shadow-sm">
                    {slide.subtitle}
                  </p>
                )}

                <div
                  className={`flex flex-wrap gap-3 ${
                    slide.position === 'right' || slide.position === 'c-right'
                      ? 'justify-end'
                      : slide.position === 'center' || slide.position === 'c-center'
                      ? 'justify-center'
                      : 'justify-start'
                  }`}
                >
                  <Link
                    to={sectionPath('/admission')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gold text-slate-950 hover:bg-gold-light font-semibold text-sm uppercase tracking-wider transition-colors shadow-lg"
                  >
                    <GraduationCap className="w-4 h-4" />
                    Apply for Admission
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    to={sectionPath('/portal')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/30 text-white hover:bg-slate-900/80 font-medium text-sm uppercase tracking-wider transition-colors"
                  >
                    <FileCheck2 className="w-4 h-4 text-gold-light" />
                    Student Portal
                  </Link>

                  <button
                    type="button"
                    onClick={() => switchSection(isJuniorSection ? 'main' : 'junior')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-950/60 backdrop-blur-md border border-gold/45 text-gold-light hover:bg-gold/20 font-medium text-sm uppercase tracking-wider transition-colors"
                  >
                    <Layers className="w-4 h-4" />
                    {isJuniorSection ? 'Main Section' : 'Junior Section'}
                  </button>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      <style>{`
        .swiper-button-next, .swiper-button-prev { color: #F2D79E !important; }
        .swiper-pagination { bottom: 44px !important; }
        .swiper-pagination-bullet { background: rgba(255,255,255,0.7); }
        .swiper-pagination-bullet-active { background: #D4AF7A !important; }
      `}</style>
    </section>
  );
};

export default HeroCarousel;
