import axios from "axios";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import getBuffer from "../utils/buffer.js";
import { sql } from "../utils/db.js";
import ErrorHandler from "../utils/errorHandler.js";
import { TryCatch } from "../utils/TryCatch.js";

const googleClient = new OAuth2Client();

const signLoginToken = (userId: number) =>
  jwt.sign({ id: userId }, process.env.JWT_SEC as string, { expiresIn: "15d" });

const findUserByEmail = async (email: string) => {
  const rows = await sql`
  SELECT u.user_id, u.name, u.email, u.phone_number, u.role, u.bio, u.resume, u.profile_pic, u.subscription,
    ARRAY_AGG(s.name) FILTER (WHERE s.name IS NOT NULL) as skills
  FROM users u
  LEFT JOIN user_skills us ON u.user_id = us.user_id
  LEFT JOIN skills s ON us.skill_id = s.skill_id
  WHERE LOWER(u.email) = ${email.toLowerCase()} GROUP BY u.user_id;
  `;
  if (rows.length === 0) return null;
  const user = rows[0];
  user.skills = user.skills || [];
  return user;
};

/**
 * POST /api/auth/google  { credential }
 * `credential` is the ID token from Google's "Sign in with Google" button.
 * - Existing account (same email) -> logged in.
 * - New account -> a 30-minute setup token; the frontend then collects
 *   role / phone (/ resume) and calls /google/complete.
 */
export const googleAuth = TryCatch(async (req, res) => {
  const { credential } = req.body;
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) throw new ErrorHandler(500, "Google sign-in is not configured");
  if (!credential) throw new ErrorHandler(400, "Missing Google credential");

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
    payload = ticket.getPayload();
  } catch {
    throw new ErrorHandler(401, "Invalid Google sign-in. Please try again.");
  }

  if (!payload?.email || !payload.email_verified) {
    throw new ErrorHandler(401, "Your Google email is not verified");
  }

  const email = payload.email.toLowerCase();
  const existing = await findUserByEmail(email);

  if (existing) {
    return res.json({
      message: "user Loggedin",
      userObject: existing,
      token: signLoginToken(existing.user_id),
    });
  }

  const setupToken = jwt.sign(
    { type: "google-setup", email, name: payload.name || "" },
    process.env.JWT_SEC as string,
    { expiresIn: "30m" }
  );

  res.json({
    needsSetup: true,
    setupToken,
    profile: { email, name: payload.name || "", picture: payload.picture || "" },
  });
});

/**
 * POST /api/auth/google/complete  (multipart)
 * fields: setupToken, role, phoneNumber, name?, bio? ; file (resume PDF, job seekers)
 */
export const googleComplete = TryCatch(async (req, res) => {
  const { setupToken, role, phoneNumber, bio } = req.body;

  let decoded: any;
  try {
    decoded = jwt.verify(String(setupToken || ""), process.env.JWT_SEC as string);
  } catch {
    throw new ErrorHandler(400, "Your sign-up session expired. Please continue with Google again.");
  }
  if (decoded.type !== "google-setup" || !decoded.email) {
    throw new ErrorHandler(400, "Invalid sign-up session");
  }

  const email: string = decoded.email;
  const name = String(req.body.name || decoded.name || "").trim();

  if (!name || !phoneNumber || !role) throw new ErrorHandler(400, "Please fill all details");
  if (role !== "jobseeker" && role !== "recruiter") throw new ErrorHandler(400, "Invalid role");

  // Account may have been created meanwhile (double submit, other tab).
  const already = await findUserByEmail(email);
  if (already) {
    return res.json({
      message: "user Loggedin",
      userObject: already,
      token: signLoginToken(already.user_id),
    });
  }

  // Google users have no password; store an unusable random hash.
  // They can set one later with "Forgot password".
  const password = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);

  let created;
  if (role === "recruiter") {
    [created] = await sql`
      INSERT INTO users (name, email, password, phone_number, role)
      VALUES (${name}, ${email}, ${password}, ${phoneNumber}, ${role})
      RETURNING user_id`;
  } else {
    const file = req.file;
    if (!file) throw new ErrorHandler(400, "Resume file is required for jobseekers");
    const fileBuffer = getBuffer(file);
    if (!fileBuffer || !fileBuffer.content) throw new ErrorHandler(500, "Failed to generate buffer");

    const { data } = await axios.post(
      `${process.env.UPLOAD_SERVICE}/api/utils/upload`,
      { buffer: fileBuffer.content },
      { headers: { "x-internal-mail-key": process.env.INTERNAL_MAIL_KEY || "" } }
    );
    [created] = await sql`
      INSERT INTO users (name, email, password, phone_number, role, bio, resume, resume_public_id)
      VALUES (${name}, ${email}, ${password}, ${phoneNumber}, ${role}, ${bio || ""}, ${data.url}, ${data.public_id})
      RETURNING user_id`;
  }

  const user = await findUserByEmail(email);
  res.json({
    message: "user Registered",
    registeredUser: user,
    token: signLoginToken(created.user_id),
  });
});
