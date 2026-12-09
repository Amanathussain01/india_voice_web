import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { readDb, writeDb } from "./models/dbStore.js";
import { legacyPermissions } from "./utils/permissions.js";
import { upload, serviceUpload, videoUpload, uploadDir } from "./config/uploadConfig.js";
import { cleanImageList, areaNameMatches, nextReporterId, isMine, makeId, slugify, sanitizePostHtml } from "./utils/shared.js";
import createPublicRouter from "./routes/publicRoutes.js";
import createAuthUserRouter from "./routes/authUserRoutes.js";
import createDashboardEditorialRouter from "./routes/dashboardEditorialRoutes.js";
import createServiceGrievanceRouter from "./routes/serviceGrievanceRoutes.js";

const app = express();
const sessions = new Map();
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3007,http://localhost:3000,http://localhost:5173,http://localhost:5177")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  },
}));
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", (req, res, next) => {
  const requestedFilename = path.basename(req.path);
  const db = readDb();
  const grievance = (db.grievances || []).find(item => item.image && path.basename(String(item.image)) === requestedFilename);
  const job = (db.jobApplications || []).find(item => [item.resume, item.profilePhoto].some(file => file && path.basename(file) === requestedFilename));
  const branding = (db.brandingRequests || []).find(item => (item.referenceFiles || []).some(file => file && path.basename(file) === requestedFilename));
  const mediaAsset = (db.mediaAssets || []).find(item => item.filename === requestedFilename);
  const linkedPublishedPost = (db.posts || []).find(post =>
    post.status === "published" && post.visibility !== "private" &&
    [post.image, ...(post.images || [])].some(url => url && path.basename(String(url).split("?")[0]) === requestedFilename)
  );
  if (linkedPublishedPost && !grievance && !job && !branding) return next();
  const record = grievance || job || branding || mediaAsset;
  return auth(req, res, () => {
    const admin = req.user.role === "full-admin";
    if (!record) {
      if (admin || hasPermission(req.user, "media.manage")) return next();
      return res.status(403).json({ message: "You do not have permission to view this uploaded file" });
    }
    const owner = record.userId && record.userId === req.user.id;
    const serviceAccess = job ? hasPermission(req.user, "services.view_jobs") : branding ? hasPermission(req.user, "services.view_branding") : false;
    const mediaAccess = mediaAsset && hasPermission(req.user, "media.manage");
    const linkedPost = mediaAsset && (db.posts || []).find(post => [post.image, ...(post.images || [])].some(url => url && path.basename(String(url).split("?")[0]) === requestedFilename));
    const postMediaAccess = linkedPost && ((linkedPost.status === "published" && hasPermission(req.user, "posts.read_published")) || (linkedPost.status === "pending" && hasPermission(req.user, "posts.read_pending")) || hasPermission(req.user, "posts.edit_all") || (hasPermission(req.user, "posts.edit_own") && isMine(linkedPost, req.user)));
    const grievanceAccess = grievance && (hasPermission(req.user, "grievances.view") || canViewGrievance(grievance, req.user));
    if (!owner && !admin && !serviceAccess && !mediaAccess && !postMediaAccess && !grievanceAccess) return res.status(403).json({ message: "You do not have permission to view this uploaded file" });
    return next();
  });
}, express.static(uploadDir));

const BACKEND_URL = () => process.env.PUBLIC_BACKEND_URL || process.env.BACKEND_URL || "http://localhost:5013";
function canViewGrievance(grievance, user) {
  return user?.role === "full-admin" || hasPermission(user, "grievances.view") ||
    (hasPermission(user, "grievances.manage_assigned") && Boolean(grievance.assignedReporterId && grievance.assignedReporterId === user?.id)) ||
    Boolean(grievance.assignedReporterId && grievance.assignedReporterId === user?.id);
}


