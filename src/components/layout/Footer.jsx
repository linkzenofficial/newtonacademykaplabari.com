import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, ArrowUpRight, GraduationCap, Layers } from 'lucide-react';
import { useSchool } from '../../context/useSchool';
import { SchoolLogo } from '../ui/SafeImage';

const Footer = () => {
  const { school, isJuniorSection, sectionPath, switchSection, contactInfo } = useSchool();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 pt-16 pb-8 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-800/80">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link to={sectionPath('/')} className="inline-flex items-center gap-3 mb-4">
              <SchoolLogo
                src={school.logoUrl}
                fallbackSrc={school.fallbackLogoUrl}
                alt={`${school.name} Logo`}
                className="h-12 w-auto"
              />
              <div>
                <h2 className="text-xl font-serif font-bold text-white leading-tight">
                  {school.name}
                </h2>
                <p className="text-[11px] uppercase tracking-[0.2em] text-gold mt-1">
                  {isJuniorSection ? 'Junior Section' : 'Excellence & Character'}
                </p>
              </div>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              Committed to nurturing holistic student development, intellectual curiosity, and disciplined leadership in Kaplabari, Assam.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to={sectionPath('/admission')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gold text-slate-950 font-semibold text-xs uppercase tracking-wider hover:bg-gold-light transition-colors"
              >
                <GraduationCap className="w-4 h-4" />
                Online Admission
              </Link>
              <button
                type="button"
                onClick={() => switchSection(isJuniorSection ? 'main' : 'junior')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 text-slate-200 hover:border-gold hover:text-gold-light text-xs font-semibold transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                {isJuniorSection ? 'Main Section' : 'Junior Section'}
              </button>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-lg font-serif font-semibold text-white mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to={sectionPath('/')} className="hover:text-gold-light transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to={sectionPath('/news')} className="hover:text-gold-light transition-colors">
                  Notices & Events
                </Link>
              </li>
              <li>
                <Link
                  to={sectionPath('/leadership')}
                  className="hover:text-gold-light transition-colors"
                >
                  Academics & Leadership
                </Link>
              </li>
              <li>
                <Link
                  to={sectionPath('/teachers')}
                  className="hover:text-gold-light transition-colors"
                >
                  Faculty Directory
                </Link>
              </li>
              <li>
                <Link
                  to={sectionPath('/gallery')}
                  className="hover:text-gold-light transition-colors"
                >
                  Photo & Video Gallery
                </Link>
              </li>
              <li>
                <Link
                  to={sectionPath('/contact')}
                  className="hover:text-gold-light transition-colors"
                >
                  Contact & Location
                </Link>
              </li>
            </ul>
          </div>

          {/* Student & Admission Portals */}
          <div>
            <h3 className="text-lg font-serif font-semibold text-white mb-4">Quick Portals</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to={sectionPath('/portal?tab=admit-card')}
                  className="inline-flex items-center gap-1.5 hover:text-gold-light transition-colors"
                >
                  Admit Card Lookup
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                </Link>
              </li>
              <li>
                <Link
                  to={sectionPath('/portal?tab=marksheet')}
                  className="inline-flex items-center gap-1.5 hover:text-gold-light transition-colors"
                >
                  Marksheet Portal
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                </Link>
              </li>
              <li>
                <Link
                  to={sectionPath('/admission')}
                  className="inline-flex items-center gap-1.5 hover:text-gold-light transition-colors"
                >
                  Apply for Admission
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                </Link>
              </li>
              <li>
                <Link
                  to={sectionPath('/admission?tab=status')}
                  className="inline-flex items-center gap-1.5 hover:text-gold-light transition-colors"
                >
                  Admission Status Tracker
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                </Link>
              </li>
              <li>
                <a
                  href="https://admin.newtonacademykaplabari.com/login"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-gold-light hover:text-white transition-colors font-medium"
                >
                  Admin / Staff Login
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-lg font-serif font-semibold text-white mb-4">Contact Campus</h3>
            <ul className="space-y-3.5 text-sm text-slate-400">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-1" />
                <span>{contactInfo.address}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-gold shrink-0" />
                <a href={`tel:${contactInfo.phone}`} className="hover:text-gold-light transition-colors">
                  +91 {contactInfo.phone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <a
                  href={`mailto:${contactInfo.email}`}
                  className="hover:text-gold-light transition-colors break-all"
                >
                  {contactInfo.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; {currentYear} {school.name}. All rights reserved.
          </p>
          <p>
            Design by{' '}
            <a
              href="https://www.linkzen.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold-light hover:text-white font-medium underline decoration-gold/40 underline-offset-4 transition-colors"
            >
              Linkzen Technology
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
