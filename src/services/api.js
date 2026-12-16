import { SCHOOL_CONFIG, getSectionByTenantId } from '../config/school';

let activeTenantId = SCHOOL_CONFIG.tenantId;

export function setActiveTenantId(tenantId) {
  if (tenantId !== undefined && tenantId !== null) {
    activeTenantId = Number(tenantId);
  }
}

export function getActiveTenantId() {
  return activeTenantId;
}

export class ApiError extends Error {
  constructor(message, { status = 500, fieldErrors = null, payload = null } = {}) {
    super(message || 'An unexpected error occurred.');
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.payload = payload;
  }
}

/* ============================================================================
 * 1. LOCAL-ONLY STATIC CMS BUNDLE LOADER (/cms-sync/bundle.json)
 *    Strict rule: Static sections NEVER call ERP backend APIs or fall back.
 * ========================================================================== */

const bundleCache = new Map();
const bundleInflight = new Map();

function getLocalBasePath(tenantId) {
  const section = getSectionByTenantId(tenantId ?? activeTenantId);
  return (section?.localBasePath || '/cms-sync').replace(/\/+$/, '');
}

async function loadLocalBundle(tenantId, { force = false, signal } = {}) {
  const resolvedTenant = Number(tenantId ?? activeTenantId);
  const basePath = getLocalBasePath(resolvedTenant);
  const bundleUrl = `${basePath}/bundle.json`;

  if (!force && bundleCache.has(basePath)) {
    return bundleCache.get(basePath);
  }
  if (!force && bundleInflight.has(basePath)) {
    return bundleInflight.get(basePath);
  }

  const promise = (async () => {
    try {
      const response = await fetch(bundleUrl, {
        headers: { Accept: 'application/json' },
        cache: 'no-cache',
        signal,
      });

      if (!response.ok) {
        return { synced: false, tenant_id: resolvedTenant, meta: {}, sections: {} };
      }

      const rawText = await response.text();
      const trimmed = rawText.trim();
      if (!trimmed || trimmed.startsWith('<')) {
        // SPA HTML fallback when bundle.json has not been synced yet
        return { synced: false, tenant_id: resolvedTenant, meta: {}, sections: {} };
      }

      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || !parsed.sections) {
        return { synced: false, tenant_id: resolvedTenant, meta: {}, sections: {} };
      }

      const normalized = {
        synced: true,
        ...parsed,
      };
      bundleCache.set(basePath, normalized);
      return normalized;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      return { synced: false, tenant_id: resolvedTenant, meta: {}, sections: {} };
    } finally {
      bundleInflight.delete(basePath);
    }
  })();

  bundleInflight.set(basePath, promise);
  return promise;
}

async function getLocalSection(sectionName, defaultValue, { signal, tenantId } = {}) {
  const bundle = await loadLocalBundle(tenantId, { signal });
  const sections = bundle?.sections || {};
  const value = sections[sectionName];
  return {
    success: true,
    status: 'success',
    synced: Boolean(bundle?.synced),
    meta: bundle?.meta || {},
    data: value !== undefined ? value : defaultValue,
  };
}

/* ============================================================================
 * 2. LIVE DYNAMIC BACKEND API CLIENT (6 ENDPOINTS ONLY)
 * ========================================================================== */

