import { useMemo } from 'react';
import { SCHOOL_SECTIONS } from '../config/school';
import { schoolApi } from '../services/api';
import { useSchool } from '../context/useSchool';
import { useApiQuery } from '../hooks/useApiQuery';
import SeoHead from '../components/ui/SeoHead';
import HeroCarousel from '../components/home/HeroCarousel';
import HomeQuickPortals from '../components/home/HomeQuickPortals';
import HomeTeachersAutoSlider from '../components/home/HomeTeachersAutoSlider';
import HomeNoticesSection from '../components/home/HomeNoticesSection';
import HomeToppersSection from '../components/home/HomeToppersSection';
import {
  HomePrincipalHighlight,
  HomeCommitteePreview,
} from '../components/home/HomeLeadershipSections';
import HomeTestimonialsAndFaq from '../components/home/HomeTestimonialsAndFaq';

function tagItems(items, badge) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({ ...item, _sectionBadge: badge }));
}

const HomePage = () => {
  const { school, isJuniorSection } = useSchool();
  const mainId = SCHOOL_SECTIONS.main.tenantId;
  const juniorId = SCHOOL_SECTIONS.junior.tenantId;

  // Fetch both sections in parallel so all details from both wings show on Home
  const mainHome = useApiQuery(
    async (signal) => {
      const [
        slidersRes,
        newsRes,
        resultsRes,
        principalRes,
        committeeRes,
        testimonialsRes,
        faqsRes,
        teachersRes,
      ] = await Promise.allSettled([
        schoolApi.getSliders(signal, mainId),
        schoolApi.getNews(signal, mainId),
        schoolApi.getAcademicResults(signal, mainId),
        schoolApi.getPrincipal(signal, mainId),
        schoolApi.getManagementCommittee(signal, mainId),
        schoolApi.getTestimonials(signal, mainId),
        schoolApi.getFaqs(signal, mainId),
        schoolApi.getAllTeachers(signal, mainId),
      ]);

      return {
        data: {
          sliders: slidersRes.status === 'fulfilled' ? slidersRes.value?.data || [] : [],
          news: newsRes.status === 'fulfilled' ? newsRes.value?.data || [] : [],
          results: resultsRes.status === 'fulfilled' ? resultsRes.value?.data || [] : [],
          principal: principalRes.status === 'fulfilled' ? principalRes.value?.data ?? null : null,
          committee: committeeRes.status === 'fulfilled' ? committeeRes.value?.data || [] : [],
          testimonials:
            testimonialsRes.status === 'fulfilled' ? testimonialsRes.value?.data || [] : [],
          faqs: faqsRes.status === 'fulfilled' ? faqsRes.value?.data || [] : [],
          teachers:
            teachersRes.status === 'fulfilled' ? teachersRes.value?.data?.teachers || [] : [],
        },
      };
    },
    null,
    [mainId]
  );

  const juniorHome = useApiQuery(
    async (signal) => {
      const [
        slidersRes,
        newsRes,
        resultsRes,
        principalRes,
        committeeRes,
        testimonialsRes,
        faqsRes,
        teachersRes,
      ] = await Promise.allSettled([
        schoolApi.getSliders(signal, juniorId),
        schoolApi.getNews(signal, juniorId),
        schoolApi.getAcademicResults(signal, juniorId),
        schoolApi.getPrincipal(signal, juniorId),
        schoolApi.getManagementCommittee(signal, juniorId),
        schoolApi.getTestimonials(signal, juniorId),
        schoolApi.getFaqs(signal, juniorId),
        schoolApi.getAllTeachers(signal, juniorId),
      ]);

      return {
        data: {
          sliders: slidersRes.status === 'fulfilled' ? slidersRes.value?.data || [] : [],
          news: newsRes.status === 'fulfilled' ? newsRes.value?.data || [] : [],
          results: resultsRes.status === 'fulfilled' ? resultsRes.value?.data || [] : [],
          principal: principalRes.status === 'fulfilled' ? principalRes.value?.data ?? null : null,
          committee: committeeRes.status === 'fulfilled' ? committeeRes.value?.data || [] : [],
          testimonials:
            testimonialsRes.status === 'fulfilled' ? testimonialsRes.value?.data || [] : [],
          faqs: faqsRes.status === 'fulfilled' ? faqsRes.value?.data || [] : [],
          teachers:
            teachersRes.status === 'fulfilled' ? teachersRes.value?.data?.teachers || [] : [],
        },
      };
    },
    null,
    [juniorId]
  );

  const combinedSliders = useMemo(() => {
    const m = mainHome.data?.sliders || [];
    const j = juniorHome.data?.sliders || [];
    return isJuniorSection ? [...j, ...m] : [...m, ...j];
  }, [mainHome.data, juniorHome.data, isJuniorSection]);

  const combinedNews = useMemo(() => {
    const m = tagItems(mainHome.data?.news, 'Main Section');
    const j = tagItems(juniorHome.data?.news, 'Junior Section');
    return isJuniorSection ? [...j, ...m] : [...m, ...j];
  }, [mainHome.data, juniorHome.data, isJuniorSection]);

  const combinedResults = useMemo(() => {
    const m = tagItems(mainHome.data?.results, 'Main Section');
    const j = tagItems(juniorHome.data?.results, 'Junior Section');
    return isJuniorSection ? [...j, ...m] : [...m, ...j];
  }, [mainHome.data, juniorHome.data, isJuniorSection]);

  const combinedCommittee = useMemo(() => {
    const m = tagItems(mainHome.data?.committee, 'Main Section');
    const j = tagItems(juniorHome.data?.committee, 'Junior Section');
    return isJuniorSection ? [...j, ...m] : [...m, ...j];
  }, [mainHome.data, juniorHome.data, isJuniorSection]);

  const combinedTestimonials = useMemo(() => {
    const m = mainHome.data?.testimonials || [];
    const j = juniorHome.data?.testimonials || [];
    return isJuniorSection ? [...j, ...m] : [...m, ...j];
  }, [mainHome.data, juniorHome.data, isJuniorSection]);

  const combinedFaqs = useMemo(() => {
    const m = mainHome.data?.faqs || [];
    const j = juniorHome.data?.faqs || [];
    return isJuniorSection ? [...j, ...m] : [...m, ...j];
  }, [mainHome.data, juniorHome.data, isJuniorSection]);

  const anyLoading = mainHome.loading && juniorHome.loading;
  const activePrincipal = isJuniorSection
    ? juniorHome.data?.principal || mainHome.data?.principal
    : mainHome.data?.principal || juniorHome.data?.principal;

  return (
    <>
      <SeoHead
        title="Home"
        description={`Welcome to ${school.name}, ${school.contact.address}. View both Main Section and Junior Section details, auto-sliding faculty, notices, toppers, section-wise admissions, and student portals.`}
        keywords={
          activePrincipal?.meta_keyword ||
          'Newton Academy, Newton Academy Junior Section, Kaplabari, Assam, Admission, Marksheet'
        }
      />

      <HeroCarousel sliders={combinedSliders} loading={anyLoading} />
      <HomeQuickPortals />
      <HomePrincipalHighlight principal={activePrincipal} loading={anyLoading} />

      {/* Both Sections Teachers Auto-Sliding on Home */}
      <HomeTeachersAutoSlider
        mainTeachers={mainHome.data?.teachers || []}
        mainLoading={mainHome.loading}
        mainError={mainHome.error}
        onRetryMain={mainHome.refetch}
        juniorTeachers={juniorHome.data?.teachers || []}
        juniorLoading={juniorHome.loading}
        juniorError={juniorHome.error}
        onRetryJunior={juniorHome.refetch}
      />

      <HomeNoticesSection
        news={combinedNews}
        loading={anyLoading}
        error={mainHome.error && juniorHome.error ? mainHome.error : null}
        onRetry={() => {
          mainHome.refetch();
          juniorHome.refetch();
        }}
      />

      <HomeToppersSection
        results={combinedResults}
        loading={anyLoading}
        error={mainHome.error && juniorHome.error ? mainHome.error : null}
        onRetry={() => {
          mainHome.refetch();
          juniorHome.refetch();
        }}
      />

      <HomeCommitteePreview
        committee={combinedCommittee}
        loading={anyLoading}
        error={mainHome.error && juniorHome.error ? mainHome.error : null}
        onRetry={() => {
          mainHome.refetch();
          juniorHome.refetch();
        }}
      />

      <HomeTestimonialsAndFaq
        testimonials={combinedTestimonials}
        faqs={combinedFaqs}
        loadingTestimonials={anyLoading}
        loadingFaqs={anyLoading}
        testimonialsError={mainHome.error && juniorHome.error ? mainHome.error : null}
        faqsError={mainHome.error && juniorHome.error ? mainHome.error : null}
        onRetryTestimonials={() => {
          mainHome.refetch();
          juniorHome.refetch();
        }}
        onRetryFaqs={() => {
          mainHome.refetch();
          juniorHome.refetch();
        }}
      />
    </>
  );
};

export default HomePage;
