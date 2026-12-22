import User from "../models/User.js";

/**
 * Use AFTER your `protect` middleware.
 * The React guard is cosmetic; this is the real gate.
 *
 * Reads the role from the database, not the login token. A token lasts 20 days,
 * so a volunteer removed by an admin would otherwise keep access until it ran out.
 */
export default async function isVolunteer(req, res, next) {
  try {
    const user = await User.findById(req.userId).select("role").lean();
    const role = user?.role;
    if (role === "volunteer" || role === "admin") {
      req.user = { ...req.user, role };
      return next();
    }
    return res.status(403).json({ error: "Volunteer access required" });
  } catch {
    return res.status(500).json({ error: "Could not check volunteer access" });
  }
}
