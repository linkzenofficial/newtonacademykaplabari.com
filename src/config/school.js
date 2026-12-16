const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://api.nextvalley.in/api/frontend'
).replace(/\/+$/, '');

const MAIN_LOCAL_BASE = (
  import.meta.env.VITE_CMS_LOCAL_BASE_PATH || '/cms-sync'
).replace(/\/+$/, '');

const JUNIOR_LOCAL_BASE = (
  import.meta.env.VITE_JUNIOR_CMS_LOCAL_BASE_PATH || '/cms-sync-junior'
).replace(/\/+$/, '');

const SHARED_CONTACT = {
  email: 'office@newtonacademykaplabari.com',
  phone: '7002927973',
  address: 'Bartala, No.1.Kaplabari, Assam 781138',
};

export const SCHOOL_SECTIONS = {
  main: {
    key: 'main',
    label: 'Main Section',
    badge: 'Senior / Main Campus',
    name: 'Newton Academy',
    shortName: 'Newton Academy',
    tenantId: Number(import.meta.env.VITE_TENANT_ID || 8),
    urlAlias: '/newton-academy',
    basePath: '',
    localBasePath: MAIN_LOCAL_BASE,
    apiBaseUrl: API_BASE_URL,
    contact: SHARED_CONTACT,
    logoUrl: 'https://api.nextvalley.in/uploads/app_image/logo-8.png?v=1797159664',
    fallbackLogoUrl: '/logo-small-15.png',
  },
  junior: {
    key: 'junior',
    label: 'Junior Section',
    badge: 'Junior Section',
    name: 'Newton Academy - Junior Section',
    shortName: 'Newton Academy - Junior Section',
    tenantId: Number(import.meta.env.VITE_JUNIOR_TENANT_ID || 21),
    urlAlias: '/newton-academy-junior-section',
    basePath: '/newton-academy-junior-section',
    localBasePath: JUNIOR_LOCAL_BASE,
    apiBaseUrl: API_BASE_URL,
    contact: SHARED_CONTACT,
    logoUrl: 'https://api.nextvalley.in/uploads/app_image/logo-21.png?v=1797181363',
    fallbackLogoUrl: '/logo-small-15.png',
  },
};

export const SCHOOL_CONFIG = SCHOOL_SECTIONS.main;

export function getSectionByTenantId(tenantId) {
  const numeric = Number(tenantId);
  if (numeric === SCHOOL_SECTIONS.junior.tenantId) {
    return SCHOOL_SECTIONS.junior;
  }
  return SCHOOL_SECTIONS.main;
}

export function getSectionByPathname(pathname = '/') {
  if (
    pathname === '/newton-academy-junior-section' ||
    pathname.startsWith('/newton-academy-junior-section/')
  ) {
    return SCHOOL_SECTIONS.junior;
  }
  return SCHOOL_SECTIONS.main;
}

export function stripSectionPrefix(pathname = '/') {
  if (pathname.startsWith('/newton-academy-junior-section')) {
    const rest = pathname.slice('/newton-academy-junior-section'.length);
    return rest || '/';
  }
  if (pathname.startsWith('/newton-academy')) {
    const rest = pathname.slice('/newton-academy'.length);
    return rest || '/';
  }
  return pathname || '/';
}

export function buildSectionPath(section, subPath = '/') {
  const cleanSub = subPath.startsWith('/') ? subPath : `/${subPath}`;
  const base = section?.basePath || '';
  if (!base) return cleanSub;
  return cleanSub === '/' ? base : `${base}${cleanSub}`;
}