function buildDynamicUrl(path, params = {}, tenantId = activeTenantId) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${SCHOOL_CONFIG.apiBaseUrl}${normalizedPath}`);

  const mergedParams = {
    tenant_id: tenantId ?? activeTenantId,
    ...params,
  };

  Object.entries(mergedParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  return url.toString();
}

function normalizeFieldErrors(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const candidate = payload.errors || payload.data?.errors || payload.validation_errors;
  if (!candidate || typeof candidate !== 'object') return null;

  const formatted = {};
  Object.entries(candidate).forEach(([field, msgs]) => {
    if (Array.isArray(msgs)) {
      formatted[field] = msgs.join(' ');
    } else if (typeof msgs === 'string') {
      formatted[field] = msgs;
    }
  });
  return Object.keys(formatted).length > 0 ? formatted : null;
}

async function dynamicRequest(
  path,
  { method = 'GET', params = {}, body = undefined, headers = {}, signal, tenantId } = {}
) {
  const resolvedTenant = tenantId ?? activeTenantId;
  const url = buildDynamicUrl(path, params, resolvedTenant);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const requestHeaders = {
    Accept: 'application/json',
    ...(!isFormData && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...headers,
  };

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Network error: Unable to reach the school server. Please check your connection.', {
      status: 0,
    });
  }

  const rawText = await response.text();
  let json;
  try {
    json = rawText ? JSON.parse(rawText) : null;
  } catch {
    json = null;
  }

  if (!json || typeof json !== 'object') {
    throw new ApiError(
      response.ok
        ? 'Received an invalid response from the server.'
        : `Server error (${response.status}). Please verify your input and try again.`,
      { status: response.status }
    );
  }

  const isSuccess = json.success === true || json.status === 'success';
  if (!response.ok || !isSuccess) {
    const fieldErrors = normalizeFieldErrors(json);
    throw new ApiError(
      json.message || `Request failed with status ${response.status}`,
      {
        status: response.status,
        fieldErrors,
        payload: json,
      }
    );
  }

  return json;
}

export const schoolApi = {
  // ---- 13 Static Sections (Local /cms-sync/bundle.json ONLY) ----
  loadBundle: (tenantId, options) => loadLocalBundle(tenantId, options),
  getSliders: (signal, tenantId) => getLocalSection('slider', [], { signal, tenantId }),
  getNews: (signal, tenantId) => getLocalSection('news', [], { signal, tenantId }),
  getGallery: (signal, tenantId) => getLocalSection('gallery', [], { signal, tenantId }),
  getTestimonials: (signal, tenantId) =>
    getLocalSection('testimonial', [], { signal, tenantId }),
  getFaqs: (signal, tenantId) => getLocalSection('faq', [], { signal, tenantId }),
  getAcademicResults: (signal, tenantId) =>
    getLocalSection('academic_results', [], { signal, tenantId }),
  getPrincipal: (signal, tenantId) => getLocalSection('principal', null, { signal, tenantId }),
  getManagementCommittee: (signal, tenantId) =>
    getLocalSection('management_committee', [], { signal, tenantId }),
  getContact: (signal, tenantId) => getLocalSection('contact', null, { signal, tenantId }),
  getAdmissionMeta: (signal, tenantId) =>
    getLocalSection('admission', null, { signal, tenantId }),
  getTeachers: ({ signal, tenantId } = {}) =>
    getLocalSection('teachers', { page_settings: null, roles: [], teachers: [] }, { signal, tenantId }),
  getAllTeachers: (signal, tenantId) =>
    getLocalSection('teachers', { page_settings: null, roles: [], teachers: [] }, { signal, tenantId }),
  getTeacherById: async (id, signal, tenantId) => {
    const res = await getLocalSection(
      'teachers',
      { page_settings: null, roles: [], teachers: [] },
      { signal, tenantId }
    );
    const list = Array.isArray(res?.data?.teachers) ? res.data.teachers : [];
    const targetId = Number(id);
    const match = list.find((t) => Number(t.id) === targetId) || null;
    return {
      success: true,
      status: 'success',
      data: match,
    };
  },
  getTeacherDepartments: (signal, tenantId) =>
    getLocalSection('teacher_departments', [], { signal, tenantId }),
  getAdmitCardExams: (signal, tenantId) =>
    getLocalSection('admit_card_exams', [], { signal, tenantId }),

  // ---- 6 Live Dynamic Backend Endpoints ONLY ----
  submitAdmission: (formValues, tenantId) => {
    const resolvedTenant = tenantId ?? activeTenantId;
    const isFormData = typeof FormData !== 'undefined' && formValues instanceof FormData;
    if (isFormData) {
      if (!formValues.has('tenant_id')) {
        formValues.append('tenant_id', String(resolvedTenant));
      }
      return dynamicRequest('/submit_admission', {
        method: 'POST',
        body: formValues,
        tenantId: resolvedTenant,
      });
    }

    const hasFiles = Object.values(formValues || {}).some((val) => val instanceof File);

    if (hasFiles) {
      const fd = new FormData();
      fd.append('tenant_id', String(resolvedTenant));
      Object.entries(formValues || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        if (value instanceof File) {
          fd.append(key, value);
        } else if (typeof value === 'object' && !Array.isArray(value)) {
          Object.entries(value).forEach(([subKey, subVal]) => {
            if (subVal !== undefined && subVal !== null && subVal !== '') {
              fd.append(`${key}[${subKey}]`, String(subVal));
            }
          });
        } else {
          fd.append(key, String(value));
        }
      });
      return dynamicRequest('/submit_admission', {
        method: 'POST',
        body: fd,
        tenantId: resolvedTenant,
      });
    }

    const payload = { tenant_id: resolvedTenant };
    Object.entries(formValues || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && !(value instanceof File)) {
        payload[key] = value;
      }
    });
    return dynamicRequest('/submit_admission', {
      method: 'POST',
      body: payload,
      tenantId: resolvedTenant,
    });
  },

  getAdmissionStatus: (referenceNo, signal, tenantId) =>
    dynamicRequest('/admission_status', {
      params: { reference_no: referenceNo.trim() },
      signal,
      tenantId,
    }),

  lookupAdmitCard: ({ rollNo, examId, tenantId }) => {
    const resolvedTenant = tenantId ?? activeTenantId;
    return dynamicRequest('/admit_card', {
      method: 'POST',
      body: {
        roll_no: rollNo.trim(),
        exam_id: examId,
        tenant_id: resolvedTenant,
      },
      tenantId: resolvedTenant,
    });
  },

  getStudentExams: ({ registerNo, sessionId, tenantId }, signal) =>
    dynamicRequest('/student_exams', {
      params: {
        register_no: registerNo.trim(),
        ...(sessionId ? { session_id: sessionId } : {}),
      },
      signal,
      tenantId,
    }),

  getMarksheet: ({ registerNo, examId, sessionId, format = 'json', tenantId }, signal) =>
    dynamicRequest('/marksheet', {
      params: {
        register_no: registerNo.trim(),
        ...(examId ? { exam_id: examId } : {}),
        ...(sessionId ? { session_id: sessionId } : {}),
        format,
      },
      signal,
      tenantId,
    }),

  getMarksheetPdfUrl: ({ registerNo, examId, sessionId, tenantId }) =>
    buildDynamicUrl(
      '/download_marksheet_pdf',
      {
        register_no: registerNo.trim(),
        ...(examId ? { exam_id: examId } : {}),
        ...(sessionId ? { session_id: sessionId } : {}),
      },
      tenantId
    ),
};
