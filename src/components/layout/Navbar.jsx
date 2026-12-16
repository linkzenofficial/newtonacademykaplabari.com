import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Phone,
  Mail,
  ArrowRight,
  Sparkles,
  LogIn,
  GraduationCap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSchool } from '../../context/useSchool';
import { SchoolLogo } from '../ui/SafeImage';

const navItems = [
  { name: 'Home', to: '/' },
  { name: 'Notices', to: '/news' },
  { name: 'Academics & Leadership', to: '/leadership' },
  { name: 'Gallery', to: '/gallery' },
  { name: 'Admission', to: '/admission' },
  { name: 'Student Portal', to: '/portal' },
  { name: 'Contact', to: '/contact' },
];

const Navbar = () => {
  const { school, isJuniorSection, sectionPath, switchSection, contactInfo } = useSchool();
  const [openMenuPath, setOpenMenuPath] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const isMobileMenuOpen = openMenuPath === location.pathname;

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-50 no-print">
      {/* Slim Top Utility Ribbon */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-slate-300 text-[11px] border-b border-gold/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-9 flex items-center justify-between gap-3">
          {/* Contact Pills */}
          <div className="hidden lg:flex items-center gap-5">
            <a
              href={`tel:${contactInfo.phone}`}
              className="inline-flex items-center gap-1.5 hover:text-gold-light transition-colors"
            >
              <Phone className="w-3 h-3 text-gold" />
              <span>+91 {contactInfo.phone}</span>
            </a>
            <span className="w-1 h-1 rounded-full bg-gold/40" />
            <a
              href={`mailto:${contactInfo.email}`}
              className="inline-flex items-center gap-1.5 hover:text-gold-light transition-colors"
            >
              <Mail className="w-3 h-3 text-gold" />
              <span>{contactInfo.email}</span>
            </a>
          </div>

          {/* Section Switcher Pill */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 uppercase tracking-widest text-[10px] text-gold-light/80 font-semibold">
              <Sparkles className="w-3 h-3 text-gold" />
              Campus
            </span>
            <div className="inline-flex rounded-full bg-white/10 p-0.5 border border-white/10 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => switchSection('main')}
                className={`px-3 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                  !isJuniorSection
                    ? 'bg-gradient-to-r from-gold-dark via-gold to-gold-light text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Main Section
              </button>
              <button
                type="button"
                onClick={() => switchSection('junior')}
                className={`px-3 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                  isJuniorSection
                    ? 'bg-gradient-to-r from-gold-dark via-gold to-gold-light text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Junior Section
              </button>
            </div>
          </div>

          {/* Quick Portal Links */}
          <div className="hidden md:flex items-center gap-3 text-[11px]">
            <Link
              to={sectionPath('/admission?tab=status')}
              className="hover:text-gold-light transition-colors"
            >
              Track Status
            </Link>
            <span className="text-slate-600">&bull;</span>
            <Link
              to={sectionPath('/portal?tab=admit-card')}
              className="hover:text-gold-light transition-colors"
            >
              Admit Card
            </Link>
            <span className="text-slate-600">&bull;</span>
            <Link
              to={sectionPath('/portal?tab=marksheet')}
              className="hover:text-gold-light transition-colors"
            >
              Marksheet
            </Link>
          </div>
        </div>
      </div>

      {/* Main Glassmorphic Navigation Bar */}
      <nav
        className={`transition-all duration-300 border-b ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-xl border-gold/25 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.15)]'
            : 'bg-white/95 backdrop-blur-lg border-slate-200/80 shadow-sm'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 lg:h-[74px] flex items-center justify-between gap-3">
          {/* Crest & Brand Identity */}
          <Link to={sectionPath('/')} className="flex items-center gap-3 shrink-0 group">
            <div className="p-1 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-gold/30 shadow-sm group-hover:border-gold transition-colors">
              <SchoolLogo
                src={school.logoUrl}
                fallbackSrc={school.fallbackLogoUrl}
                alt={`${school.name} Logo`}
                className="h-9 lg:h-11 w-auto"
              />
            </div>
            <div className="leading-tight min-w-0">
              <div className="flex items-center gap-2">
                <span className="block text-base sm:text-lg xl:text-xl font-serif font-bold tracking-tight text-slate-900 group-hover:text-gold-dark transition-colors truncate">
                  {school.name}
                </span>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-gold-dark font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-gold inline-block" />
                {isJuniorSection ? 'Junior Wing • Kaplabari' : 'Kaplabari, Assam'}
              </span>
            </div>
          </Link>

          {/* Floating Capsule Desktop Navigation */}
          <div className="hidden xl:flex items-center gap-1 bg-slate-100/85 border border-slate-200/90 rounded-full p-1 shadow-inner">
            {navItems.map((link) => (
              <NavLink
                key={link.to}
                to={sectionPath(link.to)}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-[12.5px] font-medium tracking-wide transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-gold-light shadow-sm font-semibold'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/80'
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="https://admin.newtonacademykaplabari.com/login"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300/90 bg-white text-slate-800 hover:border-slate-900 hover:bg-slate-50 transition-all text-xs font-semibold tracking-wide whitespace-nowrap shadow-sm"
            >
              <LogIn className="w-3.5 h-3.5 text-gold-dark" />
              Login
            </a>

            <Link
              to={sectionPath('/admission')}
              className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-gold-light hover:from-gold-dark hover:via-gold hover:to-gold-dark hover:text-slate-950 transition-all duration-300 text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg whitespace-nowrap group"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Apply Now
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <button
              type="button"
              onClick={() =>
                setOpenMenuPath((prev) =>
                  prev === location.pathname ? null : location.pathname
                )
              }
              className="xl:hidden p-2.5 rounded-full border border-slate-200 bg-white text-slate-800 hover:border-gold hover:text-gold-dark transition-colors shadow-sm"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="xl:hidden bg-white/95 backdrop-blur-xl border-t border-slate-200 overflow-hidden shadow-2xl"
            >
              <div className="px-4 sm:px-6 py-5 flex flex-col gap-1.5">
                {navItems.map((link) => (
                  <NavLink
                    key={link.to}
                    to={sectionPath(link.to)}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `px-4 py-3 rounded-2xl text-sm font-medium transition-all flex items-center justify-between ${
                        isActive
                          ? 'bg-slate-900 text-gold-light font-semibold shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    <span>{link.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                  </NavLink>
                ))}

                <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Link
                    to={sectionPath('/admission')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-slate-900 to-slate-800 text-gold-light font-bold uppercase tracking-wider text-xs shadow-md"
                  >
                    <GraduationCap className="w-4 h-4" />
                    Apply Now
                  </Link>
                  <a
                    href="https://admin.newtonacademykaplabari.com/login"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-slate-300 text-slate-800 hover:border-gold font-semibold uppercase tracking-wider text-xs"
                  >
                    <LogIn className="w-4 h-4 text-gold-dark" />
                    Admin / Staff Login
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
};

export default Navbar;
