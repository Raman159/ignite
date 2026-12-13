import bcrypt from "bcryptjs";
import { pool, rows } from "../config/database.js";
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  password = process.env.ADMIN_PASSWORD;
const role = process.env.ADMIN_ROLE || "super_admin";
try {
  if (!["admin", "super_admin"].includes(role))
    throw Error("ADMIN_ROLE must be admin or super_admin");
  if (
    !email ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password) > 72
  )
    throw Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters, <=72 bytes) in shell environment",
    );
  await rows(
    "INSERT INTO users(role,name,email,password_hash,email_verified_at,approved_at) VALUES(?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())",
    [role, "Platform administrator", email, await bcrypt.hash(password, 12)],
  );
  console.log("Administrator created.");
} finally {
  await pool.end();
}
