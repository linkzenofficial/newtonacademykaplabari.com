import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { SCHOOL_SECTIONS } from '../../config/school';
import { schoolApi } from '../../services/api';
import { isNonTeachingStaff } from '../../utils/formatters';
import { AvatarImage } from '../ui/SafeImage';
import { SkeletonCard, EmptyState, ErrorAlert } from '../ui/FeedbackStates';

import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const THEME_VARIANTS = {
  main: {
    container:
      'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white border-slate-800',
    badge: 'bg-gold/15 text-gold-light border-gold/40',
    title: 'text-white',
    subtitle: 'text-slate-300',
    link: 'text-gold-light hover:text-white',
    navBtn:
      'bg-white/10 hover:bg-gold hover:text-slate-950 text-white border-white/15',
    card: 'bg-white/95 hover:bg-white text-slate-900 border-white/10 hover:border-gold/60',
    cardHeader:
      'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900',
    avatarRing: 'ring-4 ring-white border-2 border-gold/50',
    deptPill: 'bg-amber-50 text-gold-dark border-gold/30',
    glow: 'bg-gold/15',
    bulletColor: '#D4AF7A',
    bulletInactive: 'rgba(255,255,255,0.35)',
  },
  junior: {
    container:
      'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/60 text-slate-900 border-gold/30',
    badge: 'bg-slate-900 text-gold-light border-slate-800',
    title: 'text-slate-900',
    subtitle: 'text-slate-600',
    link: 'text-gold-dark hover:text-slate-900',
    navBtn:
      'bg-white hover:bg-slate-900 hover:text-white text-slate-800 border-slate-300 shadow-sm',
    card: 'bg-white text-slate-900 border-slate-200/90 hover:border-gold',
    cardHeader:
      'bg-gradient-to-r from-amber-100/90 via-amber-50 to-orange-100/80',
    avatarRing: 'ring-4 ring-white border-2 border-gold/60',
    deptPill: 'bg-slate-900 text-gold-light border-slate-800',
    glow: 'bg-amber-300/20',
    bulletColor: '#B08B57',
    bulletInactive: 'rgba(15,23,42,0.2)',
  },
};

