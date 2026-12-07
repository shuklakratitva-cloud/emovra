/**
 * Use AFTER your `protect` middleware.
 * The React guard is cosmetic; this is the real gate.
 */
export default function isVolunteer(req, res, next) {
  const role = req.user && req.user.role;
  if (role === "volunteer" || role === "admin") return next();
  return res.status(403).json({ error: "Volunteer access required" });
}
