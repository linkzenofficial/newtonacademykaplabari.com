import { useEffect, useState, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  SCHOOL_SECTIONS,
  buildSectionPath,
  getSectionByPathname,
  stripSectionPrefix,
} from '../config/school';
import { schoolApi, setActiveTenantId } from '../services/api';
import { SchoolContext } from './schoolContextObject';

export const SchoolProvider = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const school = useMemo(
    () => getSectionByPathname(location.pathname),
    [location.pathname]
  );

  // Keep API client default tenant synchronized with active section
  setActiveTenantId(school.tenantId);

  const [contactByTenant, setContactByTenant] = useState({});
  const [metaByTenant, setMetaByTenant] = useState({});
  const [contactLoading, setContactLoading] = useState(true);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' });

  useEffect(() => {
    setActiveTenantId(school.tenantId);
    const controller = new AbortController();

    Promise.resolve()
      .then(() => schoolApi.getContact(controller.signal, school.tenantId))
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res?.data) {
          setContactByTenant((prev) => ({
            ...prev,
            [school.tenantId]: res.data,
          }));
        }
        if (res?.meta && Object.keys(res.meta).length > 0) {
          setMetaByTenant((prev) => ({
            ...prev,
            [school.tenantId]: res.meta,
          }));
        }
      })
      .catch(() => {
        // Keep section defaults silently
      })
      .finally(() => {
        if (!controller.signal.aborted) setContactLoading(false);
      });

    return () => controller.abort();
  }, [school.tenantId]);

  const contactInfo = useMemo(() => {
    const remoteContact = contactByTenant[school.tenantId] || {};
    return {
      address: remoteContact.address || school.contact.address,
      phone: remoteContact.phone || school.contact.phone,
      email: remoteContact.email || school.contact.email,
      page_title: remoteContact.page_title || 'Contact Us',
      box_title: remoteContact.box_title || '',
      box_description: remoteContact.box_description || '',
      box_image_url: remoteContact.box_image_url ?? null,
      form_title: remoteContact.form_title || 'Send Us a Message',
      submit_text: remoteContact.submit_text || 'Send Message',
      map_iframe: remoteContact.map_iframe || '',
      meta_keyword: remoteContact.meta_keyword || '',
      meta_description: remoteContact.meta_description || '',
    };
  }, [contactByTenant, school.tenantId, school.contact]);

  const sectionPath = useCallback(
    (subPath = '/') => buildSectionPath(school, subPath),
    [school]
  );

  const switchSection = useCallback(
    (targetKey) => {
      const targetSection =
        targetKey === 'junior' ? SCHOOL_SECTIONS.junior : SCHOOL_SECTIONS.main;
      const cleanSubPath = stripSectionPrefix(location.pathname);
      const nextPath = buildSectionPath(targetSection, cleanSubPath);
      navigate(`${nextPath}${location.search}`);
    },
    [location.pathname, location.search, navigate]
  );

  const showToast = useCallback((message, type = 'success') => {
    setToast({ isVisible: true, message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  }, []);

  const effectiveSchool = useMemo(() => {
    const syncedMeta = metaByTenant[school.tenantId];
    if (syncedMeta?.school_logo_url) {
      return {
        ...school,
        logoUrl: syncedMeta.school_logo_url,
      };
    }
    return school;
  }, [school, metaByTenant]);

  return (
    <SchoolContext.Provider
      value={{
        school: effectiveSchool,
        sections: SCHOOL_SECTIONS,
        isJuniorSection: school.key === 'junior',
        sectionPath,
        switchSection,
        contactInfo,
        contactLoading,
        toast,
        showToast,
        hideToast,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
};
