import { Link } from 'react-router-dom';
import { GraduationCap, ClipboardCheck, IdCard, FileSpreadsheet, ArrowRight } from 'lucide-react';
import { useSchool } from '../../context/useSchool';

const portals = [
  {
    title: 'Online Admission',
    description: 'Submit new admission applications with document uploads and class selection.',
    to: '/admission',
    icon: GraduationCap,
    accent: 'bg-amber-50 text-gold-dark border-gold/30',
  },
  {
    title: 'Admission Status',
    description: 'Track your submitted application status using your reference number.',
    to: '/admission?tab=status',
    icon: ClipboardCheck,
    accent: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    title: 'Admit Card Lookup',
    description: 'Fetch and print official examination admit cards and timetables.',
    to: '/portal?tab=admit-card',
    icon: IdCard,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    title: 'Marksheet Portal',
    description: 'View subject-wise marks, grades, rank, and download official PDF marksheets.',
    to: '/portal?tab=marksheet',
    icon: FileSpreadsheet,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
];

const HomeQuickPortals = () => {
  const { sectionPath } = useSchool();
  return (
    <section className="relative z-20 -mt-8 sm:-mt-10 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {portals.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to={sectionPath(item.to)}
                className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-md hover:shadow-xl hover:border-gold/50 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${item.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-serif font-semibold text-slate-900 group-hover:text-gold-dark transition-colors mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-dark">
                  <span>Open Portal</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HomeQuickPortals;
