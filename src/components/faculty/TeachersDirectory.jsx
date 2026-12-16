import { useState, useMemo } from 'react';
import { Search, Users, Briefcase, GraduationCap, X } from 'lucide-react';
import { schoolApi } from '../../services/api';
import { useSchool } from '../../context/useSchool';
import { useApiQuery } from '../../hooks/useApiQuery';
import { AvatarImage } from '../ui/SafeImage';
import { SkeletonCard, EmptyState, ErrorAlert } from '../ui/FeedbackStates';

function normalizeRoles(rawRoles, teachers) {
  const list = Array.isArray(rawRoles) ? rawRoles : [];
  const seen = new Set();
  const normalized = [];

  list.forEach((role) => {
    if (!role) return;
    const id = role.id ?? role.role_id ?? role.prefix ?? role.name;
    const name = role.name ?? role.role_name;
    if (!name) return;
    const key = String(id ?? name);
    if (seen.has(key)) return;
    seen.add(key);
    normalized.push({
      id: key,
      name: String(name),
      prefix: String(role.prefix ?? role.role_prefix ?? '').toLowerCase(),
    });
  });

  if (normalized.length === 0 && Array.isArray(teachers)) {
    teachers.forEach((t) => {
      const name = t?.role_name;
      if (!name) return;
      const key = String(t.role_id ?? t.role_prefix ?? name);
      if (seen.has(key)) return;
      seen.add(key);
      normalized.push({
        id: key,
        name: String(name),
        prefix: String(t.role_prefix ?? '').toLowerCase(),
      });
    });
  }

  return normalized;
}

