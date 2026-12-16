import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  IdCard,
  FileSpreadsheet,
  Printer,
  Download,
  Search,
  Award,
  Calendar,
} from 'lucide-react';
import { SCHOOL_SECTIONS } from '../config/school';
import { schoolApi } from '../services/api';
import { useSchool } from '../context/useSchool';
import { useApiQuery } from '../hooks/useApiQuery';
import SeoHead from '../components/ui/SeoHead';
import { PageHeader, ErrorAlert } from '../components/ui/FeedbackStates';
import { AvatarImage, SchoolLogo } from '../components/ui/SafeImage';
import { formatDate } from '../utils/formatters';

const StudentPortalPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'marksheet' ? 'marksheet' : 'admit-card';
  const { isJuniorSection } = useSchool();
  const sectionParam = searchParams.get('section');
  const activeSectionKey =
    sectionParam === 'main' || sectionParam === 'junior'
      ? sectionParam
      : isJuniorSection
      ? 'junior'
      : 'main';
  const activeSection = SCHOOL_SECTIONS[activeSectionKey];
  const tenantId = activeSection.tenantId;

  const switchTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next);
  };

  const switchPortalSection = (key) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', key);
    setSearchParams(next);
    setAdmitData(null);
    setAdmitError(null);
    setStudentExamsData(null);
    setStudentExamsError(null);
    setMarksheetData(null);
    setMarksheetError(null);
  };

  // Admit Card State
  const {
    data: rawAdmitExams,
    loading: admitExamsLoading,
    error: admitExamsError,
    refetch: loadAdmitExams,
  } = useApiQuery((signal) => schoolApi.getAdmitCardExams(signal, tenantId), [], [tenantId]);

  const admitExams = useMemo(
    () => (Array.isArray(rawAdmitExams) ? rawAdmitExams : []),
    [rawAdmitExams]
  );

  const [selectedAdmitExamId, setSelectedAdmitExamId] = useState('');
  const effectiveAdmitExamId = admitExams.some((e) => String(e.id) === String(selectedAdmitExamId))
    ? selectedAdmitExamId
    : admitExams[0]
    ? String(admitExams[0].id)
    : '';
  const [rollNo, setRollNo] = useState('');
  const [admitLoading, setAdmitLoading] = useState(false);
  const [admitError, setAdmitError] = useState(null);
  const [admitData, setAdmitData] = useState(null);

  // Marksheet State
  const [registerNo, setRegisterNo] = useState('');
  const [studentExamsLoading, setStudentExamsLoading] = useState(false);
  const [studentExamsError, setStudentExamsError] = useState(null);
  const [studentExamsData, setStudentExamsData] = useState(null);
  const [selectedMarksheetExamId, setSelectedMarksheetExamId] = useState('');
  const [marksheetLoading, setMarksheetLoading] = useState(false);
  const [marksheetError, setMarksheetError] = useState(null);
  const [marksheetData, setMarksheetData] = useState(null);
  const [useHtmlView, setUseHtmlView] = useState(false);

  const handleAdmitSubmit = async (e) => {
    e.preventDefault();
    if (!rollNo.trim() || !effectiveAdmitExamId) {
      setAdmitError('Please select an examination and enter your Roll / Registration Number.');
      return;
    }
    setAdmitLoading(true);
    setAdmitError(null);
    setAdmitData(null);
    try {
      const res = await schoolApi.lookupAdmitCard({
        rollNo,
        examId: effectiveAdmitExamId,
        tenantId,
      });
      setAdmitData(res?.data ?? null);
    } catch (err) {
      setAdmitError(err.message || 'Unable to retrieve admit card.');
    } finally {
      setAdmitLoading(false);
    }
  };

  const handleFindStudentExams = async (e) => {
    e.preventDefault();
    if (!registerNo.trim()) {
      setStudentExamsError('Please enter your Student Registration Number.');
      return;
    }
    setStudentExamsLoading(true);
    setStudentExamsError(null);
    setStudentExamsData(null);
    setMarksheetData(null);
    setMarksheetError(null);
    setSelectedMarksheetExamId('');
    try {
      const res = await schoolApi.getStudentExams({ registerNo, tenantId });
      const data = res?.data ?? null;
      setStudentExamsData(data);
      const exams = Array.isArray(data?.exams) ? data.exams : [];
      if (exams.length > 0) {
        setSelectedMarksheetExamId(String(exams[0].id));
      }
    } catch (err) {
      setStudentExamsError(err.message || 'Could not find student exams for that registration number.');
    } finally {
      setStudentExamsLoading(false);
    }
  };

  const fetchMarksheet = async (format = 'json') => {
    if (!registerNo.trim()) {
      setMarksheetError('Registration number is required.');
      return;
    }
    setMarksheetLoading(true);
    setMarksheetError(null);
    try {
      const res = await schoolApi.getMarksheet({
        registerNo,
        examId: selectedMarksheetExamId || undefined,
        format,
        tenantId,
      });
      setMarksheetData(res?.data ?? null);
      setUseHtmlView(format === 'html' && Boolean(res?.data?.marksheet_html));
    } catch (err) {
      setMarksheetError(err.message || 'Unable to retrieve marksheet.');
    } finally {
      setMarksheetLoading(false);
    }
  };

  const pdfDownloadUrl = registerNo.trim()
    ? schoolApi.getMarksheetPdfUrl({
        registerNo,
        examId: selectedMarksheetExamId || undefined,
        tenantId,
      })
    : '#';

  const admitStudent = admitData?.student || {};
  const admitExam = admitData?.exam || {};
  const admitTimetable = Array.isArray(admitData?.timetable) ? admitData.timetable : [];
  const admitSchool = admitData?.school_details || {};

  const marksheetStudent = marksheetData?.student || studentExamsData?.student || {};
  const marksheetSubjects = Array.isArray(marksheetData?.subjects) ? marksheetData.subjects : [];

  return (
    <>
      <SeoHead
        title="Student Portal — Admit Card & Marksheet"
        description="Look up official examination admit cards, exam timetables, student marksheets, and download PDF grade reports at Newton Academy."
      />

      <PageHeader
        eyebrow="Examination Services"
        title="Student Examination Portal"
        subtitle="Access official examination admit cards, timetables, subject-wise marksheets, and printable PDF reports."
      />

      <section className="py-12 sm:py-16 bg-[#FAFAFA] min-h-[60vh]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">
          {/* Tab Switcher & Section Selector */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 no-print">
            <div className="inline-flex p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm self-start">
              <button
                type="button"
                onClick={() => switchTab('admit-card')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'admit-card'
                    ? 'bg-slate-900 text-white shadow'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <IdCard className="w-4 h-4" />
                Admit Card Lookup
              </button>
              <button
                type="button"
                onClick={() => switchTab('marksheet')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'marksheet'
                    ? 'bg-slate-900 text-white shadow'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                Marksheet Portal
              </button>
            </div>

            <div className="inline-flex p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm self-start">
              {['main', 'junior'].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => switchPortalSection(key)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    activeSectionKey === key
                      ? 'bg-gold text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {SCHOOL_SECTIONS[key].label} (#{SCHOOL_SECTIONS[key].tenantId})
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'admit-card' ? (
            <div className="space-y-8">
              {/* Admit Card Form */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm no-print">
                <h2 className="text-2xl font-serif font-semibold text-slate-900 mb-2">
                  Download Admit Card
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  Select your published examination and enter your Roll Number or Registration Number.
                </p>

                {admitExamsError && (
                  <div className="mb-5">
                    <ErrorAlert message={admitExamsError} onRetry={loadAdmitExams} />
                  </div>
                )}

                <form
                  onSubmit={handleAdmitSubmit}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
                >
                  <div className="md:col-span-5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Examination <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      disabled={admitExamsLoading}
                      value={effectiveAdmitExamId}
                      onChange={(e) => setSelectedAdmitExamId(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-gold disabled:bg-slate-50"
                    >
                      {admitExamsLoading ? (
                        <option value="">Loading published exams...</option>
                      ) : admitExams.length === 0 ? (
                        <option value="">No exams available</option>
                      ) : (
                        admitExams.map((exam) => (
                          <option key={exam.id} value={exam.id}>
                            {exam.name} {exam.session ? `(${exam.session})` : ''}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Roll No / Register No <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={rollNo}
                      onChange={(e) => setRollNo(e.target.value)}
                      placeholder="Enter roll or register number"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <button
                      type="submit"
                      disabled={admitLoading || admitExamsLoading}
                      className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-sm font-semibold uppercase tracking-wider transition-colors disabled:opacity-60"
                    >
                      <Search className="w-4 h-4" />
                      {admitLoading ? 'Fetching...' : 'Get Admit Card'}
                    </button>
                  </div>
                </form>

                {admitError && (
                  <div className="mt-5">
                    <ErrorAlert message={admitError} />
                  </div>
                )}
              </div>

              {/* Printable Admit Card */}
              {admitData && (
                <div className="bg-white rounded-3xl border-2 border-slate-300 p-6 sm:p-10 shadow-md print-area">
                  <div className="flex items-center justify-between gap-4 pb-6 border-b-2 border-slate-900 mb-6">
                    <div className="flex items-center gap-4">
                      <SchoolLogo
                        src={activeSection.logoUrl}
                        fallbackSrc={activeSection.fallbackLogoUrl}
                        alt={`${activeSection.name} Logo`}
                        className="h-14 w-auto"
                      />
                      <div>
                        <h3 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
                          {admitSchool.school_name || admitSchool.name || activeSection.name}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600">
                          {admitSchool.address || activeSection.contact.address}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-3 py-1 rounded-lg bg-slate-900 text-gold-light text-xs font-bold uppercase tracking-wider">
                        Admit Card
                      </span>
                      <p className="text-xs text-slate-500 mt-1">{admitExam.name}</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 bg-slate-50 rounded-2xl p-5 border border-slate-200 mb-6">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-3 text-sm flex-1">
                      <div>
                        <span className="text-xs text-slate-500 block">Student Name</span>
                        <span className="font-semibold text-slate-900">
                          {admitStudent.full_name ||
                            admitStudent.name ||
                            [admitStudent.first_name, admitStudent.last_name]
                              .filter(Boolean)
                              .join(' ') ||
                            '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Roll Number</span>
                        <span className="font-semibold text-slate-900">
                          {admitStudent.roll || admitStudent.roll_no || rollNo}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Register No</span>
                        <span className="font-semibold text-slate-900">
                          {admitStudent.register_no || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Class</span>
                        <span className="font-semibold text-slate-900">
                          {admitStudent.class_name || admitStudent.class || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Section</span>
                        <span className="font-semibold text-slate-900">
                          {admitStudent.section_name || admitStudent.section || '-'}
                        </span>
                      </div>
                    </div>

                    <AvatarImage
                      src={admitStudent.photo_url || admitStudent.photo}
                      name={admitStudent.full_name || admitStudent.name || 'Student'}
                      className="w-24 h-24 rounded-xl border border-slate-300"
                      textClassName="text-2xl"
                    />
                  </div>

                  <h4 className="text-lg font-serif font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gold-dark" />
                    Examination Timetable
                  </h4>

                  {admitTimetable.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">
                      No timetable rows attached to this examination yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-100 text-xs uppercase tracking-wider text-slate-600">
                          <tr>
                            <th className="py-3 px-4">Subject</th>
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4">Time</th>
                            <th className="py-3 px-4">Room / Hall</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {admitTimetable.map((row, idx) => (
                            <tr key={row.id ?? idx}>
                              <td className="py-3 px-4 font-semibold text-slate-900">
                                {row.subject_name || row.subject || '-'}
                              </td>
                              <td className="py-3 px-4 text-slate-700">
                                {formatDate(row.exam_date || row.date) || '-'}
                              </td>
                              <td className="py-3 px-4 text-slate-700">
                                {row.time ||
                                  [row.time_start || row.start_time, row.time_end || row.end_time]
                                    .filter(Boolean)
                                    .join(' - ') ||
                                  '-'}
                              </td>
                              <td className="py-3 px-4 text-slate-700">
                                {row.hall_no || row.room_no || row.room || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="mt-6 flex justify-end no-print">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-xs font-semibold uppercase tracking-wider transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                      Print Admit Card
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Marksheet Portal Tab */
            <div className="space-y-8">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm no-print">
                <h2 className="text-2xl font-serif font-semibold text-slate-900 mb-2">
                  Student Marksheet & Result Portal
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  Enter your Student Registration Number to retrieve your published exams and view or download your official marksheet.
                </p>

                <form
                  onSubmit={handleFindStudentExams}
                  className="flex flex-col sm:flex-row gap-3 mb-5"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={registerNo}
                      onChange={(e) => setRegisterNo(e.target.value)}
                      placeholder="Enter Student Registration Number"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={studentExamsLoading}
                    className="px-6 py-3 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-sm font-semibold uppercase tracking-wider transition-colors disabled:opacity-60"
                  >
                    {studentExamsLoading ? 'Searching...' : 'Load Student Exams'}
                  </button>
                </form>

                {studentExamsError && <ErrorAlert message={studentExamsError} />}

                {studentExamsData && (
                  <div className="mt-5 pt-5 border-t border-slate-200 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-500">Student</p>
                        <p className="font-semibold text-slate-900">
                          {studentExamsData.student?.full_name ||
                            studentExamsData.student?.name ||
                            registerNo}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                        <select
                          value={selectedMarksheetExamId}
                          onChange={(e) => setSelectedMarksheetExamId(e.target.value)}
                          aria-label="Select student exam"
                          className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white min-w-[220px] focus:outline-none focus:border-gold"
                        >
                          <option value="">Latest / All Exams</option>
                          {(studentExamsData.exams || []).map((exam) => (
                            <option key={exam.id} value={exam.id}>
                              {exam.name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={marksheetLoading}
                          onClick={() => fetchMarksheet('json')}
                          className="px-5 py-2.5 rounded-xl bg-gold text-slate-950 hover:bg-gold-light text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-60"
                        >
                          {marksheetLoading ? 'Loading...' : 'View Marksheet'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {marksheetError && (
                  <div className="mt-5">
                    <ErrorAlert message={marksheetError} />
                  </div>
                )}
              </div>

              {/* Rendered Marksheet */}
              {marksheetData && (
                <div className="bg-white rounded-3xl border-2 border-slate-300 p-6 sm:p-10 shadow-md print-area">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 mb-6 no-print">
                    <h3 className="text-xl font-serif font-semibold text-slate-900">
                      Official Academic Marksheet
                    </h3>
                    <div className="flex flex-wrap items-center gap-3">
                      {marksheetData.marksheet_html && (
                        <button
                          type="button"
                          onClick={() => setUseHtmlView((prev) => !prev)}
                          className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:border-gold"
                        >
                          {useHtmlView ? 'Structured View' : 'Official HTML View'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:border-gold"
                      >
                        <Printer className="w-4 h-4" />
                        Print
                      </button>
                      <a
                        href={marksheetData.pdf_url || pdfDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-900 text-white hover:bg-gold-dark text-xs font-semibold uppercase tracking-wider transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Download PDF
                      </a>
                    </div>
                  </div>

                  {useHtmlView && marksheetData.marksheet_html ? (
                    <iframe
                      title="Official Student Marksheet"
                      srcDoc={marksheetData.marksheet_html}
                      className="w-full min-h-[640px] border border-slate-200 rounded-xl bg-white"
                      sandbox="allow-same-origin"
                    />
                  ) : (
                    <>
                      {/* Header */}
                      <div className="flex items-center justify-between gap-4 pb-6 border-b-2 border-slate-900 mb-6">
                        <div className="flex items-center gap-4">
                          <SchoolLogo
                            src={activeSection.logoUrl}
                            fallbackSrc={activeSection.fallbackLogoUrl}
                            alt={`${activeSection.name} Logo`}
                            className="h-14 w-auto"
                          />
                          <div>
                            <h4 className="text-2xl font-serif font-bold text-slate-900">
                              {activeSection.name}
                            </h4>
                            <p className="text-xs text-slate-600">{activeSection.contact.address}</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-lg bg-slate-900 text-gold-light text-xs font-bold uppercase tracking-wider">
                          Statement of Marks
                        </span>
                      </div>

                      {/* Student Summary */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 rounded-2xl p-5 border border-slate-200 mb-6 text-sm">
                        <div>
                          <span className="text-xs text-slate-500 block">Student Name</span>
                          <span className="font-semibold text-slate-900">
                            {marksheetStudent.full_name || marksheetStudent.name || '-'}
                          </span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Register No</span>
                          <span className="font-semibold text-slate-900">
                            {marksheetStudent.register_no || registerNo}
                          </span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Class</span>
                          <span className="font-semibold text-slate-900">
                            {marksheetStudent.class_name || marksheetStudent.class || '-'}
                          </span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Section</span>
                          <span className="font-semibold text-slate-900">
                            {marksheetStudent.section_name || marksheetStudent.section || '-'}
                          </span>
                        </div>
                      </div>

                      {/* Subjects Table */}
                      <div className="overflow-x-auto border border-slate-200 rounded-2xl mb-6">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-100 text-xs uppercase tracking-wider text-slate-600">
                            <tr>
                              <th className="py-3 px-4">Subject</th>
                              <th className="py-3 px-4 text-right">Full Marks</th>
                              <th className="py-3 px-4 text-right">Obtained</th>
                              <th className="py-3 px-4 text-center">Grade</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {marksheetSubjects.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="py-6 text-center text-slate-500">
                                  No subject marks recorded for this exam.
                                </td>
                              </tr>
                            ) : (
                              marksheetSubjects.map((subj, idx) => (
                                <tr key={subj.id ?? idx}>
                                  <td className="py-3 px-4 font-semibold text-slate-900">
                                    {subj.subject_name || subj.name || subj.subject || '-'}
                                  </td>
                                  <td className="py-3 px-4 text-right text-slate-600">
                                    {subj.full_marks ?? subj.max_marks ?? subj.total_marks ?? '-'}
                                  </td>
                                  <td className="py-3 px-4 text-right font-semibold text-slate-900">
                                    {subj.obtained_marks ?? subj.marks ?? subj.mark ?? '-'}
                                  </td>
                                  <td className="py-3 px-4 text-center font-semibold text-gold-dark">
                                    {subj.grade || '-'}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Aggregate Result Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                          <span className="text-xs uppercase tracking-wider text-slate-500 block">
                            Total Marks
                          </span>
                          <span className="text-xl font-bold text-slate-900 mt-1 block">
                            {marksheetData.total_marks ?? '-'}
                          </span>
                        </div>
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                          <span className="text-xs uppercase tracking-wider text-slate-500 block">
                            Percentage
                          </span>
                          <span className="text-xl font-bold text-slate-900 mt-1 block">
                            {marksheetData.percentage !== undefined &&
                            marksheetData.percentage !== null
                              ? `${marksheetData.percentage}%`
                              : '-'}
                          </span>
                        </div>
                        <div className="bg-amber-50 border border-gold/30 rounded-xl p-4 text-center">
                          <span className="text-xs uppercase tracking-wider text-gold-dark block">
                            Grade
                          </span>
                          <span className="text-xl font-bold text-slate-900 mt-1 block">
                            {marksheetData.grade || '-'}
                          </span>
                        </div>
                        <div className="bg-slate-900 text-white rounded-xl p-4 text-center">
                          <span className="text-xs uppercase tracking-wider text-gold-light flex items-center justify-center gap-1">
                            <Award className="w-3.5 h-3.5" />
                            Rank
                          </span>
                          <span className="text-xl font-bold mt-1 block">
                            {marksheetData.rank || '-'}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default StudentPortalPage;
