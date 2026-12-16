import { useMemo } from 'react';
import { Quote, Users, UserCheck } from 'lucide-react';
import { schoolApi } from '../services/api';
import { useSchool } from '../context/useSchool';
import { useApiQuery } from '../hooks/useApiQuery';
import SeoHead from '../components/ui/SeoHead';
import { PageHeader, SkeletonCard, EmptyState, ErrorAlert } from '../components/ui/FeedbackStates';
import { AvatarImage } from '../components/ui/SafeImage';
import TeachersDirectory from '../components/faculty/TeachersDirectory';
import { stripHtml } from '../utils/formatters';

const LeadershipPage = () => {
  const { school } = useSchool();
  const tenantId = school.tenantId;

  const { data: leadershipData, loading, error, refetch } = useApiQuery(
    async (signal) => {
      const [pRes, cRes] = await Promise.all([
        schoolApi.getPrincipal(signal, tenantId),
        schoolApi.getManagementCommittee(signal, tenantId),
      ]);
      const list = Array.isArray(cRes?.data) ? cRes.data : [];
      return {
        data: {
          principal: pRes?.data ?? null,
          committee: [...list].sort(
            (a, b) => Number(a.sort_order ?? 999) - Number(b.sort_order ?? 999)
          ),
        },
      };
    },
    { principal: null, committee: [] },
    [tenantId]
  );

  const principal = leadershipData?.principal ?? null;
  const committee = useMemo(() => leadershipData?.committee || [], [leadershipData]);
  const isManagingDirector = Boolean(
    principal?.page_title &&
      principal.page_title.toLowerCase().includes('managing director')
  );

  return (
    <>
      <SeoHead
        title={principal?.page_title || 'Academics & Leadership'}
        description={
          principal?.meta_description ||
          `Meet the Principal, Management Committee, and dedicated teaching & administrative staff of ${school.name}.`
        }
        keywords={principal?.meta_keyword}
      />

      <PageHeader
        eyebrow="Academics & Governance"
        title={principal?.page_title || 'Leadership & Faculty'}
        subtitle="Guided by visionary leadership, an experienced management committee, and passionate subject specialists."
      />

      {/* Principal & Management Committee */}
      <section className="py-12 sm:py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-14">
          {error ? (
            <ErrorAlert message={error} onRetry={refetch} />
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SkeletonCard lines={4} />
              <SkeletonCard lines={4} />
            </div>
          ) : (
            <>
              {/* Principal / Managing Director Section */}
              <div>
                <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
                  {isManagingDirector ? "Managing Director's Message" : "Principal's Message"}
                </p>
                <h2 className="text-3xl font-serif font-semibold text-slate-900 mb-6">
                  {principal?.page_title || "From the Principal's Desk"}
                </h2>

                {principal ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-4 flex flex-col items-center lg:items-start text-center lg:text-left">
                      <AvatarImage
                        src={principal.photo_url}
                        name={principal.name || (isManagingDirector ? 'Managing Director' : 'Principal')}
                        className="w-44 h-44 rounded-2xl border-2 border-gold/40 shadow-md mb-4"
                        textClassName="text-4xl"
                      />
                      <h3 className="text-2xl font-serif font-semibold text-slate-900">
                        {principal.name}
                      </h3>
                      {principal.qualification && (
                        <p className="text-sm font-medium text-gold-dark mt-1">
                          {principal.qualification}
                        </p>
                      )}
                      <p className="text-xs uppercase tracking-wider text-slate-500 mt-1">
                        {isManagingDirector ? 'Managing Director' : 'Principal'}
                      </p>
                    </div>

                    <div className="lg:col-span-8">
                      <Quote className="w-9 h-9 text-gold/50 mb-3" />
                      <div className="text-slate-700 leading-relaxed whitespace-pre-line text-base">
                        {stripHtml(principal.message)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon={UserCheck}
                    title="Principal Profile Pending"
                    description="The Principal's message and profile will appear here as soon as it is published."
                  />
                )}
              </div>

              {/* Management Committee Grid */}
              <div>
                <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
                  School Governance
                </p>
                <h2 className="text-3xl font-serif font-semibold text-slate-900 mb-6">
                  Management Committee
                </h2>

                {committee.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="Management Committee Directory"
                    description="Management committee member profiles are not published yet."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {committee.map((member) => (
                      <div
                        key={member.id}
                        className="bg-slate-50/60 border border-slate-200 rounded-2xl p-6 text-center shadow-sm"
                      >
                        <AvatarImage
                          src={member.photo_url}
                          name={member.name}
                          className="w-24 h-24 rounded-full mx-auto mb-4 border-2 border-gold/30"
                          textClassName="text-2xl"
                        />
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
            </>
          )}
        </div>
      </section>

      {/* Embedded Teachers Directory */}
      <section className="py-12 sm:py-16 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <TeachersDirectory />
        </div>
      </section>
    </>
  );
};

export default LeadershipPage;