const TeachersDirectory = ({ showHeading = true }) => {
  const { school } = useSchool();
  const tenantId = school.tenantId;

  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [teacherDetail, setTeacherDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  const {
    data: directoryData,
    loading,
    error,
    refetch,
  } = useApiQuery(
    async (signal) => {
      const [teachersRes, deptRes] = await Promise.all([
        schoolApi.getAllTeachers(signal, tenantId),
        schoolApi.getTeacherDepartments(signal, tenantId),
      ]);
      const rawTeachers = Array.isArray(teachersRes?.data?.teachers)
        ? teachersRes.data.teachers
        : [];
      const rawDepts = Array.isArray(deptRes?.data) ? deptRes.data : [];
      const roles = normalizeRoles(teachersRes?.data?.roles, rawTeachers);

      return {
        data: {
          teachers: rawTeachers,
          roles,
          departments: rawDepts.map((d) => ({
            id: d.department_id ?? d.id,
            name: d.department_name ?? d.name,
          })),
        },
      };
    },
    { teachers: [], roles: [], departments: [] },
    [tenantId]
  );

  const teachers = useMemo(() => directoryData?.teachers || [], [directoryData]);
  const roles = useMemo(() => directoryData?.roles || [], [directoryData]);
  const departments = useMemo(() => directoryData?.departments || [], [directoryData]);

  const effectiveDept =
    selectedDept === 'all' || departments.some((d) => String(d.id) === String(selectedDept))
      ? selectedDept
      : 'all';

  const effectiveRole =
    selectedRole === 'all' || roles.some((r) => String(r.id) === String(selectedRole))
      ? selectedRole
      : 'all';

  const selectedDeptObj = useMemo(
    () => departments.find((d) => String(d.id) === String(effectiveDept)) || null,
    [departments, effectiveDept]
  );

  const selectedRoleObj = useMemo(
    () => roles.find((r) => String(r.id) === String(effectiveRole)) || null,
    [roles, effectiveRole]
  );

  const openTeacherProfile = async (teacher) => {
    setSelectedTeacherId(teacher.id);
    setTeacherDetail(teacher);
    setDetailLoading(true);
    setDetailError(null);
    try {
      const res = await schoolApi.getTeacherById(teacher.id, undefined, tenantId);
      if (res?.data) {
        setTeacherDetail(res.data);
      }
    } catch (err) {
      setDetailError(err.message || 'Could not load full staff profile.');
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const deptMatch =
        effectiveDept === 'all' ||
        String(t.department_id ?? '') === String(effectiveDept) ||
        String(t.department ?? '') === String(effectiveDept) ||
        (selectedDeptObj &&
          (t.department_name || '').trim().toLowerCase() ===
            selectedDeptObj.name.trim().toLowerCase());

      const roleMatch =
        effectiveRole === 'all' ||
        String(t.role_id ?? '') === String(effectiveRole) ||
        (selectedRoleObj &&
          ((t.role_prefix || '').trim().toLowerCase() === selectedRoleObj.prefix ||
            (t.role_name || '').trim().toLowerCase() ===
              selectedRoleObj.name.trim().toLowerCase()));

      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        (t.name || '').toLowerCase().includes(q) ||
        (t.qualification || '').toLowerCase().includes(q) ||
        (t.designation_name || '').toLowerCase().includes(q) ||
        (t.department_name || '').toLowerCase().includes(q) ||
        (t.role_name || '').toLowerCase().includes(q);

      return deptMatch && roleMatch && searchMatch;
    });
  }, [teachers, effectiveDept, selectedDeptObj, effectiveRole, selectedRoleObj, searchQuery]);

  return (
    <div>
      {showHeading && (
        <div className="mb-8">
          <p className="text-gold-dark uppercase tracking-[0.2em] text-xs font-semibold mb-2">
            Faculty &amp; Staff Directory
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-slate-900">
            Our Teachers &amp; School Staff
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            Filter by staff role or academic department, or click any member to view qualifications and experience.
          </p>
        </div>
      )}

      {/* Role Filter Tabs + Search + Department Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 mb-8 shadow-sm space-y-4">
        {roles.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter by staff role">
            <button
              type="button"
              role="tab"
              aria-selected={effectiveRole === 'all'}
              onClick={() => setSelectedRole('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                effectiveRole === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Roles ({teachers.length})
            </button>
            {roles.map((role) => (
              <button
                key={role.id}
                type="button"
                role="tab"
                aria-selected={String(effectiveRole) === String(role.id)}
                onClick={() => setSelectedRole(String(role.id))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  String(effectiveRole) === String(role.id)
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {role.name}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search staff by name, role, designation, qualification, or department..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-gold"
            />
          </div>

          {roles.length > 0 && (
            <select
              value={effectiveRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              aria-label="Filter by staff role"
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:border-gold md:w-52"
            >
              <option value="all">All Roles</option>
              {roles.map((role) => (
                <option key={role.id} value={String(role.id)}>
                  {role.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={effectiveDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            aria-label="Filter by department"
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:border-gold md:w-64"
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={String(dept.id)}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {departments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedDept('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                effectiveDept === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Departments
            </button>
            {departments.map((dept) => (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSelectedDept(String(dept.id))}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  String(effectiveDept) === String(dept.id)
                    ? 'bg-gold text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {dept.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {error ? (
        <ErrorAlert message={error} onRetry={refetch} />
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      ) : filteredTeachers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={teachers.length === 0 ? 'Content syncing soon' : 'No Staff Members Found'}
          description={
            teachers.length === 0
              ? 'Faculty and staff profiles will appear here automatically once the local CMS bundle is synced.'
              : 'No staff members match the selected role, department, or search query.'
          }
          action={
            (effectiveDept !== 'all' || effectiveRole !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDept('all');
                  setSelectedRole('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeachers.map((teacher) => (
            <button
              key={teacher.id}
              type="button"
              onClick={() => openTeacherProfile(teacher)}
              className="text-left bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md hover:border-gold/50 transition-all group flex items-start gap-4"
            >
              <AvatarImage
                src={teacher.photo_url}
                name={teacher.name}
                className="w-16 h-16 rounded-2xl border border-slate-200"
                textClassName="text-lg"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  {teacher.role_name && (
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-white bg-slate-900 px-2.5 py-0.5 rounded-full">
                      {teacher.role_name}
                    </span>
                  )}
                  {teacher.designation_name && (
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
                      {teacher.designation_name}
                    </span>
                  )}
                  {teacher.department_name && (
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-gold-dark bg-amber-50 border border-gold/25 px-2.5 py-0.5 rounded-full">
                      {teacher.department_name}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-serif font-semibold text-slate-900 group-hover:text-gold-dark transition-colors truncate">
                  {teacher.name}
                </h3>
                {teacher.qualification && (
                  <p className="text-xs text-slate-600 mt-1.5 flex items-center gap-1.5 truncate">
                    <GraduationCap className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                    <span className="truncate">{teacher.qualification}</span>
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Staff Profile Modal */}
      {selectedTeacherId !== null && teacherDetail && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTeacherId(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 sm:p-8 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedTeacherId(null)}
              aria-label="Close staff profile"
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-500"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 mb-6">
              <AvatarImage
                src={teacherDetail.photo_url}
                name={teacherDetail.name}
                className="w-24 h-24 rounded-2xl border-2 border-gold/30"
                textClassName="text-2xl"
              />
              <div className="text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mb-2">
                  {teacherDetail.role_name && (
                    <span className="inline-block text-xs font-semibold uppercase tracking-wider text-white bg-slate-900 px-3 py-0.5 rounded-full">
                      {teacherDetail.role_name}
                    </span>
                  )}
                  {teacherDetail.designation_name && (
                    <span className="inline-block text-xs font-semibold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-200 px-3 py-0.5 rounded-full">
                      {teacherDetail.designation_name}
                    </span>
                  )}
                  {teacherDetail.department_name && (
                    <span className="inline-block text-xs font-semibold uppercase tracking-wider text-gold-dark bg-amber-50 border border-gold/25 px-3 py-0.5 rounded-full">
                      {teacherDetail.department_name}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-serif font-semibold text-slate-900">
                  {teacherDetail.name}
                </h3>
              </div>
            </div>

            {detailLoading && (
              <p className="text-xs text-slate-400 mb-3">Refreshing profile details...</p>
            )}
            {detailError && <ErrorAlert message={detailError} />}

            <div className="space-y-3 bg-slate-50 rounded-2xl p-4 border border-slate-200/80 text-sm">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400 block">
                    Qualification
                  </span>
                  <span className="font-medium text-slate-800">
                    {teacherDetail.qualification || 'Not specified'}
                  </span>
                </div>
              </div>

              {(teacherDetail.total_experience || teacherDetail.experience_details) && (
                <div className="flex items-start gap-3">
                  <Briefcase className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs uppercase tracking-wider text-slate-400 block">
                      Experience
                    </span>
                    <span className="font-medium text-slate-800">
                      {[teacherDetail.total_experience, teacherDetail.experience_details]
                        .filter(Boolean)
                        .join(' — ')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {(teacherDetail.facebook_url ||
              teacherDetail.twitter_url ||
              teacherDetail.linkedin_url) && (
              <div className="mt-5 flex flex-wrap gap-3">
                {teacherDetail.facebook_url && (
                  <a
                    href={teacherDetail.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-gold hover:text-gold-dark"
                  >
                    Facebook
                  </a>
                )}
                {teacherDetail.twitter_url && (
                  <a
                    href={teacherDetail.twitter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-gold hover:text-gold-dark"
                  >
                    Twitter / X
                  </a>
                )}
                {teacherDetail.linkedin_url && (
                  <a
                    href={teacherDetail.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-gold hover:text-gold-dark"
                  >
                    LinkedIn
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TeachersDirectory;
