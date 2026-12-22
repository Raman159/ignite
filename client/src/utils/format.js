export const isAdmin = u => ['admin', 'super_admin'].includes(u?.role);
export const eligible = u => u?.active && u?.email_verified_at && (isAdmin(u) || u.approved_at);
export const date = s => s ? new Date(s.replace(' ', 'T') + (s.includes('T') ? '' : 'Z')).toLocaleString('en-NP', {
  timeZone: 'Asia/Kathmandu',
  dateStyle: 'medium',
  timeStyle: 'short'
}) : '';
export const money = n => new Intl.NumberFormat('en-NP', {
  style: 'currency',
  currency: 'NPR',
  maximumFractionDigits: 0
}).format(n);
export const formatCount = v => v == null || !/^\d+$/.test(String(v)) ? 'Unavailable' : BigInt(v).toLocaleString('en-NP');
export const errorText = e => e?.message || String(e);