const SectionTeacherCarousel = ({
  variant = 'main',
  title,
  subtitle,
  badge,
  directoryLink,
  teachers = [],
  loading = false,
  error = null,
  onRetry,
  onSelectTeacher,
  delay = 3200,
}) => {
  const swiperRef = useRef(null);
  const theme = THEME_VARIANTS[variant];
  const paginationClass = `teacher-pagination-${variant}`;

  return (
    <div
      className={`relative rounded-[2rem] border p-6 sm:p-8 lg:p-10 overflow-hidden shadow-lg ${theme.container}`}
    >
      {/* Subtle Decorative Glow */}
      <div
        className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[110px] pointer-events-none ${theme.glow}`}
      />

      {/* Header Row with External Navigation Controls */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full border ${theme.badge}`}
            >
              <Sparkles className="w-3 h-3" />
              {badge}
            </span>
            {teachers.length > 0 && (
              <span
                className={`text-[11px] font-medium px-2.5 py-1 rounded-full border ${
                  variant === 'main'
                    ? 'border-white/15 text-slate-300 bg-white/5'
                    : 'border-slate-200 text-slate-600 bg-white/80'
                }`}
              >
                {teachers.length} Educators &bull; Auto-Sliding
              </span>
            )}
          </div>

          <h3 className={`text-2xl sm:text-3xl font-serif font-bold ${theme.title}`}>
            {title}
          </h3>
          {subtitle && (
            <p className={`text-xs sm:text-sm mt-1 ${theme.subtitle}`}>{subtitle}</p>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4">
          <Link
            to={directoryLink}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${theme.link}`}
          >
            Full Directory
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          {teachers.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => swiperRef.current?.slidePrev()}
                aria-label={`Previous ${title}`}
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${theme.navBtn}`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => swiperRef.current?.slideNext()}
                aria-label={`Next ${title}`}
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${theme.navBtn}`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10">
        {error ? (
          <ErrorAlert message={error} onRetry={onRetry} />
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </div>
        ) : teachers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Content syncing soon"
            description="Staff profiles for this section will appear automatically once the local CMS bundle is synced."
          />
        ) : (
          <>
            <Swiper
              onSwiper={(swiper) => {
                swiperRef.current = swiper;
              }}
              modules={[Autoplay, Navigation, Pagination]}
              spaceBetween={20}
              slidesPerView={1}
              breakpoints={{
                640: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
                1280: { slidesPerView: 4 },
              }}
              autoplay={{
                delay,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }}
              loop={teachers.length > 4}
              pagination={{
                el: `.${paginationClass}`,
                clickable: true,
              }}
              className="!pb-2"
            >
              {teachers.map((teacher) => (
                <SwiperSlide key={`${variant}-${teacher.id}`} className="!h-auto py-1">
                  <button
                    type="button"
                    onClick={() => onSelectTeacher(teacher)}
                    className={`w-full h-full text-left rounded-2xl border overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col group ${theme.card}`}
                  >
                    {/* Creative Top Ribbon */}
                    <div className={`h-16 relative z-0 overflow-hidden ${theme.cardHeader}`}>
                      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,#D4AF7A,transparent_65%)]" />
                      {teacher.department_name && (
                        <span
                          className={`absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${theme.deptPill}`}
                        >
                          {teacher.department_name}
                        </span>
                      )}
                    </div>

                    {/* Overlapping Portrait + Details */}
                    <div className="px-5 pb-5 -mt-10 relative z-10 flex-1 flex flex-col">
                      <AvatarImage
                        src={teacher.photo_url}
                        name={teacher.name}
                        className={`w-20 h-20 rounded-2xl shadow-md mb-3.5 bg-white ${theme.avatarRing}`}
                        textClassName="text-xl"
                      />

                      <h4 className="text-xl font-serif font-bold text-slate-900 group-hover:text-gold-dark transition-colors leading-snug line-clamp-1">
                        {teacher.name}
                      </h4>

                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {teacher.role_name && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900 text-white">
                            {teacher.role_name}
                          </span>
                        )}
                        <span className="text-xs font-medium text-slate-500 truncate">
                          {teacher.designation_name || 'Faculty Member'}
                        </span>
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs mt-auto">
                        <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium truncate">
                          <GraduationCap className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                          <span className="truncate">
                            {teacher.qualification || 'Educator'}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-dark opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0">
                          Profile
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </button>
                </SwiperSlide>
              ))}
            </Swiper>

            {/* Dedicated Pagination Container Below Cards (Zero Overlap) */}
            <div
              className={`${paginationClass} mt-6 flex items-center justify-center gap-1.5`}
            />
          </>
        )}
      </div>

      <style>{`
        .${paginationClass} .swiper-pagination-bullet {
          width: 8px;
          height: 8px;
          border-radius: 9999px;
          background: ${theme.bulletInactive};
          opacity: 1;
          transition: all 0.25s ease;
          cursor: pointer;
        }
        .${paginationClass} .swiper-pagination-bullet-active {
          width: 24px;
          background: ${theme.bulletColor};
        }
      `}</style>
    </div>
  );
};

const HomeTeachersAutoSlider = ({
  mainTeachers = [],
  mainLoading = false,
  mainError = null,
  onRetryMain,
  juniorTeachers = [],
  juniorLoading = false,
  juniorError = null,
  onRetryJunior,
}) => {
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  const openProfile = async (teacher, tenantId, sectionLabel) => {
    setSelectedTeacher({ ...teacher, _sectionLabel: sectionLabel });
    setDetailLoading(true);
    setDetailError(null);
    try {
      const res = await schoolApi.getTeacherById(teacher.id, undefined, tenantId);
      if (res?.data) {
        setSelectedTeacher({ ...res.data, _sectionLabel: sectionLabel });
      }
    } catch (err) {
      setDetailError(err.message || 'Could not load full teacher profile.');
    } finally {
      setDetailLoading(false);
    }
  };

  const mainTeaching = mainTeachers.filter((t) => !isNonTeachingStaff(t));
  const juniorTeaching = juniorTeachers.filter((t) => !isNonTeachingStaff(t));
  const nonTeachingStaff = [
    ...mainTeachers
      .filter((t) => isNonTeachingStaff(t))
      .map((t) => ({
        ...t,
        _tenantId: SCHOOL_SECTIONS.main.tenantId,
        _sectionName: SCHOOL_SECTIONS.main.name,
        _sectionBadge: 'Main Section',
      })),
    ...juniorTeachers
      .filter((t) => isNonTeachingStaff(t))
      .map((t) => ({
        ...t,
        _tenantId: SCHOOL_SECTIONS.junior.tenantId,
        _sectionName: SCHOOL_SECTIONS.junior.name,
        _sectionBadge: 'Junior Section',
      })),
  ];

  return (
    <section className="py-16 sm:py-20 bg-white border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
              Meet Our Educators & Staff
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-slate-900">
              Faculty & Support Staff Across Both Sections
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              Teaching faculty from both our Main Section and Junior Section, plus our dedicated non-teaching and support staff. Click any card to view full details.
            </p>
          </div>
          <Link
            to="/teachers"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:border-gold hover:text-gold-dark transition-colors shrink-0 self-start md:self-auto"
          >
            Browse All Staff
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Main Section Teachers Auto-Slider */}
        <SectionTeacherCarousel
          variant="main"
          title={`${SCHOOL_SECTIONS.main.name} — Teaching Faculty`}
          subtitle="Senior & Upper Wing Subject Specialists"
          badge="Main Section • ID #8"
          directoryLink="/teachers"
          teachers={mainTeaching}
          loading={mainLoading}
          error={mainError}
          onRetry={onRetryMain}
          delay={3200}
          onSelectTeacher={(teacher) =>
            openProfile(teacher, SCHOOL_SECTIONS.main.tenantId, SCHOOL_SECTIONS.main.name)
          }
        />

        {/* Junior Section Teachers Auto-Slider */}
        <SectionTeacherCarousel
          variant="junior"
          title={`${SCHOOL_SECTIONS.junior.name} — Teaching Faculty`}
          subtitle="Foundational & Primary Learning Mentors"
          badge="Junior Section • ID #21"
          directoryLink="/newton-academy-junior-section/teachers"
          teachers={juniorTeaching}
          loading={juniorLoading}
          error={juniorError}
          onRetry={onRetryJunior}
          delay={3800}
          onSelectTeacher={(teacher) =>
            openProfile(teacher, SCHOOL_SECTIONS.junior.tenantId, SCHOOL_SECTIONS.junior.name)
          }
        />

        {/* Non-Teaching & Support Staff Section */}
        <div className="bg-slate-50 rounded-[2rem] border border-slate-200/90 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-900 text-gold-light mb-2">
                School Support Wing
              </span>
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
                Non-Teaching &amp; Support Staff
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Administrative, Grade-IV, and campus support personnel across Newton Academy.
              </p>
            </div>
            <Link
              to="/teachers"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-dark hover:text-slate-900 transition-colors shrink-0"
            >
              View Directory
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {mainLoading || juniorLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <SkeletonCard lines={2} />
            </div>
          ) : nonTeachingStaff.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No Non-Teaching Staff Published"
              description="Non-teaching and administrative staff members will appear here once published via the school staff API."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {nonTeachingStaff.map((staff) => (
                <button
                  key={`${staff._tenantId}-${staff.id}`}
                  type="button"
                  onClick={() => openProfile(staff, staff._tenantId, staff._sectionName)}
                  className="text-left bg-white rounded-2xl border border-slate-200/90 hover:border-gold p-5 shadow-sm hover:shadow-md transition-all flex items-center gap-4 group"
                >
                  <AvatarImage
                    src={staff.photo_url}
                    name={staff.name}
                    className="w-16 h-16 rounded-2xl border border-gold/40"
                    textClassName="text-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {staff._sectionBadge}
                      </span>
                      {staff.role_name && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900 text-white">
                          {staff.role_name}
                        </span>
                      )}
                      {staff.department_name && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-gold-dark border border-gold/25">
                          {staff.department_name}
                        </span>
                      )}
                    </div>
                    <h4 className="text-lg font-serif font-bold text-slate-900 group-hover:text-gold-dark transition-colors truncate">
                      {staff.name}
                    </h4>
                    <p className="text-xs text-slate-500 truncate">
                      {staff.designation_name || 'Support Staff'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Teacher Profile Modal */}
      {selectedTeacher && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTeacher(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 sm:p-8 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedTeacher(null)}
              aria-label="Close teacher profile"
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-500"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 mb-6">
              <AvatarImage
                src={selectedTeacher.photo_url}
                name={selectedTeacher.name}
                className="w-24 h-24 rounded-2xl border-2 border-gold/30"
                textClassName="text-2xl"
              />
              <div className="text-center sm:text-left">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full mb-1.5">
                  {selectedTeacher._sectionLabel}
                </span>
                {selectedTeacher.department_name && (
                  <span className="ml-1.5 inline-block text-[11px] font-semibold uppercase tracking-wider text-gold-dark bg-amber-50 border border-gold/25 px-2.5 py-0.5 rounded-full mb-1.5">
                    {selectedTeacher.department_name}
                  </span>
                )}
                <h3 className="text-2xl font-serif font-semibold text-slate-900">
                  {selectedTeacher.name}
                </h3>
                {selectedTeacher.designation_name && (
                  <p className="text-sm text-slate-600 mt-0.5">
                    {selectedTeacher.designation_name}
                  </p>
                )}
              </div>
            </div>

            {detailLoading && (
              <p className="text-xs text-slate-400 mb-3">Refreshing profile details...</p>
            )}
            {detailError && <ErrorAlert message={detailError} />}

            <div className="space-y-3 bg-slate-50 rounded-2xl p-4 border border-slate-200/80 text-sm">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400 block">
                    Qualification
                  </span>
                  <span className="font-medium text-slate-800">
                    {selectedTeacher.qualification || 'Not specified'}
                  </span>
                </div>
              </div>

              {(selectedTeacher.total_experience || selectedTeacher.experience_details) && (
                <div className="flex items-start gap-3">
                  <Briefcase className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs uppercase tracking-wider text-slate-400 block">
                      Experience
                    </span>
                    <span className="font-medium text-slate-800">
                      {[selectedTeacher.total_experience, selectedTeacher.experience_details]
                        .filter(Boolean)
                        .join(' — ')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default HomeTeachersAutoSlider;
