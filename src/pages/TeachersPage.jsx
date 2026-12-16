import SeoHead from '../components/ui/SeoHead';
import { PageHeader } from '../components/ui/FeedbackStates';
import TeachersDirectory from '../components/faculty/TeachersDirectory';
import { useSchool } from '../context/useSchool';

const TeachersPage = () => {
  const { school } = useSchool();

  return (
    <>
      <SeoHead
        title="Faculty & Staff Directory"
        description={`Explore ${school.name}'s qualified teaching faculty and school staff across all roles and academic departments.`}
      />

      <PageHeader
        eyebrow="Academic Faculty & Staff"
        title="Teachers & Staff Directory"
        subtitle="Meet our experienced educators and school staff dedicated to supporting students across every department."
      />

      <section className="py-12 sm:py-16 bg-[#FAFAFA] min-h-[55vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <TeachersDirectory showHeading={false} />
        </div>
      </section>
    </>
  );
};

export default TeachersPage;
