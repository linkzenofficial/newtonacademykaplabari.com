import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  GraduationCap,
  IdCard,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  Upload,
  Users,
  Clock,
  XCircle,
} from 'lucide-react';
import { SCHOOL_SECTIONS } from '../config/school';
import { schoolApi } from '../services/api';
import { useSchool } from '../context/useSchool';
import { useApiQuery } from '../hooks/useApiQuery';
import SeoHead from '../components/ui/SeoHead';
import { PageHeader, SkeletonCard, ErrorAlert } from '../components/ui/FeedbackStates';
import { SchoolLogo } from '../components/ui/SafeImage';
import { formatDate, stripHtml } from '../utils/formatters';

const SECTION_TITLES = {
  academic: 'Academic Details',
  student: 'Student Information',
  guardian: 'Guardian Details',
  documents: 'Photos & Documents',
};

function humanizeKey(key = '') {
  return String(key)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function normalizeOptions(rawOptions) {
  if (Array.isArray(rawOptions)) {
    return rawOptions.map((opt) =>
      typeof opt === 'object' && opt !== null
        ? { value: String(opt.value ?? opt.id ?? ''), label: String(opt.label ?? opt.name ?? opt.value ?? '') }
        : { value: String(opt), label: String(opt) }
    );
  }
  if (rawOptions && typeof rawOptions === 'object') {
    return Object.entries(rawOptions).map(([value, label]) => ({
      value: String(value),
      label: String(label),
    }));
  }
  if (typeof rawOptions === 'string' && rawOptions.trim()) {
    return rawOptions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ value: s, label: s }));
  }
  return [];
}

function getStatusBadge(status = '') {
  const normalized = String(status).toLowerCase();
  if (normalized.includes('approv') || normalized.includes('accept')) {
    return {
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: CheckCircle2,
    };
  }
  if (normalized.includes('declin') || normalized.includes('reject')) {
    return {
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      Icon: XCircle,
    };
  }
  return {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Clock,
  };
}

const AdmissionPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isJuniorSection, contactInfo, showToast } = useSchool();

  const activeTab = searchParams.get('tab') === 'status' ? 'status' : 'apply';
  const sectionParam = searchParams.get('section');

  const selectedSectionKey =
    sectionParam === 'main' || sectionParam === 'junior'
      ? sectionParam
      : isJuniorSection
      ? 'junior'
      : null;

  const selectedSection = selectedSectionKey ? SCHOOL_SECTIONS[selectedSectionKey] : null;
  const activeTenantId = selectedSection?.tenantId ?? SCHOOL_SECTIONS.main.tenantId;

  const [statusSectionKey, setStatusSectionKey] = useState(
    selectedSectionKey || (isJuniorSection ? 'junior' : 'main')
  );
  const statusTenantId = SCHOOL_SECTIONS[statusSectionKey].tenantId;

  const [formValues, setFormValues] = useState({});
  const [customValues, setCustomValues] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);

  const [refInput, setRefInput] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState(null);
  const [statusData, setStatusData] = useState(null);

  const switchTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'status') next.set('tab', 'status');
    else next.delete('tab');
    setSearchParams(next);
  };

  const selectAdmissionSection = (key) => {
    const next = new URLSearchParams(searchParams);
    if (key) {
      next.set('section', key);
      setStatusSectionKey(key);
    } else {
      next.delete('section');
    }
    setSearchParams(next);
    setFormValues({});
    setCustomValues({});
    setSubmitError(null);
    setFieldErrors(null);
    setSubmissionResult(null);
  };

  // Local-only section stats for Step 1 cards (NEVER calls ERP backend)
  const { data: sectionOverview } = useApiQuery(async (signal) => {
    const mainId = SCHOOL_SECTIONS.main.tenantId;
    const juniorId = SCHOOL_SECTIONS.junior.tenantId;
    const [mTeachers, jTeachers, mExams, jExams, mContact, jContact] = await Promise.allSettled([
      schoolApi.getAllTeachers(signal, mainId),
      schoolApi.getAllTeachers(signal, juniorId),
      schoolApi.getAdmitCardExams(signal, mainId),
      schoolApi.getAdmitCardExams(signal, juniorId),
      schoolApi.getContact(signal, mainId),
      schoolApi.getContact(signal, juniorId),
    ]);

    return {
      data: {
        main: {
          teachers:
            mTeachers.status === 'fulfilled' ? mTeachers.value?.data?.teachers?.length || 0 : 0,
          exams: mExams.status === 'fulfilled' ? mExams.value?.data?.length || 0 : 0,
          contact: mContact.status === 'fulfilled' ? mContact.value?.data || null : null,
        },
        junior: {
          teachers:
            jTeachers.status === 'fulfilled' ? jTeachers.value?.data?.teachers?.length || 0 : 0,
          exams: jExams.status === 'fulfilled' ? jExams.value?.data?.length || 0 : 0,
          contact: jContact.status === 'fulfilled' ? jContact.value?.data || null : null,
        },
      },
    };
  }, null);

  // Local-only admission metadata for selected section (/cms-sync/bundle.json)
  const {
    data: meta,
    loading: metaLoading,
    error: metaError,
    refetch: loadMeta,
  } = useApiQuery(
    (signal) =>
      selectedSection
        ? schoolApi.getAdmissionMeta(signal, selectedSection.tenantId)
        : Promise.resolve({ data: null }),
    null,
    [selectedSection?.tenantId]
  );

  const classesList = useMemo(() => (Array.isArray(meta?.classes) ? meta.classes : []), [meta]);
  const categoriesList = useMemo(
    () => (Array.isArray(meta?.categories) ? meta.categories : []),
    [meta]
  );

  const selectedClassId = formValues.class_id ?? '';
  const selectedClassObj = classesList.find((c) => String(c.id) === String(selectedClassId));
  const sectionsList = Array.isArray(selectedClassObj?.sections) ? selectedClassObj.sections : [];

  const visibleStudentFields = useMemo(() => {
    const raw = Array.isArray(meta?.student_fields) ? meta.student_fields : [];
    return raw.filter((f) => Number(f.status) === 1);
  }, [meta]);

  const visibleCustomFields = useMemo(() => {
    const raw = Array.isArray(meta?.custom_fields) ? meta.custom_fields : [];
    return raw
      .filter((f) => Number(f.status) === 1)
      .sort((a, b) => Number(a.field_order ?? 999) - Number(b.field_order ?? 999));
  }, [meta]);

  const groupedStudentFields = useMemo(() => {
    const groups = { academic: [], student: [], guardian: [], documents: [], other: [] };
    visibleStudentFields.forEach((field) => {
      const sec = field.section && groups[field.section] ? field.section : 'other';
      groups[sec].push(field);
    });
    // Ensure first_name appears at the start of student details before last_name
    const fnIdx = groups.student.findIndex((f) => f.name === 'first_name');
    if (fnIdx > 0) {
      const [fnField] = groups.student.splice(fnIdx, 1);
      groups.student.unshift(fnField);
    }
    return groups;
  }, [visibleStudentFields]);

  const setFieldValue = (name, value) => {
    setFormValues((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'class_id' ? { section_id: '', section: '' } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSection) return;
    setSubmitError(null);
    setFieldErrors(null);

    const firstName = String(formValues.first_name || '').trim();
    const classId = formValues.class_id;
    if (!firstName || !classId) {
      setSubmitError('Please fill in the required First Name and Class fields.');
      return;
    }

    if (meta?.terms_conditions_description && !acceptedTerms) {
      setSubmitError('Please accept the admission terms and conditions before submitting.');
      return;
    }

    const hasAnyFile = Object.values(formValues).some((v) => v instanceof File);
    let submitBody;

    if (hasAnyFile) {
      const fd = new FormData();
      fd.append('tenant_id', String(activeTenantId));
      Object.entries(formValues).forEach(([key, val]) => {
        if (val === undefined || val === null || val === '') return;
        if (val instanceof File) {
          fd.append(key, val);
        } else {
          fd.append(key, String(val));
        }
      });
      if (formValues.section && !formValues.section_id) {
        fd.append('section_id', String(formValues.section));
      } else if (formValues.section_id && !formValues.section) {
        fd.append('section', String(formValues.section_id));
      }
      if (formValues.category && !formValues.category_id) {
        fd.append('category_id', String(formValues.category));
      }
      visibleCustomFields.forEach((cf) => {
        const val = customValues[cf.id] ?? cf.default_value ?? '';
        if (val !== undefined && val !== null && val !== '') {
          fd.append(`custom_fields[student][${cf.id}]`, String(val));
        }
      });
      submitBody = fd;
    } else {
      const payload = { ...formValues };
      if (payload.section && !payload.section_id) payload.section_id = payload.section;
      if (payload.section_id && !payload.section) payload.section = payload.section_id;
      if (payload.category && !payload.category_id) payload.category_id = payload.category;

      const customStudent = {};
      visibleCustomFields.forEach((cf) => {
        const val = customValues[cf.id] ?? cf.default_value ?? '';
        if (val !== undefined && val !== null && val !== '') {
          customStudent[cf.id] = val;
        }
      });
      if (Object.keys(customStudent).length > 0) {
        payload.custom_fields = { student: customStudent };
      }
      submitBody = payload;
    }

    setSubmitting(true);
    try {
      const res = await schoolApi.submitAdmission(submitBody, activeTenantId);
      setSubmissionResult(res?.data || {});
      showToast(`Application submitted to ${selectedSection.name}!`);
      setFormValues({});
      setCustomValues({});
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit admission application.');
      setFieldErrors(err.fieldErrors || null);
      showToast(err.message || 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const lookupStatus = async (referenceNumber, overrideTenantId) => {
    const targetRef = (referenceNumber ?? refInput).trim();
    const targetTenant = overrideTenantId ?? statusTenantId;
    if (!targetRef) {
      setStatusError('Please enter your admission reference number.');
      return;
    }
    setStatusLoading(true);
    setStatusError(null);
    setStatusData(null);
    try {
      const res = await schoolApi.getAdmissionStatus(targetRef, undefined, targetTenant);
      setStatusData(res?.data ?? null);
    } catch (err) {
      setStatusError(err.message || 'Could not find an application with that reference number.');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleStatusSubmit = (e) => {
    e.preventDefault();
    lookupStatus(refInput);
  };

  const renderDynamicStudentField = (field) => {
    const name = field.name;
    const label = field.label || humanizeKey(name);
    const isRequired = Number(field.required) === 1;
    const value = formValues[name] ?? '';
    const errMsg = fieldErrors?.[name];

    // Special handling for class_id, section/section_id, category
    if (name === 'class_id' || name === 'class') {
      return (
        <div key={field.id ?? name}>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            {label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          {classesList.length > 0 ? (
            <select
              required={isRequired}
              value={formValues.class_id ?? ''}
              onChange={(e) => setFieldValue('class_id', e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
            >
              <option value="">Select {label}</option>
              {classesList.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              required={isRequired}
              value={formValues.class_id ?? ''}
              onChange={(e) => setFieldValue('class_id', e.target.value)}
              placeholder={`Enter ${label}`}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
            />
          )}
          {errMsg && <p className="text-xs text-rose-600 mt-1">{errMsg}</p>}
        </div>
      );
    }

    if (name === 'section_id' || name === 'section') {
      return (
        <div key={field.id ?? name}>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            {label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          {sectionsList.length > 0 ? (
            <select
              required={isRequired}
              value={value}
              onChange={(e) => setFieldValue(name, e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
            >
              <option value="">Select {label}</option>
              {sectionsList.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              required={isRequired && classesList.length === 0}
              value={value}
              onChange={(e) => setFieldValue(name, e.target.value)}
              disabled={classesList.length > 0 && sectionsList.length === 0}
              placeholder={
                classesList.length > 0
                  ? 'Select a class first'
                  : `Enter ${label}`
              }
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-slate-50 disabled:opacity-60 focus:outline-none focus:border-gold"
            />
          )}
          {errMsg && <p className="text-xs text-rose-600 mt-1">{errMsg}</p>}
        </div>
      );
    }

    if ((name === 'category' || name === 'category_id') && categoriesList.length > 0) {
      return (
        <div key={field.id ?? name}>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            {label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <select
            required={isRequired}
            value={value}
            onChange={(e) => setFieldValue(name, e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
          >
            <option value="">Select {label}</option>
            {categoriesList.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errMsg && <p className="text-xs text-rose-600 mt-1">{errMsg}</p>}
        </div>
      );
    }

    if (field.field_type === 'group' && Array.isArray(field.sub_fields)) {
      return (
        <div
          key={field.id ?? name}
          className="sm:col-span-2 bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            {label} {isRequired && <span className="text-rose-500">*</span>}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {field.sub_fields.map((sub) => {
              const subName = typeof sub === 'string' ? sub : sub.name;
              const subLabel =
                typeof sub === 'string' ? humanizeKey(sub) : sub.label || humanizeKey(sub.name);
              return (
                <div key={subName}>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    {subLabel}
                  </label>
                  <input
                    type="text"
                    required={isRequired}
                    value={formValues[subName] ?? ''}
                    onChange={(e) => setFieldValue(subName, e.target.value)}
                    placeholder={subLabel}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-gold"
                  />
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (field.field_type === 'file') {
      return (
        <label
          key={field.id ?? name}
          className="relative block border border-dashed border-slate-300 hover:border-gold rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/60"
        >
          <Upload className="w-5 h-5 text-gold-dark mx-auto mb-1.5" />
          <span className="block text-xs font-semibold text-slate-700">
            {label} {isRequired && <span className="text-rose-500">*</span>}
          </span>
          <span className="block text-[11px] text-slate-500 mt-1 truncate">
            {value instanceof File ? value.name : 'Choose file'}
          </span>
          <input
            type="file"
            required={isRequired}
            accept={name.includes('photo') ? 'image/*' : '.pdf,.jpg,.jpeg,.png'}
            onChange={(e) => setFieldValue(name, e.target.files?.[0] || null)}
            className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
          />
          {errMsg && <p className="text-xs text-rose-600 mt-1">{errMsg}</p>}
        </label>
      );
    }

    if (field.field_type === 'select') {
      const options = normalizeOptions(field.options);
      return (
        <div key={field.id ?? name}>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            {label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <select
            required={isRequired}
            value={value}
            onChange={(e) => setFieldValue(name, e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
          >
            <option value="">Select {label}</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errMsg && <p className="text-xs text-rose-600 mt-1">{errMsg}</p>}
        </div>
      );
    }

    if (field.field_type === 'textarea') {
      return (
        <div key={field.id ?? name} className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            {label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <textarea
            rows={3}
            required={isRequired}
            value={value}
            onChange={(e) => setFieldValue(name, e.target.value)}
            placeholder={label}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
          />
          {errMsg && <p className="text-xs text-rose-600 mt-1">{errMsg}</p>}
        </div>
      );
    }

    return (
      <div key={field.id ?? name}>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
          {label} {isRequired && <span className="text-rose-500">*</span>}
        </label>
        <input
          type={field.field_type || 'text'}
          required={isRequired}
          value={value}
          onChange={(e) => setFieldValue(name, e.target.value)}
          placeholder={label}
          className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
        />
        {errMsg && <p className="text-xs text-rose-600 mt-1">{errMsg}</p>}
      </div>
    );
  };

  const renderCustomField = (cf) => {
    const label = cf.label || cf.field_label || humanizeKey(cf.name);
    const isRequired = Number(cf.required) === 1;
    const value = customValues[cf.id] ?? cf.default_value ?? '';
    const fieldName = `custom_fields[student][${cf.id}]`;
    const type = String(cf.field_type || 'text').toLowerCase();

    const updateCustom = (val) =>
      setCustomValues((prev) => ({
        ...prev,
        [cf.id]: val,
      }));

    return (
      <div key={cf.id} className={type === 'textarea' ? 'sm:col-span-2' : ''}>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
          {label} {isRequired && <span className="text-rose-500">*</span>}
        </label>

        {type === 'select' || type === 'dropdown' ? (
          <select
            name={fieldName}
            required={isRequired}
            value={value}
            onChange={(e) => updateCustom(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
          >
            <option value="">Select {label}</option>
            {normalizeOptions(cf.options).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : type === 'radio' ? (
          <div className="flex flex-wrap gap-4 py-2">
            {normalizeOptions(cf.options).map((opt) => (
              <label key={opt.value} className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name={fieldName}
                  required={isRequired}
                  value={opt.value}
                  checked={String(value) === opt.value}
                  onChange={(e) => updateCustom(e.target.value)}
                  className="border-slate-300 text-gold-dark focus:ring-gold"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        ) : type === 'textarea' ? (
          <textarea
            name={fieldName}
            rows={3}
            required={isRequired}
            value={value}
            onChange={(e) => updateCustom(e.target.value)}
            placeholder={label}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
          />
        ) : type === 'checkbox' ? (
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer py-2">
            <input
              type="checkbox"
              name={fieldName}
              checked={Boolean(value)}
              onChange={(e) => updateCustom(e.target.checked ? '1' : '')}
              className="rounded border-slate-300 text-gold-dark focus:ring-gold"
            />
            <span>{label}</span>
          </label>
        ) : (
          <input
            name={fieldName}
            type={type === 'number' || type === 'date' || type === 'email' || type === 'tel' ? type : 'text'}
            required={isRequired}
            value={value}
            onChange={(e) => updateCustom(e.target.value)}
            placeholder={label}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
          />
        )}
      </div>
    );
  };

  const renderFeeElements = () => {
    const fees = meta?.fee_elements;
    if (!fees || (Array.isArray(fees) && fees.length === 0)) return null;

    if (Array.isArray(fees)) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
          <h3 className="text-xl font-serif font-semibold text-slate-900 mb-4">
            Admission Fee Structure
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Particulars</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fees.map((item, idx) => (
                  <tr key={item.id ?? idx}>
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      {item.name || item.title || item.label || `Fee Item ${idx + 1}`}
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-900">
                      {item.amount !== undefined ? `₹${item.amount}` : item.value || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (typeof fees === 'string' && fees.trim()) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
          <h3 className="text-xl font-serif font-semibold text-slate-900 mb-3">
            Admission Fee Details
          </h3>
          <p className="text-sm text-slate-600 whitespace-pre-line">{stripHtml(fees)}</p>
        </div>
      );
    }

    return null;
  };

  return (
    <>
      <SeoHead
        title={meta?.page_title || 'Online Admission & Status'}
        description={
          meta?.meta_description ||
          'Choose your preferred Newton Academy section (Main Section or Junior Section), fill out the online admission application, or track your status.'
        }
        keywords={meta?.meta_keyword}
      />

      <PageHeader
        eyebrow="Admissions"
        title={
          selectedSection
            ? `${selectedSection.name} — Admission`
            : meta?.page_title || 'Section-Wise Online Admission'
        }
        subtitle={
          meta?.description
            ? stripHtml(meta.description)
            : 'Select the school section (Main Section or Junior Section) to open its online admission application form, or track an existing application.'
        }
        action={
          meta?.application_form_url ? (
            <a
              href={meta.application_form_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gold text-slate-950 hover:bg-gold-light font-semibold text-xs uppercase tracking-wider transition-colors"
            >
              <Download className="w-4 h-4" />
              Download PDF Form
            </a>
          ) : null
        }
      />

      <section className="py-12 sm:py-16 bg-[#FAFAFA] min-h-[60vh]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">
          {/* Tab Switcher */}
          <div className="inline-flex p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm mb-8">
            <button
              type="button"
              onClick={() => switchTab('apply')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'apply'
                  ? 'bg-slate-900 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Apply Online
            </button>
            <button
              type="button"
              onClick={() => switchTab('status')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'status'
                  ? 'bg-slate-900 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              Check Application Status
            </button>
          </div>

          {activeTab === 'apply' ? (
            !selectedSection ? (
              /* STEP 1: Section-Wise Admission Selection */
              <div className="space-y-6">
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
                  <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
                    Step 1 of 2
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-slate-900 mb-2">
                    Select Section for Admission
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600">
                    Choose whether you are applying for the Main Section or Junior Section to open the corresponding online admission form.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                  {[
                    {
                      key: 'main',
                      section: SCHOOL_SECTIONS.main,
                      stats: sectionOverview?.main || { teachers: 0, exams: 0, contact: null },
                      desc: 'Upper & Senior Academic Wing — Classes, Science & Arts Streams',
                      highlight: 'Main Section • ID #8',
                      portalLink: '/portal?section=main',
                      sectionRoute: '/newton-academy',
                      accent: 'border-t-4 border-t-slate-900',
                    },
                    {
                      key: 'junior',
                      section: SCHOOL_SECTIONS.junior,
                      stats: sectionOverview?.junior || { teachers: 0, exams: 0, contact: null },
                      desc: 'Foundational & Primary Wing — Early Learning & Junior Classes',
                      highlight: 'Junior Section • ID #21',
                      portalLink: '/portal?section=junior',
                      sectionRoute: '/newton-academy-junior-section',
                      accent: 'border-t-4 border-t-gold',
                    },
                  ].map(({ key, section, stats, desc, highlight, portalLink, sectionRoute, accent }) => {
                    const cardContact = stats.contact || section.contact;
                    return (
                      <div
                        key={key}
                        className={`bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between ${accent}`}
                      >
                        <div>
                          <div className="flex items-center gap-4 mb-5">
                            <SchoolLogo
                              src={section.logoUrl}
                              fallbackSrc={section.fallbackLogoUrl}
                              alt={`${section.name} Logo`}
                              className="h-14 w-auto"
                            />
                            <div>
                              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-gold-dark border border-gold/30 mb-1">
                                {highlight}
                              </span>
                              <h3 className="text-2xl font-serif font-bold text-slate-900">
                                {section.name}
                              </h3>
                            </div>
                          </div>

                          <p className="text-sm text-slate-600 mb-5">{desc}</p>

                          <div className="grid grid-cols-2 gap-3 mb-5">
                            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70 flex items-center gap-3">
                              <Users className="w-5 h-5 text-gold-dark shrink-0" />
                              <div>
                                <span className="block text-lg font-bold text-slate-900 leading-none">
                                  {stats.teachers}
                                </span>
                                <span className="text-xs text-slate-500">Staff Members</span>
                              </div>
                            </div>
                            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70 flex items-center gap-3">
                              <BookOpenCheck className="w-5 h-5 text-gold-dark shrink-0" />
                              <div>
                                <span className="block text-lg font-bold text-slate-900 leading-none">
                                  {stats.exams}
                                </span>
                                <span className="text-xs text-slate-500">Published Exams</span>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2 text-xs sm:text-sm text-slate-600 mb-6">
                            <p className="flex items-start gap-2.5">
                              <MapPin className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                              <span>{cardContact.address}</span>
                            </p>
                            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                              <a
                                href={`tel:${cardContact.phone}`}
                                className="inline-flex items-center gap-2 hover:text-gold-dark transition-colors"
                              >
                                <Phone className="w-4 h-4 text-gold-dark shrink-0" />
                                <span>+91 {cardContact.phone}</span>
                              </a>
                              <a
                                href={`mailto:${cardContact.email}`}
                                className="inline-flex items-center gap-2 hover:text-gold-dark transition-colors break-all"
                              >
                                <Mail className="w-4 h-4 text-gold-dark shrink-0" />
                                <span>{cardContact.email}</span>
                              </a>
                            </div>
                          </div>
                        </div>

                        <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => selectAdmissionSection(key)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-xs font-semibold uppercase tracking-wider transition-colors"
                          >
                            <GraduationCap className="w-4 h-4" />
                            Apply Admission
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            to={portalLink}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 hover:border-gold hover:text-gold-dark text-xs font-semibold uppercase tracking-wider transition-colors"
                          >
                            <IdCard className="w-4 h-4" />
                            Admit &amp; Marksheet
                          </Link>
                          <Link
                            to={sectionRoute}
                            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-gold-dark hover:underline"
                          >
                            Section Page
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* STEP 2: Opened Admission Form for Selected Section */
              <div className="space-y-6">
                {/* Active Section Banner + Change Button */}
                <div className="bg-white rounded-2xl border border-gold/40 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <SchoolLogo
                      src={selectedSection.logoUrl}
                      fallbackSrc={selectedSection.fallbackLogoUrl}
                      alt={`${selectedSection.name} Logo`}
                      className="h-12 w-auto"
                    />
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark block">
                        Step 2 of 2 &bull; {selectedSection.label} (Tenant #{selectedSection.tenantId})
                      </span>
                      <h2 className="text-xl font-serif font-bold text-slate-900">
                        {selectedSection.name} — Admission Form
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        selectAdmissionSection(selectedSectionKey === 'main' ? 'junior' : 'main')
                      }
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:border-gold hover:text-gold-dark transition-colors"
                    >
                      Switch to {selectedSectionKey === 'main' ? 'Junior Section' : 'Main Section'}
                    </button>
                    <button
                      type="button"
                      onClick={() => selectAdmissionSection(null)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      All Sections
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Main Application Column */}
                  <div className="lg:col-span-8 space-y-6">
                    {submissionResult && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 sm:p-8 shadow-sm">
                        <div className="flex items-start gap-4">
                          <div className="p-2.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                            <CheckCircle2 className="w-6 h-6" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-2xl font-serif font-semibold text-emerald-950 mb-1">
                              Application Submitted Successfully
                            </h3>
                            <p className="text-sm text-emerald-800 mb-4">
                              Submitted to <strong>{selectedSection.name}</strong>. Please save your reference number below to track your admission status.
                            </p>
                            <div className="bg-white border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div>
                                <span className="text-xs uppercase tracking-wider text-slate-500 block">
                                  Reference Number
                                </span>
                                <span className="text-2xl font-mono font-bold text-slate-900">
                                  {submissionResult.reference_no || 'N/A'}
                                </span>
                              </div>
                              {submissionResult.reference_no && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRefInput(submissionResult.reference_no);
                                    setStatusSectionKey(selectedSectionKey);
                                    switchTab('status');
                                    lookupStatus(submissionResult.reference_no, selectedSection.tenantId);
                                  }}
                                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-xs font-semibold uppercase tracking-wider transition-colors"
                                >
                                  Track Status Now
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {metaError && <ErrorAlert message={metaError} onRetry={loadMeta} />}

                    {metaLoading ? (
                      <SkeletonCard lines={8} />
                    ) : (
                      <form
                        onSubmit={handleSubmit}
                        className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6"
                      >
                        <div className="border-b border-slate-200 pb-4">
                          <h3 className="text-2xl font-serif font-semibold text-slate-900">
                            {meta?.title || `${selectedSection.name} Application`}
                          </h3>
                          <p className="text-sm text-slate-500 mt-1">
                            Fields marked with <span className="text-rose-500">*</span> are required.
                          </p>
                        </div>

                        {!meta && (
                          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
                            <strong>Content syncing soon:</strong> Local admission metadata for{' '}
                            <strong>{selectedSection.name}</strong> has not been synced to{' '}
                            <code>{selectedSection.localBasePath}/bundle.json</code> yet. You may still enter a Class ID below or contact the school office at{' '}
                            <a href={`tel:${contactInfo.phone}`} className="font-semibold underline">
                              {contactInfo.phone}
                            </a>
                            .
                          </div>
                        )}

                        {submitError && <ErrorAlert message={submitError} fieldErrors={fieldErrors} />}

                        {/* Dynamic student_fields mode when present in synced bundle */}
                        {visibleStudentFields.length > 0 ? (
                          <div className="space-y-6">
                            {['academic', 'student', 'guardian', 'documents', 'other'].map(
                              (groupKey) => {
                                const fields = groupedStudentFields[groupKey];
                                if (!fields || fields.length === 0) return null;
                                return (
                                  <div key={groupKey} className="space-y-4 pt-2 border-t border-slate-100 first:border-t-0 first:pt-0">
                                    {SECTION_TITLES[groupKey] && (
                                      <h4 className="text-lg font-serif font-semibold text-slate-900">
                                        {SECTION_TITLES[groupKey]}
                                      </h4>
                                    )}
                                    <div
                                      className={`grid gap-4 ${
                                        groupKey === 'documents'
                                          ? 'grid-cols-1 sm:grid-cols-3'
                                          : 'grid-cols-1 sm:grid-cols-2'
                                      }`}
                                    >
                                      {fields.map(renderDynamicStudentField)}
                                    </div>
                                  </div>
                                );
                              }
                            )}
                          </div>
                        ) : (
                          /* Standard fallback form before student_fields are synced */
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Applying Class <span className="text-rose-500">*</span>
                                </label>
                                {classesList.length > 0 ? (
                                  <select
                                    required
                                    value={formValues.class_id ?? ''}
                                    onChange={(e) => setFieldValue('class_id', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
                                  >
                                    <option value="">Select Class</option>
                                    {classesList.map((cls) => (
                                      <option key={cls.id} value={cls.id}>
                                        {cls.name}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    required
                                    value={formValues.class_id ?? ''}
                                    onChange={(e) => setFieldValue('class_id', e.target.value)}
                                    placeholder="Enter Class ID"
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                  />
                                )}
                                {fieldErrors?.class_id && (
                                  <p className="text-xs text-rose-600 mt-1">{fieldErrors.class_id}</p>
                                )}
                              </div>

                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Section
                                </label>
                                {sectionsList.length > 0 ? (
                                  <select
                                    value={formValues.section_id ?? ''}
                                    onChange={(e) => setFieldValue('section_id', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
                                  >
                                    <option value="">Select Section (Optional)</option>
                                    {sectionsList.map((sec) => (
                                      <option key={sec.id} value={sec.id}>
                                        {sec.name}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    value={formValues.section_id ?? ''}
                                    onChange={(e) => setFieldValue('section_id', e.target.value)}
                                    placeholder={
                                      classesList.length > 0
                                        ? 'No sections for selected class'
                                        : 'Section ID (Optional)'
                                    }
                                    disabled={classesList.length > 0 && sectionsList.length === 0}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-slate-50 disabled:opacity-60 focus:outline-none focus:border-gold"
                                  />
                                )}
                              </div>

                              {categoriesList.length > 0 && (
                                <div className="sm:col-span-2">
                                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                    Category
                                  </label>
                                  <select
                                    value={formValues.category ?? ''}
                                    onChange={(e) => setFieldValue('category', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
                                  >
                                    <option value="">Select Category (Optional)</option>
                                    {categoriesList.map((cat) => (
                                      <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  First Name <span className="text-rose-500">*</span>
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={formValues.first_name ?? ''}
                                  onChange={(e) => setFieldValue('first_name', e.target.value)}
                                  placeholder="Student first name"
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                />
                                {fieldErrors?.first_name && (
                                  <p className="text-xs text-rose-600 mt-1">{fieldErrors.first_name}</p>
                                )}
                              </div>

                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Last Name
                                </label>
                                <input
                                  type="text"
                                  value={formValues.last_name ?? ''}
                                  onChange={(e) => setFieldValue('last_name', e.target.value)}
                                  placeholder="Student last name"
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Gender
                                </label>
                                <select
                                  value={formValues.gender ?? ''}
                                  onChange={(e) => setFieldValue('gender', e.target.value)}
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold"
                                >
                                  <option value="">Select Gender</option>
                                  <option value="male">Male</option>
                                  <option value="female">Female</option>
                                  <option value="other">Other</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Date of Birth
                                </label>
                                <input
                                  type="date"
                                  value={formValues.birthday ?? ''}
                                  onChange={(e) => setFieldValue('birthday', e.target.value)}
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Student Mobile Number
                                </label>
                                <input
                                  type="tel"
                                  value={formValues.student_mobile_no ?? ''}
                                  onChange={(e) =>
                                    setFieldValue('student_mobile_no', e.target.value)
                                  }
                                  placeholder="10-digit mobile number"
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Student Email
                                </label>
                                <input
                                  type="email"
                                  value={formValues.student_email ?? ''}
                                  onChange={(e) => setFieldValue('student_email', e.target.value)}
                                  placeholder="student@example.com"
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                />
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Guardian Name
                                </label>
                                <input
                                  type="text"
                                  value={formValues.guardian_name ?? ''}
                                  onChange={(e) => setFieldValue('guardian_name', e.target.value)}
                                  placeholder="Parent / Guardian full name"
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                                  Guardian Mobile Number
                                </label>
                                <input
                                  type="tel"
                                  value={formValues.guardian_mobile_no ?? ''}
                                  onChange={(e) =>
                                    setFieldValue('guardian_mobile_no', e.target.value)
                                  }
                                  placeholder="Guardian contact number"
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                                />
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
                              {[
                                { key: 'student_photo', label: 'Student Photo', accept: 'image/*' },
                                { key: 'guardian_photo', label: 'Guardian Photo', accept: 'image/*' },
                                {
                                  key: 'upload_documents',
                                  label: 'Supporting Documents',
                                  accept: '.pdf,.jpg,.jpeg,.png',
                                },
                              ].map((fileInput) => (
                                <label
                                  key={fileInput.key}
                                  className="block border border-dashed border-slate-300 hover:border-gold rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/60"
                                >
                                  <Upload className="w-5 h-5 text-gold-dark mx-auto mb-1.5" />
                                  <span className="block text-xs font-semibold text-slate-700">
                                    {fileInput.label}
                                  </span>
                                  <span className="block text-[11px] text-slate-500 mt-1 truncate">
                                    {formValues[fileInput.key]?.name || 'Choose file'}
                                  </span>
                                  <input
                                    type="file"
                                    accept={fileInput.accept}
                                    onChange={(e) =>
                                      setFieldValue(fileInput.key, e.target.files?.[0] || null)
                                    }
                                    className="sr-only"
                                  />
                                </label>
                              ))}
                            </div>
                          </>
                        )}

                        {/* Dynamic Custom Fields where status === 1 */}
                        {visibleCustomFields.length > 0 && (
                          <div className="pt-4 border-t border-slate-100 space-y-4">
                            <h4 className="text-lg font-serif font-semibold text-slate-900">
                              Additional Information
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {visibleCustomFields.map(renderCustomField)}
                            </div>
                          </div>
                        )}

                        {/* Terms */}
                        {meta?.terms_conditions_description && (
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                              {meta.terms_conditions_title || 'Terms & Conditions'}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                              {stripHtml(meta.terms_conditions_description)}
                            </p>
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 pt-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={acceptedTerms}
                                onChange={(e) => setAcceptedTerms(e.target.checked)}
                                className="rounded border-slate-300 text-gold-dark focus:ring-gold"
                              />
                              I accept the admission terms and conditions.
                            </label>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-slate-900 text-white hover:bg-gold-dark font-semibold text-sm uppercase tracking-wider transition-colors disabled:opacity-60"
                        >
                          <Send className="w-4 h-4" />
                          {submitting
                            ? 'Submitting Application...'
                            : `Submit to ${selectedSection.label}`}
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Sidebar: Fee Structure & Help */}
                  <div className="lg:col-span-4 space-y-6">
                    {renderFeeElements()}

                    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
                      <div className="flex items-center gap-2.5 mb-3">
                        <FileText className="w-5 h-5 text-gold-dark" />
                        <h3 className="text-xl font-serif font-semibold text-slate-900">
                          Admission Helpdesk
                        </h3>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        Applying to <strong>{selectedSection.name}</strong>. Contact our office if you need assistance with class eligibility or documents.
                      </p>
                      <div className="space-y-2 text-sm text-slate-700">
                        <p>
                          <span className="font-semibold">Phone:</span> +91 {contactInfo.phone}
                        </p>
                        <p className="break-all">
                          <span className="font-semibold">Email:</span> {contactInfo.email}
                        </p>
                        <p>
                          <span className="font-semibold">Address:</span> {contactInfo.address}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          ) : (
            /* Status Tracker Tab with Section Picker (Live Backend API) */
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
                <h2 className="text-2xl font-serif font-semibold text-slate-900 mb-2">
                  Track Admission Status
                </h2>
                <p className="text-sm text-slate-600 mb-5">
                  Select the section you applied to and enter your reference number.
                </p>

                <div className="inline-flex rounded-xl bg-slate-100 p-1 mb-5">
                  {['main', 'junior'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusSectionKey(key)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        statusSectionKey === key
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {SCHOOL_SECTIONS[key].label} (#{SCHOOL_SECTIONS[key].tenantId})
                    </button>
                  ))}
                </div>

                <form onSubmit={handleStatusSubmit} className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={refInput}
                      onChange={(e) => setRefInput(e.target.value)}
                      placeholder="Enter Reference Number (e.g. ADM-2026-...)"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={statusLoading}
                    className="px-6 py-3 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-sm font-semibold uppercase tracking-wider transition-colors disabled:opacity-60"
                  >
                    {statusLoading ? 'Checking...' : 'Check Status'}
                  </button>
                </form>

                {statusError && <ErrorAlert message={statusError} />}

                {statusData && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <span className="text-xs uppercase tracking-wider text-slate-500 block">
                          Reference No ({SCHOOL_SECTIONS[statusSectionKey].label})
                        </span>
                        <span className="text-lg font-mono font-bold text-slate-900">
                          {statusData.reference_no}
                        </span>
                      </div>
                      {(() => {
                        const badge = getStatusBadge(statusData.status);
                        const StatusIcon = badge.Icon;
                        return (
                          <span
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider ${badge.classes}`}
                          >
                            <StatusIcon className="w-4 h-4" />
                            {statusData.status || 'Pending'}
                          </span>
                        );
                      })()}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-xs text-slate-500 block">Student Name</span>
                        <span className="font-semibold text-slate-900">
                          {statusData.student_name || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Apply Date</span>
                        <span className="font-semibold text-slate-900">
                          {formatDate(statusData.apply_date) || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Class</span>
                        <span className="font-semibold text-slate-900">
                          {statusData.class_name || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Section</span>
                        <span className="font-semibold text-slate-900">
                          {statusData.section_name || '-'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default AdmissionPage;
