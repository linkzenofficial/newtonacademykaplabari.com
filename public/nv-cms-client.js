/**
 * Next Valley — Tenant Website Local-Only Static CMS SDK (nv-cms-client.js)
 *
 * Reads all static CMS sections & synced images EXCLUSIVELY from the tenant's local
 * /cms-sync/bundle.json and /cms-sync/media/ (synced by sync.php — zero ERP backend hits
 * and zero backend fallback for static files), while routing only live dynamic operations
 * (Admission Form, Status, Admit Card, Marksheet) to the central ERP API.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NextValleyCMS = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var config = {
    tenantId: 8,
    localBasePath: "/cms-sync",
    liveApiBase: "https://api.nextvalley.in/api/frontend"
  };

  var bundlePromise = null;
  var cachedBundle = null;

  function trimSlash(url) {
    return String(url || '').replace(/\/+$/, '');
  }

  function configure(options) {
    if (!options || typeof options !== 'object') return;
    if (options.tenantId !== undefined) config.tenantId = Number(options.tenantId);
    if (options.localBasePath) config.localBasePath = trimSlash(options.localBasePath);
    if (options.liveApiBase) config.liveApiBase = trimSlash(options.liveApiBase);
    bundlePromise = null;
    cachedBundle = null;
  }

  async function fetchJson(url, options) {
    var resp = await fetch(url, options || { headers: { Accept: 'application/json' } });
    var data = await resp.json();
    if (!resp.ok || (data && data.success === false)) {
      var err = new Error((data && data.message) || ('HTTP ' + resp.status));
      err.status = resp.status;
      err.payload = data;
      throw err;
    }
    return data;
  }

  async function loadBundle(force) {
    if (!force && cachedBundle) return cachedBundle;
    if (!force && bundlePromise) return bundlePromise;

    var localUrl = trimSlash(config.localBasePath) + '/bundle.json';
    bundlePromise = fetchJson(localUrl)
      .then(function (bundle) {
        cachedBundle = bundle;
        return bundle;
      })
      .catch(function (err) {
        bundlePromise = null;
        throw err;
      });

    return bundlePromise;
  }

  async function getSection(name) {
    var bundle = await loadBundle(false);
    var sections = (bundle && bundle.sections) || {};
    return sections[name] !== undefined ? sections[name] : null;
  }

  async function getTeachers(id) {
    var data = await getSection('teachers');
    if (id !== undefined && id !== null && String(id) !== '') {
      var list = (data && Array.isArray(data.teachers)) ? data.teachers : [];
      var targetId = Number(id);
      return list.find(function (t) { return Number(t.id) === targetId; }) || null;
    }
    return data || { page_settings: null, teachers: [] };
  }

  async function submitAdmission(formDataOrPayload) {
    var url = trimSlash(config.liveApiBase) + '/submit_admission?tenant_id=' + encodeURIComponent(config.tenantId);
    var isFormData = typeof FormData !== 'undefined' && formDataOrPayload instanceof FormData;
    var options = isFormData
      ? { method: 'POST', body: formDataOrPayload }
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(Object.assign({ tenant_id: config.tenantId }, formDataOrPayload || {}))
        };
    return fetchJson(url, options);
  }

  async function checkAdmissionStatus(referenceNo) {
    var url = trimSlash(config.liveApiBase)
      + '/admission_status?tenant_id=' + encodeURIComponent(config.tenantId)
      + '&reference_no=' + encodeURIComponent(referenceNo || '');
    return fetchJson(url);
  }

  async function getAdmitCard(payload) {
    var url = trimSlash(config.liveApiBase) + '/admit_card';
    return fetchJson(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.assign({ tenant_id: config.tenantId }, payload || {}))
    });
  }

  async function getStudentExams(registerNo, sessionId) {
    var url = trimSlash(config.liveApiBase)
      + '/student_exams?tenant_id=' + encodeURIComponent(config.tenantId)
      + '&register_no=' + encodeURIComponent(registerNo || '');
    if (sessionId) url += '&session_id=' + encodeURIComponent(sessionId);
    return fetchJson(url);
  }

  async function getMarksheet(params) {
    var q = new URLSearchParams(Object.assign({ tenant_id: String(config.tenantId) }, params || {}));
    return fetchJson(trimSlash(config.liveApiBase) + '/marksheet?' + q.toString());
  }

  function getMarksheetPdfUrl(params) {
    var q = new URLSearchParams(Object.assign({ tenant_id: String(config.tenantId) }, params || {}));
    return trimSlash(config.liveApiBase) + '/download_marksheet_pdf?' + q.toString();
  }

  return {
    config: config,
    configure: configure,
    loadBundle: loadBundle,
    getMeta: function () { return loadBundle(false).then(function (b) { return b.meta || {}; }); },
    getSection: getSection,
    getSlider: function () { return getSection('slider'); },
    getNews: function () { return getSection('news'); },
    getGallery: function () { return getSection('gallery'); },
    getTestimonials: function () { return getSection('testimonial'); },
    getFaq: function () { return getSection('faq'); },
    getAcademicResults: function () { return getSection('academic_results'); },
    getPrincipal: function () { return getSection('principal'); },
    getManagementCommittee: function () { return getSection('management_committee'); },
    getContact: function () { return getSection('contact'); },
    getAdmission: function () { return getSection('admission'); },
    getTeachers: getTeachers,
    getTeacherDepartments: function () { return getSection('teacher_departments'); },
    getAdmitCardExams: function () { return getSection('admit_card_exams'); },
    submitAdmission: submitAdmission,
    checkAdmissionStatus: checkAdmissionStatus,
    getAdmitCard: getAdmitCard,
    getStudentExams: getStudentExams,
    getMarksheet: getMarksheet,
    getMarksheetPdfUrl: getMarksheetPdfUrl
  };
});
