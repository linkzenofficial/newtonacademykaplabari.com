export function getInitials(name = '') {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function stripHtml(html = '') {
  if (!html) return '';
  return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function truncateText(text = '', maxLength = 140) {
  const clean = stripHtml(text);
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}…`;
}

export function resolveNoticeAttachment(notice) {
  if (!notice) return null;
  const type = notice.attachment_type || 'none';
  if (type === 'file') {
    const url = notice.attachment_file_url || notice.action_url;
    if (!url) return null;
    return {
      type: 'file',
      url,
      label: notice.attachment_name || 'Download File',
    };
  }
  if (type === 'link') {
    const url = notice.attachment_link || notice.action_url;
    if (!url) return null;
    return {
      type: 'link',
      url,
      label: notice.attachment_name || 'Open Link',
    };
  }
  if (notice.action_url) {
    return {
      type: 'link',
      url: notice.action_url,
      label: notice.attachment_name || 'View Attachment',
    };
  }
  return null;
}

/**
 * Extract safe iframe src from an HTML map_iframe snippet if possible,
 * ensuring only valid https/http iframe sources are rendered.
 */
export function extractMapIframeSrc(mapIframeHtml = '') {
  if (!mapIframeHtml || typeof mapIframeHtml !== 'string') return null;
  const trimmed = mapIframeHtml.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const match = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (match && /^https?:\/\//i.test(match[1])) {
    return match[1];
  }
  return null;
}

const NON_TEACHING_KEYWORDS = [
  '4 gate',
  '4th grade',
  'grade iv',
  'grade-iv',
  'grade 4',
  'non-teaching',
  'non teaching',
  'support staff',
  'office staff',
  'clerk',
  'peon',
  'accountant',
  'librarian',
  'driver',
  'guard',
  'watchman',
  'cleaner',
  'sweeper',
  'attendant',
  'caretaker',
  'chowkidar',
  'helper',
];

export function isNonTeachingStaff(staff) {
  if (!staff) return false;
  const rolePrefix = String(staff.role_prefix || '').trim().toLowerCase();
  const roleName = String(staff.role_name || '').trim().toLowerCase();
  if (rolePrefix && rolePrefix !== 'teacher') return true;
  if (roleName && roleName !== 'teacher' && !roleName.includes('teacher')) return true;
  const combined = `${staff.department_name || ''} ${staff.designation_name || ''} ${roleName}`.toLowerCase();
  return NON_TEACHING_KEYWORDS.some((kw) => combined.includes(kw));
}

