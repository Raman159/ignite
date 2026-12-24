export const adminRole = (role) => ["admin", "super_admin"].includes(role);
export const canUse = (u) =>
  Boolean(
    u?.active &&
    ["super_admin", "admin", "company", "ugc_creator"].includes(u.role) &&
    u.email_verified_at &&
    (adminRole(u.role) || u.approved_at),
  );
export const campaignTransitions = {
  draft: ["published", "cancelled"],
  published: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
export const canTransition = (from, to) =>
  campaignTransitions[from]?.includes(to) ?? false;
export const sameId = (a, b) => String(a) === String(b);
export const isParticipant = (c, id) =>
  Boolean(c && (sameId(c.brand_id, id) || sameId(c.creator_id, id)));
export const publicUser = (u) => ({
  id: String(u.id),
  name: u.name,
  role: u.role,
  email: u.email,
  phone: u.phone,
  gender: u.gender || "other",
  bio: u.bio,
  province: u.province,
  district: u.district,
  active: Boolean(u.active),
  email_verified_at: u.email_verified_at,
  approved_at: u.approved_at,
});