const DESIGNATIONS = ["Super Admin", "Administrator", "Reporter", "Senior Reporter", "District Bureau Chief", "State Bureau Chief", "Bureau Chief", "News Anchor", "Video Journalist", "Photojournalist", "Sub-Editor", "News Editor", "Content Writer", "Digital News Editor", "Social Media Manager", "Camera Operator", "Other"];
const PERMISSION_GROUPS = {
  dashboard: ["dashboard.access", "dashboard.stats.view", "dashboard.activities.view"],
  posts: ["posts.read_published", "posts.read_pending", "posts.create", "posts.edit_own", "posts.edit_all", "posts.submit", "posts.approve", "posts.reject", "posts.publish", "posts.delete"],
  media: ["media.upload_images", "media.upload_videos", "media.manage", "media.delete"],
  editorial: ["editorial.categories.manage", "editorial.tags.manage", "editorial.headlines.edit", "editorial.content.manage"],
  grievances: ["grievances.view", "grievances.manage_assigned", "grievances.assign_reporters", "grievances.publish"],
  users: ["users.view_team", "users.view_public", "users.edit", "users.block_public", "users.manage_permissions"],
  services: ["services.view_jobs", "services.manage_applications", "services.view_branding", "services.manage_branding"],
  analytics: ["analytics.view", "feedback.view", "feedback.manage"],
  admin: ["settings.manage", "admins.manage"],
};
const ALL_PERMISSIONS = Object.values(PERMISSION_GROUPS).flat();
function hasPermission(user, permission) {
  if (user?.role === "full-admin" || user?.fullAccess === true) return true;
  const assigned = Array.isArray(user?.permissions) ? user.permissions : null;
  return assigned ? assigned.includes(permission) : legacyPermissions(user).includes(permission);
}
function requirePermission(permission) {
  return (req, res, next) => hasPermission(req.user, permission)
    ? next()
    : res.status(403).json({ message: `Missing permission: ${permission}` });
}
function requireAnyPermission(...permissions) {
  return (req, res, next) => permissions.some(permission => hasPermission(req.user, permission))
    ? next()
    : res.status(403).json({ message: "You do not have permission for this action" });
}
function cleanUser(user) { const { passwordHash, ...safe } = user; return safe; }
function hashPassword(password) { const salt = crypto.randomBytes(16).toString("hex"); return `scrypt:${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`; }
function verifyPassword(password, stored) {
  if (typeof password !== "string" || !password) return false;
  const [, salt, hash] = String(stored || "").split(":");
  if (!salt || !hash || !/^[0-9a-f]+$/i.test(hash) || hash.length !== 128) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
function hasFullAccess(user) { return user.role === "full-admin" || user.fullAccess === true; }

function auth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const user = token ? sessions.get(token) : null;
  if (!user) return res.status(401).json({ message: "Please login first" });
  if (user._exp && Date.now() > user._exp) {
    sessions.delete(token);
    return res.status(401).json({ message: "Session expired. Please login again." });
  }
  const dbUser = readDb().users.find((item) => item.id === user.id);
  if (!dbUser) { sessions.delete(token); return res.status(401).json({ message: "Your account no longer exists. Please contact the administrator." }); }
  if (dbUser.status === "inactive") { sessions.delete(token); return res.status(403).json({ message: "Your account is inactive. Please contact the administrator." }); }
  if (dbUser.blocked) { sessions.delete(token); return res.status(403).json({ message: dbUser.blockMessage || "Your account has been blocked by the administrator." }); }
  const exp = user._exp || (Date.now() + 24 * 60 * 60 * 1000);
  req.user = cleanUser(dbUser);
  sessions.set(token, { ...req.user, _exp: exp });
  next();
}
function allow(...roles) {
  return (req, res, next) => (roles.includes(req.user.role) || (roles.includes("full-admin") && hasFullAccess(req.user)))
    ? next()
    : res.status(403).json({ message: "You do not have permission for this action" });
}
function publicPost(post) {
  const category = post.categories?.[0] || "देश";
  const absolute = (src) => (src && src.startsWith("/uploads/") ? `${BACKEND_URL()}${src}` : src);
  const images = cleanImageList(post.images).map(absolute);
  return {
    ...post,
    excerpt: post.excerpt ?? post.summary ?? "",
    category,
    image: post.image ? absolute(post.image) : `https://picsum.photos/seed/${encodeURIComponent(post.id)}/1200/700`,
    images,
    date: post.date || new Date(post.publishedAt || post.updatedAt || post.createdAt).toLocaleDateString("hi-IN", { day: "2-digit", month: "long", year: "numeric" }),
    href: `/article/${encodeURIComponent(post.slug || post.id)}`,
    slug: post.slug || post.id,
  };
}

const publicRouter = createPublicRouter({ readDb, publicPost, areaNameMatches });
app.use(publicRouter);

app.use(createAuthUserRouter({ readDb, writeDb, sessions, crypto, auth, allow, requireAnyPermission, hasPermission, cleanUser, hashPassword, verifyPassword, makeId, nextReporterId, ALL_PERMISSIONS, DESIGNATIONS, legacyPermissions }));

app.use(createDashboardEditorialRouter({ readDb, writeDb, auth, requirePermission, requireAnyPermission, hasPermission, canViewGrievance, makeId, sanitizePostHtml }));

app.use(createServiceGrievanceRouter({ readDb, writeDb, sessions, auth, allow, requirePermission, requireAnyPermission, hasPermission, cleanUser, makeId, areaNameMatches, canViewGrievance, upload, serviceUpload, videoUpload, BACKEND_URL, path, isMine, slugify, fs, uploadDir, cleanImageList, ALL_PERMISSIONS, DESIGNATIONS, sanitizePostHtml }));

app.use((err, _req, res, _next) => {
  console.error(err);
  const isClientError = err?.code === "LIMIT_FILE_SIZE" || err?.code?.startsWith?.("LIMIT_") || err?.message === "Origin not allowed by CORS";
  const status = err?.status || (isClientError ? 400 : 500);
  res.status(status).json({ message: status >= 500 ? "Internal server error" : (err.message || "Bad request") });
});

export default app;