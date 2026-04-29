require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const jwt = require("jsonwebtoken");
const { Parser } = require("json2csv");
const bcrypt = require("bcrypt");
const ExcelJS = require("exceljs");
const nodemailer = require("nodemailer");
const Razorpay = require("razorpay");
const crypto = require("crypto");

/* ======== Razorpay Config ======== */
console.log("[Startup] Checking Razorpay Configuration...");

const rzpKeyId = (process.env.RAZORPAY_KEY_ID || "").trim();
const rzpKeySecret = (process.env.RAZORPAY_SECRET_KEY || "").trim();

if (!rzpKeyId || !rzpKeySecret) {
  console.error("[Startup] ❌ Razorpay keys missing in .env!");
} else {
  console.log("[Startup] ✅ Razorpay keys loaded:", rzpKeyId.substring(0, 7) + "...");
}

const razorpay = new Razorpay({
  key_id: rzpKeyId,
  key_secret: rzpKeySecret
});

console.log("[Startup] Razorpay Instance initialized. Key ID start:", razorpay.key_id?.substring(0, 7));
if (!razorpay.key_secret) {
  console.error("[Startup] ❌ Razorpay Instance is missing key_secret!");
}

/* ======== Email Config ======== */
const mailTransporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "societyissuetracking@gmail.com",
    pass: process.env.EMAIL_PASS || ""
  }
});

async function sendEmail({ to, subject, html }) {
  if (!process.env.EMAIL_PASS) return; // skip if not configured
  try {
    await mailTransporter.sendMail({
      from: `"Society Management" <${process.env.EMAIL_USER}>`,
      to, subject, html
    });
  } catch (err) {
    if (err.message.includes("Daily user sending limit exceeded")) {
      console.warn("⚠️ GMAIL LIMIT REACHED: Email not sent to", to);
    } else {
      console.error("Email send error:", err.message);
    }
  }
}

function issueCreatedEmailHtml({ name, issue_code, title, category, priority, building_name }) {
  const priorityColor = priority === "High" ? "#dc3545" : priority === "Medium" ? "#ffc107" : "#28a745";
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
    <div style="background:#1a3c5e;padding:20px;text-align:center">
      <h1 style="color:#fff;margin:0;font-size:22px">Society Management System</h1>
    </div>
    <div style="padding:24px">
      <h2 style="color:#1a3c5e">Issue Reported Successfully</h2>
      <p>Dear <strong>${name}</strong>,</p>
      <p>Your issue has been registered. Our secretary will review it shortly.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold;width:40%">Issue ID</td><td style="padding:8px">${issue_code}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Title</td><td style="padding:8px">${title}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Category</td><td style="padding:8px">${category}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Priority</td><td style="padding:8px"><span style="background:${priorityColor};color:#fff;padding:2px 10px;border-radius:12px">${priority}</span></td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Building</td><td style="padding:8px">${building_name}</td></tr>
      </table>
      <p style="color:#666;font-size:13px">You will be notified when the status is updated.</p>
    </div>
    <div style="background:#f0f4f8;padding:12px;text-align:center;font-size:12px;color:#888">
      Society Management System &bull; Do not reply to this email
    </div>
  </div>`;
}

function issueStatusEmailHtml({ name, issue_code, title, oldStatus, newStatus }) {
  const statusColor = newStatus === "Resolved" ? "#28a745" : newStatus === "In Progress" ? "#007bff" : "#ffc107";
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
    <div style="background:#1a3c5e;padding:20px;text-align:center">
      <h1 style="color:#fff;margin:0;font-size:22px">Society Management System</h1>
    </div>
    <div style="padding:24px">
      <h2 style="color:#1a3c5e">Issue Status Updated</h2>
      <p>Dear <strong>${name}</strong>,</p>
      <p>The status of your issue <strong>${issue_code}</strong> has been updated.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold;width:40%">Issue ID</td><td style="padding:8px">${issue_code}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Title</td><td style="padding:8px">${title}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Previous Status</td><td style="padding:8px">${oldStatus}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">New Status</td><td style="padding:8px"><span style="background:${statusColor};color:#fff;padding:2px 10px;border-radius:12px">${newStatus}</span></td></tr>
      </table>
    </div>
    <div style="background:#f0f4f8;padding:12px;text-align:center;font-size:12px;color:#888">
      Society Management System &bull; Do not reply to this email
    </div>
  </div>`;
}

function eventCreatedEmailHtml({ title, description, event_date, event_time, location }) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
    <div style="background:#1a3c5e;padding:20px;text-align:center">
      <h1 style="color:#fff;margin:0;font-size:22px">Society Management System</h1>
    </div>
    <div style="padding:24px">
      <h2 style="color:#1a3c5e">📅 New Event Announced</h2>
      <p>A new event has been scheduled in your society:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold;width:40%">Event</td><td style="padding:8px">${title}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Date</td><td style="padding:8px">${event_date}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Time</td><td style="padding:8px">${event_time || 'TBD'}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Location</td><td style="padding:8px">${location || 'TBD'}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Details</td><td style="padding:8px">${description || '-'}</td></tr>
      </table>
    </div>
    <div style="background:#f0f4f8;padding:12px;text-align:center;font-size:12px;color:#888">
      Society Management System &bull; Do not reply to this email
    </div>
  </div>`;
}

const saltRounds = 10;
const app = express();
const PORT = 5000;

/* ======== JWT Config ======== */
const JWT_SECRET = "My-jwt-key";
const JWT_EXPIRES_IN = "10h";

const generateToken = (user) => {
  let payload = {};

  switch (user.role.toLowerCase()) {
    case "admin":
      payload = { id: user.id, email: user.email, role: "admin", name: user.name };
      break;
    case "secretary":
      payload = { id: user.id, email: user.email, role: "secretary", name: user.name, building_name: user.building_name, wing: user.wing };
      break;
    case "user":
      payload = { id: user.id, email: user.email, role: "user", name: user.name, building_name: user.building_name, wing: user.wing, secretary_id: user.secretary_id };
      break;
    default:
      throw new Error("Unknown role");
  }

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer "))
    return res.status(401).json({ message: "Authorization header missing or malformed" });

  const token = authHeader.split(" ")[1];

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      console.error("JWT verification error:", err);
      return res.status(403).json({ message: "Invalid or expired token" });
    }

    console.log("Decoded JWT payload:", decoded);

    req.user = decoded;
    req.currentUser = decoded;
    next();
  });
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    if (!roles.includes(req.user.role))
      return res.status(403).json({ message: "Forbidden: Insufficient role" });
    next();
  };
}

async function generateExcel(issues) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Issues Report");

  worksheet.columns = [
    { header: "Issue ID", key: "issue_id", width: 10 },
    { header: "Title", key: "title", width: 25 },
    { header: "Description", key: "description", width: 40 },
    { header: "Status", key: "status", width: 15 },
    { header: "Building", key: "building_name", width: 20 },
    { header: "Created At", key: "created_at", width: 20 }
  ];

  issues.forEach((issue) => worksheet.addRow(issue));
  worksheet.getRow(1).font = { bold: true };

  return await workbook.xlsx.writeBuffer();
}

/* ========= Utility function for CSV ========= */
function generateCSV(issues) {
  const parser = new Parser({
    fields: [
      "issue_id",
      "title",
      "description",
      "status",
      "building_name",
      "created_at"
    ]
  });
  return parser.parse(issues);
}

/* ======== Common handler ======== */
async function exportIssues(res, issues, role) {
  const format = res.req.query.format || "excel";

  if (!issues.length && format !== "json") {
    return res.status(400).json({ message: "No issues found matching these filters" });
  }

  if (format === "csv") {
    const csv = generateCSV(issues);
    res.setHeader("Content-Disposition", `attachment; filename=${role}_issues_report.csv`);
    res.setHeader("Content-Type", "text/csv");
    res.send(csv);
  } else if (format === "json") {
    res.json(issues);
  } else {
    const buffer = await generateExcel(issues);
    res.setHeader("Content-Disposition", `attachment; filename=${role}_issues_report.xlsx`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  }
}

/* ======== Middleware ======== */
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* ======== DB Connection ======== */
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "issue_tracking",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection
db.getConnection((err, connection) => {
  if (err) {
    console.error("DB connection error:", err);
  } else {
    console.log("Connected to MySQL (Pool initialized)");
    connection.release();
  }
});

const dbp = db.promise();

/* ======== File Upload ======== */
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const resizeImage = async (filePath) => {
  const smallDir = path.join(__dirname, "uploads-small");
  if (!fs.existsSync(smallDir)) fs.mkdirSync(smallDir);

  const fileName = path.basename(filePath);
  const outputFile = path.join(smallDir, fileName);

  await sharp(filePath).resize(800, 600, { fit: "inside" }).toFile(outputFile);
  fs.unlinkSync(filePath);

  return `uploads-small/${fileName}`;
};

// ======== Notification Helpers ========

/**
 * Batch insert notifications into the database
 */
async function createNotificationsBatch(notifications) {
  if (!notifications.length) return;

  const placeholders = notifications.map(() => "(?, ?, ?, ?, ?, ?, NOW())").join(", ");
  const values = notifications.flatMap(n => [
    n.receiver_type,
    n.receiver_id,
    n.message,
    n.building_name || null,
    n.user_id || null,
    n.secretary_id || null
  ]);

  await dbp.query(
    `INSERT INTO notifications 
     (receiver_type, receiver_id, message, building_name, user_id, secretary_id, created_at)
     VALUES ${placeholders}`,
    values
  );
}

/**
 * Notify all admins about an event
 */
async function notifyAdmins({ issue, user_id = null, feedback_id = null, secretary_id = null, notification_type, building_name, customMessage }) {
  const [admins] = await dbp.query("SELECT admin_id FROM admin WHERE role='admin'");
  if (!admins.length) return;

  const notifications = admins.map(admin => ({
    receiver_type: "admin",
    receiver_id: admin.admin_id,
    user_id,
    secretary_id,
    issue_id: issue?.issue_id || null,
    feedback_id,
    message: customMessage,
    notification_type,
    building_name
  }));

  await createNotificationsBatch(notifications);
}

/**
 * Notify one or more secretaries of a building (creates only one notification per secretary)
 */
async function notifySecretaries({ building_name, issue = null, feedback_id = null, notification_type, customMessage }) {
  const [secretaries] = await dbp.query(
    "SELECT DISTINCT secretary_id FROM secretary WHERE role='secretary' AND building_name=?",
    [building_name]
  );

  if (!secretaries.length) return null;

  const notifications = secretaries.map(sec => ({
    receiver_type: "secretary",
    receiver_id: sec.secretary_id,
    user_id: null,
    secretary_id: sec.secretary_id,
    issue_id: issue?.issue_id || null,
    feedback_id,
    message: customMessage,
    notification_type,
    building_name
  }));

  await createNotificationsBatch(notifications);

  // Return the first secretary_id for linking with admin notifications
  return secretaries[0].secretary_id;
}

/**
 * Notify a specific user
 */
async function notifyUser({ user_id, secretary_id = null, issue = null, feedback_id = null, notification_type, building_name, customMessage }) {
  if (!user_id) return;

  await createNotificationsBatch([{
    receiver_type: "user",
    receiver_id: user_id,
    user_id,
    secretary_id,
    issue_id: issue?.issue_id || null,
    feedback_id,
    message: customMessage,
    notification_type,
    building_name
  }]);
}

/* ======== Login ======== */
app.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });

  db.query(
    "SELECT admin_id AS id, admin_email AS email, admin_password AS password FROM admin WHERE admin_email=? LIMIT 1",
    [email],
    async (err, adminRows) => {
      if (err) return res.status(500).json(err);
      if (adminRows.length && await bcrypt.compare(password, adminRows[0].password)) {
        const user = { id: adminRows[0].id, email: adminRows[0].email, role: "admin", name: adminRows[0].email.split("@")[0] };
        const token = generateToken(user);
        return res.json({ message: "Logged in as Admin", token, user });
      }

      db.query(
        "SELECT secretary_id AS id, semail AS email, spassword AS password, sname AS name, building_name FROM secretary WHERE semail=? LIMIT 1",
        [email],
        async (err, secRows) => {
          if (err) return res.status(500).json(err);
          if (secRows.length && await bcrypt.compare(password, secRows[0].password)) {
            const user = { id: secRows[0].id, email: secRows[0].email, role: "secretary", name: secRows[0].name, building_name: secRows[0].building_name };
            const token = generateToken(user);
            return res.json({ message: "Logged in as Secretary", token, user });
          }

          db.query(
            "SELECT user_id AS id, uemail AS email, upassword AS password, uname AS name, building_name, wing, house_no, secretary_id FROM users WHERE uemail=? LIMIT 1",
            [email],
            async (err, userRows) => {
              if (err) return res.status(500).json(err);
              if (userRows.length && await bcrypt.compare(password, userRows[0].password)) {
                const user = {
                  id: userRows[0].id,
                  email: userRows[0].email,
                  role: "user",
                  name: userRows[0].name,
                  building_name: userRows[0].building_name,

                  wing: userRows[0].wing,
                  secretary_id: userRows[0].secretary_id
                };
                const token = generateToken(user);
                return res.json({ message: "Logged in as User", token, user });
              }

              return res.status(401).json({ message: "Invalid email or password" });
            }
          );
        }
      );
    }
  );
});

/* ======== Role-Specific Login ======== */
app.post("/auth/admin/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });
  try {
    const [rows] = await dbp.query(
      "SELECT admin_id AS id, admin_email AS email, admin_password AS password FROM admin WHERE admin_email=? LIMIT 1",
      [email]
    );
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password))) {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }
    const user = { id: rows[0].id, email: rows[0].email, role: "admin", name: rows[0].email.split("@")[0] };
    const token = generateToken(user);
    return res.json({ message: "Logged in as Admin", token, user });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/auth/secretary/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });
  try {
    const [rows] = await dbp.query(
      "SELECT secretary_id AS id, semail AS email, spassword AS password, sname AS name, building_name, wing FROM secretary WHERE semail=? LIMIT 1",
      [email]
    );

    if (!rows.length) {
      console.warn(`[Login] Secretary not found: ${email}`);
      return res.status(401).json({ message: "Invalid secretary credentials" });
    }

    const isMatch = await bcrypt.compare(password, rows[0].password);
    if (!isMatch) {
      console.warn(`[Login] Password mismatch for secretary: ${email}`);
      return res.status(401).json({ message: "Invalid secretary credentials" });
    }

    const user = {
      id: rows[0].id,
      email: rows[0].email,
      role: "secretary",
      name: rows[0].name,
      building_name: rows[0].building_name,
      wing: rows[0].wing

    };
    const token = generateToken(user);
    return res.json({ message: "Logged in as Secretary", token, user });
  } catch (err) {
    console.error("[Login] Secretary Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/auth/user/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });
  try {
    const [rows] = await dbp.query(
      "SELECT user_id AS id, uemail AS email, upassword AS password, uname AS name, building_name, wing, house_no, secretary_id FROM users WHERE uemail=? LIMIT 1",
      [email]
    );
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password))) {
      return res.status(401).json({ message: "Invalid user credentials" });
    }
    const user = {
      id: rows[0].id,
      email: rows[0].email,
      role: "user",
      name: rows[0].name,
      building_name: rows[0].building_name,

      wing: rows[0].wing,
      secretary_id: rows[0].secretary_id
    };
    const token = generateToken(user);
    return res.json({ message: "Logged in as User", token, user });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* ======== Public OTP Generation ======== */
app.post("/public/send-otp", async (req, res) => {
  const { email, role, purpose = 'signup' } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });

  try {
    const table = role === 'secretary' ? 'secretary' : 'users';
    const emailField = role === 'secretary' ? 'semail' : 'uemail';

    // Check if email already registered
    const [existing] = await dbp.query(`SELECT * FROM ${table} WHERE ${emailField} = ?`, [email]);
    if (existing.length > 0) return res.status(400).json({ message: "Email already registered" });

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP
    await dbp.query(
      "INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)",
      [email, otp, purpose, expiresAt]
    );

    // Send Email
    await sendEmail({
      to: email,
      subject: "Your Registration OTP",
      html: `<h2>Registration Verification</h2><p>Your OTP is: <strong>${otp}</strong>. It will expire in 10 minutes.</p>`
    });

    res.json({ message: "OTP sent successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
/* ======== Protected OTP for Email Update ======== */
app.post("/auth/send-update-otp", authenticateJWT, async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });

  try {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await dbp.query(
      "INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, 'update', ?)",
      [email, otp, expiresAt]
    );

    await sendEmail({
      to: email,
      subject: "Email Update Verification - OTP",
      html: `<h2>Email Update Verification</h2><p>Your OTP is: <strong>${otp}</strong>. It will expire in 10 minutes.</p><p>If you did not request this, please ignore this email.</p>`
    });

    res.json({ message: "OTP sent to new email" });
  } catch (err) {
    console.error("send-update-otp error:", err);
    res.status(500).json({ message: "Failed to send OTP" });
  }
});



/* ======== Forgot Password – Send OTP ======== */
app.post("/auth/forgot-password/send-otp", async (req, res) => {
  const { email, role } = req.body;
  if (!email || !role) return res.status(400).json({ message: "Email and role are required" });

  try {
    // Check that the account exists
    let accountExists = false;
    if (role === "admin") {
      const [rows] = await dbp.query("SELECT admin_id FROM admin WHERE admin_email = ? LIMIT 1", [email]);
      accountExists = rows.length > 0;
    } else if (role === "secretary") {
      const [rows] = await dbp.query("SELECT secretary_id FROM secretary WHERE semail = ? LIMIT 1", [email]);
      accountExists = rows.length > 0;
    } else {
      const [rows] = await dbp.query("SELECT user_id FROM users WHERE uemail = ? LIMIT 1", [email]);
      accountExists = rows.length > 0;
    }

    if (!accountExists) {
      return res.status(404).json({ message: "No account found with this email address." });
    }

    // Generate & store OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await dbp.query(
      "INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, 'reset', ?)",
      [email, otp, expiresAt]
    );

    await sendEmail({
      to: email,
      subject: "Password Reset OTP – Society Management",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
          <div style="background:#1a3c5e;padding:20px;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:22px">Society Management System</h1>
          </div>
          <div style="padding:24px">
            <h2 style="color:#1a3c5e">🔑 Password Reset Request</h2>
            <p>We received a request to reset the password for your account (<strong>${email}</strong>).</p>
            <p style="font-size:28px;font-weight:bold;letter-spacing:6px;text-align:center;background:#f0f4f8;padding:16px;border-radius:8px">${otp}</p>
            <p>This OTP is valid for <strong>10 minutes</strong>. If you did not request this, please ignore this email.</p>
          </div>
          <div style="background:#f0f4f8;padding:12px;text-align:center;font-size:12px;color:#888">
            Society Management System &bull; Do not reply to this email
          </div>
        </div>`
    });

    res.json({ message: "OTP sent successfully" });
  } catch (err) {
    console.error("forgot-password/send-otp error:", err);
    res.status(500).json({ message: "Failed to send OTP" });
  }
});

/* ======== Forgot Password – Reset Password ======== */
app.post("/auth/forgot-password/reset", async (req, res) => {
  const { email, otp, newPassword, role } = req.body;
  if (!email || !otp || !newPassword || !role)
    return res.status(400).json({ message: "All fields are required" });

  try {
    // Validate OTP
    const [otpRows] = await dbp.query(
      "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'reset' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
      [email, otp]
    );

    if (!otpRows.length)
      return res.status(400).json({ message: "Invalid or expired OTP. Please request a new one." });

    // Mark OTP as used
    await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);

    // Hash new password
    const hashed = await bcrypt.hash(newPassword, saltRounds);

    // Update password in the correct table
    if (role === "admin") {
      await dbp.query("UPDATE admin SET admin_password = ? WHERE admin_email = ?", [hashed, email]);
    } else if (role === "secretary") {
      await dbp.query("UPDATE secretary SET spassword = ? WHERE semail = ?", [hashed, email]);
    } else {
      await dbp.query("UPDATE users SET upassword = ? WHERE uemail = ?", [hashed, email]);
    }

    // Send confirmation email
    await sendEmail({
      to: email,
      subject: "Password Reset Successful – Society Management",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">
          <div style="background:#1a3c5e;padding:20px;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:22px">Society Management System</h1>
          </div>
          <div style="padding:24px">
            <h2 style="color:#1a3c5e">✅ Password Reset Successful</h2>
            <p>Your password for <strong>${email}</strong> has been successfully reset.</p>
            <p>You can now log in using your new password. If you did not make this change, please contact the administrator immediately.</p>
          </div>
          <div style="background:#f0f4f8;padding:12px;text-align:center;font-size:12px;color:#888">
            Society Management System &bull; Do not reply to this email
          </div>
        </div>`
    }).catch(console.error);

    res.json({ message: "Password reset successfully" });
  } catch (err) {
    console.error("forgot-password/reset error:", err);
    res.status(500).json({ message: "Failed to reset password" });
  }
});

app.post("/public/users", async (req, res) => {
  const { uname, uemail, upassword, wing, house_no, contact_number, building_name, residency_type, otp } = req.body;
  if (!uname || !uemail || !upassword || !wing || !house_no || !contact_number || !building_name || !residency_type || !otp) {
    return res.status(400).json({ message: "All fields and OTP are required" });
  }
  try {
    const [existing] = await dbp.query("SELECT * FROM users WHERE uemail = ?", [uemail]);
    if (existing.length > 0) return res.status(400).json({ message: "Email already registered" });

    // Verify OTP
    const isBypass = process.env.OTP_BYPASS === "true" && otp === "123456";
    let otpRows = [];

    if (!isBypass) {
      [otpRows] = await dbp.query(
        "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'signup' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
        [uemail, otp]
      );
      if (!otpRows.length) {
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }
      // Mark OTP as used
      await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }

    const [secRows] = await dbp.query(
      "SELECT secretary_id FROM secretary WHERE building_name = ? LIMIT 1",
      [building_name]
    );
    const secretary_id = secRows.length ? secRows[0].secretary_id : null;
    const hashedPassword = await bcrypt.hash(upassword, saltRounds);

    const [result] = await dbp.query(
      "INSERT INTO users (uname, uemail, upassword, role, building_name, wing, house_no, contact_number, secretary_id, residency_type) VALUES (?, ?, ?, 'user', ?, ?, ?, ?, ?, ?)",
      [uname, uemail, hashedPassword, building_name, wing, house_no, contact_number, secretary_id, residency_type]
    );

    const token = jwt.sign(
      { id: result.insertId, email: uemail, role: "user", name: uname, building_name, wing, secretary_id },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    const user = { id: result.insertId, email: uemail, role: "user", name: uname, building_name, wing, secretary_id };
    res.json({ message: "User registered successfully", token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/auth/me", (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ message: "Invalid token" });
    res.json({ id: decoded.id, name: decoded.name, role: decoded.role });
  });
});

/* ======== Admin profile ======== */
app.get("/admin/profile", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  try {
    const [rows] = await dbp.query(
      "SELECT admin_id, admin_email,admin_password FROM admin WHERE admin_id = ?",
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: "Admin not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}
);

app.put("/admin/profile", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  try {
    const { aemail, apassword } = req.body;

    const [existingRows] = await dbp.query("SELECT admin_email FROM admin WHERE admin_id=?", [req.user.id]);
    const oldEmail = existingRows.length ? existingRows[0].admin_email : null;

    const params = [];
    let query = "UPDATE admin SET ";

    if (aemail) { query += "admin_email = ?, "; params.push(aemail); }
    if (apassword) {
      const hashed = await bcrypt.hash(apassword, saltRounds);
      query += "admin_password = ?, ";
      params.push(hashed);
    }

    query = query.slice(0, -2);
    query += " WHERE admin_id = ?";
    params.push(req.user.id);
    await dbp.query(query, params);

    if (aemail && aemail !== oldEmail) {
      await sendEmailChangeNotification(oldEmail, aemail).catch(console.error);
    }
    if (apassword && apassword.trim() !== "") {
      await sendPasswordChangeNotification(aemail || oldEmail).catch(console.error);
    }

    res.json({ message: "Admin profile updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}
);

/* ======== Secretary profile ======== */
app.get("/secretary/profile", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    const [rows] = await dbp.query(
      `SELECT secretary_id, sname, semail, building_name, wing, house_no, contact_number 
         FROM secretary WHERE secretary_id = ?`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: "Secretary not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}
);

app.put("/secretary/profile", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    const { sname, semail, spassword, building_name, wing, house_no, contact_number, otp } = req.body;

    const [existingRows] = await dbp.query("SELECT semail FROM secretary WHERE secretary_id=?", [req.user.id]);
    if (existingRows.length && semail && semail !== existingRows[0].semail) {
      if (!otp) return res.status(400).json({ message: "OTP is required to update email" });
      const [otpRows] = await dbp.query("SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'update' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1", [semail, otp]);
      if (!otpRows.length && !(process.env.OTP_BYPASS === 'true' && otp === '123456')) return res.status(400).json({ message: "Invalid or expired OTP" });
      if (otpRows.length) await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }

    const params = [];
    let query = "UPDATE secretary SET ";

    if (sname) { query += "sname = ?, "; params.push(sname); }
    if (semail) { query += "semail = ?, "; params.push(semail); }
    if (spassword) {
      const hashed = await bcrypt.hash(spassword, saltRounds);
      query += "spassword = ?, ";
      params.push(hashed);
    }
    if (building_name) { query += "building_name = ?, "; params.push(building_name); }
    if (wing) { query += "wing = ?, "; params.push(wing); }
    if (house_no) { query += "house_no = ?, "; params.push(house_no); }
    if (contact_number) { query += "contact_number = ?, "; params.push(contact_number); }

    query = query.slice(0, -2);
    query += " WHERE secretary_id = ?";
    params.push(req.user.id);

    await dbp.query(query, params);

    const oldEmail = existingRows.length ? existingRows[0].semail : null;
    if (semail && semail !== oldEmail) {
      await sendEmailChangeNotification(oldEmail, semail).catch(console.error);
    }
    if (spassword && spassword.trim() !== "") {
      await sendPasswordChangeNotification(semail || oldEmail).catch(console.error);
    }

    res.json({ message: "Secretary profile updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}
);

/* ======== User profile ======== */
app.get("/user/profile/:userId", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { role, id } = req.currentUser;
    const userId = req.params.userId;
    if (role === "secretary") {
      const [uRows] = await dbp.query("SELECT secretary_id FROM users WHERE user_id = ?", [userId]);
      if (!uRows.length || uRows[0].secretary_id !== id) {
        return res.status(403).json({ message: "Forbidden" });
      }
    }
    const [rows] = await dbp.query(
      `SELECT u.user_id, u.uname, u.uemail, u.building_name, u.wing, u.house_no, u.contact_number, u.secretary_id, u.residency_type, u.advance_months, u.flat_type, s.sname AS secretary_name
       FROM users u LEFT JOIN secretary s ON u.secretary_id = s.secretary_id
       WHERE u.user_id = ?`,
      [userId]
    );
    if (!rows.length) return res.status(404).json({ message: "User not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/user/profile", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const [rows] = await dbp.query(
      `SELECT 
    u.user_id, 
    u.uname, 
    u.uemail, 
    u.building_name, 
    u.wing, 
    u.house_no,
    u.contact_number,
    u.secretary_id, 
    u.residency_type,
    u.flat_type,
    u.advance_months,
    s.sname AS secretary_name
FROM users u
LEFT JOIN secretary s
    ON u.secretary_id = s.secretary_id
WHERE u.user_id = ?;
`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: "User not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}
);

app.put("/user/profile", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const {
      uname, uemail, upassword, name, email, password, building_name, building, wing, house_no, houseNo, contact_number, contactNumber, otp
    } = req.body;

    const newEmail = uemail || email;
    const newContact = contact_number || contactNumber;

    const [existingRows] = await dbp.query("SELECT uemail FROM users WHERE user_id=?", [req.user.id]);
    if (existingRows.length && newEmail && newEmail !== existingRows[0].uemail) {
      if (!otp) return res.status(400).json({ message: "OTP is required to update email" });
      const [otpRows] = await dbp.query("SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'update' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1", [newEmail, otp]);
      if (!otpRows.length && !(process.env.OTP_BYPASS === 'true' && otp === '123456')) return res.status(400).json({ message: "Invalid or expired OTP" });
      if (otpRows.length) await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }

    let query = "UPDATE users SET ";
    const params = [];

    // Update username
    if (uname || name) {
      query += "uname = ?, ";
      params.push(uname || name);
    }

    // Update email
    if (uemail || email) {
      query += "uemail = ?, ";
      params.push(uemail || email);
    }

    // Update password (hash it)
    if (upassword || password) {
      const hashed = await bcrypt.hash(upassword || password, saltRounds);
      query += "upassword = ?, ";
      params.push(hashed);
    }

    // Update wing
    if (wing) {
      query += "wing = ?, ";
      params.push(wing);
    }

    // Update house number
    if (house_no || houseNo) {
      query += "house_no = ?, ";
      params.push(house_no || houseNo);
    }


    // Update Contact Number
    if (newContact) {
      query += "contact_number = ?, ";
      params.push(newContact);
    }

    // Update building_name and auto-link secretary
    if (building_name || building) {
      const buildingValue = building_name || building;

      const [secRows] = await dbp.query(
        "SELECT secretary_id FROM secretary WHERE building_name = ? LIMIT 1",
        [buildingValue]
      );

      const secretary_id = secRows.length ? secRows[0].secretary_id : null;

      query += "building_name = ?, secretary_id = ?, ";
      params.push(buildingValue, secretary_id);
    }

    // Remove trailing comma and space
    query = query.replace(/, $/, "");

    // Add WHERE clause
    query += " WHERE user_id = ?";
    params.push(req.currentUser.id);

    // Execute update
    await dbp.query(query, params);

    const oldEmail = existingRows.length ? existingRows[0].uemail : null;
    if (newEmail && newEmail !== oldEmail) {
      await sendEmailChangeNotification(oldEmail, newEmail).catch(console.error);
    }
    const pwd = upassword || password;
    if (pwd && pwd.trim() !== "") {
      await sendPasswordChangeNotification(newEmail || oldEmail).catch(console.error);
    }

    // Fetch updated user info
    const [updatedRows] = await dbp.query(
      "SELECT user_id, uname, uemail, building_name, wing, house_no, secretary_id FROM users WHERE user_id = ?",
      [req.currentUser.id]
    );

    res.json({
      message: "User profile updated successfully",
      user: updatedRows[0] || null
    });
  } catch (err) {
    console.error("Error updating user profile:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ======== Register for Secretary ======== */

app.post("/public/secretaries", async (req, res) => {
  const { sname, semail, spassword, wing, house_no, contact_number, building_name, residency_type, otp } = req.body;

  if (!sname || !semail || !spassword || !wing || !house_no || !contact_number || !building_name || !residency_type || !otp) {
    return res.status(400).json({ message: "All fields and OTP are required" });
  }

  try {
    const [results] = await dbp.query("SELECT * FROM secretary WHERE semail = ?", [semail]);
    if (results.length > 0) return res.status(400).json({ message: "Email already registered" });

    // Verify OTP
    const isBypass = process.env.OTP_BYPASS === "true" && otp === "123456";
    let otpRows = [];

    if (!isBypass) {
      [otpRows] = await dbp.query(
        "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'signup' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
        [semail, otp]
      );
      if (!otpRows.length) {
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }
      // Mark OTP as used
      await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }

    const hashedPassword = await bcrypt.hash(spassword, saltRounds);

    const [result] = await dbp.query(
      "INSERT INTO secretary (sname, semail, spassword, wing, house_no, contact_number, building_name, role, residency_type) VALUES (?, ?, ?, ?, ?, ?, ?, 'secretary', ?)",
      [sname, semail, hashedPassword, wing, house_no, contact_number, building_name, residency_type]
    );

    const token = jwt.sign(
      { id: result.insertId, email: semail, role: "secretary", name: sname },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      message: "Secretary registered successfully",
      token,
      redirectTo: "/secretary/dashboard"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error" });
  }
});

/* ======== Secretary CRUD ======== */

app.post("/secretaries", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  const { sname, semail, spassword, wing, house_no, contact_number, building_name } = req.body;

  const hashedPassword = await bcrypt.hash(spassword, saltRounds);

  db.query(
    "INSERT INTO secretary (sname, semail, spassword, role, wing, house_no, contact_number, building_name) VALUES (?, ?, ?, 'secretary', ?, ?, ?, ?)",
    [sname, semail, hashedPassword, wing, house_no, contact_number, building_name],
    (err, result) =>
      err ? res.status(500).json(err) : res.json({ message: "Secretary created", secretary_id: result.insertId })
  );
});

app.get("/secretaries", authenticateJWT, requireRole(["admin", "secretary"]), (req, res) => {
  db.query("SELECT * FROM secretary", (err, rows) => (err ? res.status(500).json(err) : res.json(rows)));
});

app.get("/secretaries/:id", authenticateJWT, requireRole(["admin", "secretary", "user"]), (req, res) => {
  const secretaryId = req.params.id;
  const query = "SELECT secretary_id, sname, semail, wing, house_no, building_name FROM secretary WHERE secretary_id = ?";
  db.query(query, [secretaryId], (err, result) => {
    if (err) return res.status(500).json({ error: "Internal server error" });
    if (result.length === 0) return res.status(404).json({ error: "Secretary not found" });
    res.json(result[0]);
  });
});

app.get("/buildings", async (req, res) => {
  try {
    const [rows] = await dbp.query("SELECT DISTINCT building_name FROM secretary WHERE building_name IS NOT NULL AND building_name != ''");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Error fetching buildings", error: err });
  }
});

// GET /public/secretaries/building?name=...
app.get("/public/secretaries/building", async (req, res) => {
  const { name } = req.query;
  if (!name) return res.status(400).json({ message: "Building name required" });
  try {
    const [rows] = await dbp.query("SELECT secretary_id, sname FROM secretary WHERE building_name = ?", [name]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Database error" });
  }
});

app.put("/secretaries/:id", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  const { role, id: currentId } = req.currentUser;
  const { sname, semail, spassword, wing, house_no, contact_number, building_name, otp } = req.body;
  const secId = req.params.id;

  if (role !== "admin" && currentId != secId) {
    return res.status(403).json({ message: "Forbidden" });
  }

  try {
    // OTP check if email is being changed
    const [existingRows] = await dbp.query("SELECT semail FROM secretary WHERE secretary_id = ?", [secId]);
    if (existingRows.length && semail && semail !== existingRows[0].semail) {
      if (!otp) return res.status(400).json({ message: "OTP is required to update email" });
      const [otpRows] = await dbp.query(
        "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'update' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
        [semail, otp]
      );
      if (!otpRows.length && !(process.env.OTP_BYPASS === 'true' && otp === '123456')) {
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }
      if (otpRows.length) await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }

    const hashedPassword = spassword ? await bcrypt.hash(spassword, saltRounds) : null;

    const fields = ["sname=?", "semail=?"];
    const params = [sname, semail];
    if (hashedPassword) { fields.push("spassword=?"); params.push(hashedPassword); }
    fields.push("wing=?", "house_no=?", "contact_number=?", "building_name=?");
    params.push(wing, house_no, contact_number, building_name, secId);

    await dbp.query(`UPDATE secretary SET ${fields.join(", ")} WHERE secretary_id=?`, params);

    const oldEmail = existingRows.length ? existingRows[0].semail : null;
    if (semail && semail !== oldEmail) {
      await sendEmailChangeNotification(oldEmail, semail).catch(console.error);
    }
    if (spassword && spassword.trim() !== "") {
      await sendPasswordChangeNotification(semail || oldEmail).catch(console.error);
    }

    res.json({ message: "Secretary updated" });
  } catch (err) {
    console.error("PUT /secretaries/:id error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.delete("/secretaries/:id", authenticateJWT, requireRole(["admin"]), (req, res) => {
  db.query("DELETE FROM secretary WHERE secretary_id=?", [req.params.id], (err) =>
    err ? res.status(500).json(err) : res.json({ message: "Secretary deleted" })
  );
});

app.get("/secretary/dashboard-data", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    // SECURE: secretary_id comes exclusively from verified JWT — never from frontend
    const { id: secretaryId, building_name: buildingName } = req.currentUser;

    const [statsRows, issuesRows] = await Promise.all([
      dbp.query(
        `SELECT 
             COUNT(*) AS total,
             COUNT(CASE WHEN status='Pending' THEN 1 END) AS pending,
             COUNT(CASE WHEN status='In Progress' THEN 1 END) AS inProgress,
             COUNT(CASE WHEN status='Resolved' THEN 1 END) AS resolved
           FROM issues 
           WHERE secretary_id = ?`,
        [secretaryId]
      ),
      dbp.query(
        `SELECT i.*, u.uname AS reporter_name
           FROM issues i
           JOIN users u ON i.reporter_id = u.user_id
           WHERE i.secretary_id = ?
           ORDER BY i.issue_id DESC`,
        [secretaryId]
      )
    ]);

    const stats = statsRows[0][0] || { total: 0, pending: 0, inProgress: 0, resolved: 0 };
    const issues = issuesRows[0] || [];

    res.json({ buildingName, stats, issues });
  } catch (err) {
    console.error("Secretary dashboard error:", err);
    res.status(500).json({ message: "Server error", error: err });
  }
}
);

/* ======= duplicate /secretaries/:id removed — first definition at line 899 is used ======= */


/* ======== User CRUD ======== */
app.post("/users/add", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  const { uname, uemail, upassword, wing, house_no, building_name, residency_type, contact_number, otp } = req.body;

  try {
    if (!upassword || !upassword.trim()) {
      return res.status(400).json({ error: "Password is required" });
    }

    const hashedPassword = await bcrypt.hash(upassword, saltRounds);

    if (req.currentUser.role === "secretary") {
      const secretaryId = req.currentUser.id;

      db.query(
        "SELECT building_name FROM secretary WHERE secretary_id = ?",
        [secretaryId],
        (err, rows) => {
          if (err) return res.status(500).json({ error: "Database error" });
          if (!rows.length) return res.status(404).json({ error: "Secretary not found" });

          const secBuilding = rows[0].building_name;

          db.query(
            "INSERT INTO users (uname, uemail, upassword, role, wing, house_no, building_name, secretary_id, residency_type) VALUES (?,?,?, 'user', ?,?,?,?,?)",
            [uname, uemail, hashedPassword, wing, house_no, secBuilding, secretaryId, residency_type || 'Owned'],
            (iErr, result) =>
              iErr
                ? res.status(500).json(iErr)
                : res.json({ message: "User created", user_id: result.insertId, secretary_id: secretaryId })
          );
        }
      );
    }

    if (req.currentUser.role === "admin") {
      if (!building_name) {
        return res.status(400).json({ error: "Building name is required for admin" });
      }
      db.query(
        "SELECT secretary_id FROM secretary WHERE building_name=? LIMIT 1",
        [building_name],
        (err, rows) => {
          if (err) return res.status(500).json(err);
          const secretary_id = rows.length ? rows[0].secretary_id : null;
          db.query(
            "INSERT INTO users (uname, uemail, upassword, role, wing, house_no, building_name, secretary_id, residency_type) VALUES (?,?,?, 'user', ?,?,?,?,?)",
            [uname, uemail, hashedPassword, wing, house_no, building_name, secretary_id, residency_type || 'Owned'],
            (iErr, result) =>
              iErr
                ? res.status(500).json(iErr)
                : res.json({ message: "User created", user_id: result.insertId, secretary_id })
          );
        }
      );
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

/* OLD /secretary/users handler removed — it was shadowing the correct secretary_id-filtered
   version below. Express uses the FIRST matching route, so the old building_name filter
   (which returned ALL users in the building) was being served instead. */


app.get("/users/:id", authenticateJWT, requireRole(["admin", "secretary", "user"]), (req, res) => {
  const { id } = req.params;
  db.query("SELECT * FROM users WHERE user_id = ?", [id], (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });
    if (!results.length) return res.status(404).json({ error: "User not found" });
    res.json(results[0]);
  });
});

app.get("/users", authenticateJWT, requireRole(["admin", "secretary", "user"]), async (req, res) => {
  const { role, id } = req.currentUser;

  try {
    if (role === "admin") {
      // Admin: full access to all users
      const [rows] = await dbp.query("SELECT * FROM users ORDER BY user_id DESC");
      return res.json(rows);
    }

    if (role === "secretary") {
      // SECURE: ONLY return users assigned to this secretary via secretary_id from JWT
      // Never trust building/wing/tower from JWT — those are NOT reliable for isolation
      const [userRows] = await dbp.query(
        "SELECT * FROM users WHERE secretary_id = ? ORDER BY user_id DESC",
        [id]
      );
      return res.json(userRows);
    }

    if (role === "user") {
      // User: can only see their own record
      const [userRows] = await dbp.query(
        "SELECT user_id, uname, uemail, building_name, wing, house_no, residency_type, secretary_id FROM users WHERE user_id = ?",
        [id]
      );
      if (!userRows.length) return res.status(404).json({ message: "User not found" });
      return res.json(userRows[0]);
    }

    // Safety net: role missing or unrecognized — never return data
    return res.status(401).json({ message: "Unauthorized: role unrecognized" });
  } catch (err) {
    console.error("GET /users error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.get("/secretary/users", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    // SECURE: filter users by their assigned secretary_id from JWT only
    const { id: secretaryId } = req.currentUser;
    const [userRows] = await dbp.query(
      "SELECT * FROM users WHERE secretary_id = ?",
      [secretaryId]
    );
    res.json({ users: userRows });
  } catch (err) {
    console.error("GET /secretary/users error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.put("/users/:id", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  const { uname, uemail, upassword, wing, house_no, building_name, residency_type, contact_number, otp } = req.body;
  const userId = req.params.id;

  try {
    // OTP check if email is being changed
    const [existingRows] = await dbp.query("SELECT uemail FROM users WHERE user_id = ?", [userId]);
    if (existingRows.length && uemail && uemail !== existingRows[0].uemail) {
      if (!otp) return res.status(400).json({ message: "OTP is required to update email" });
      const [otpRows] = await dbp.query(
        "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'update' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
        [uemail, otp]
      );
      if (!otpRows.length && !(process.env.OTP_BYPASS === 'true' && otp === '123456')) {
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }
      if (otpRows.length) await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }

    let hashedPassword = null;
    if (upassword && upassword.trim() !== "") {
      hashedPassword = await bcrypt.hash(upassword, saltRounds);
    }

    if (req.currentUser.role === "admin") {
      const updateQuery = `
        UPDATE users 
        SET uname=?, uemail=?, ${hashedPassword ? "upassword=?," : ""} wing=?, house_no=?, building_name=?, residency_type=?, contact_number=? 
        WHERE user_id=?`;

      const params = hashedPassword
        ? [uname, uemail, hashedPassword, wing, house_no, building_name, residency_type, contact_number, userId]
        : [uname, uemail, wing, house_no, building_name, residency_type, contact_number, userId];

      await dbp.query(updateQuery, params);

    } else if (req.currentUser.role === "secretary") {
      const secBuilding = req.currentUser.building_name;

      const updateQuery = `
        UPDATE users 
        SET uname=?, uemail=?, ${hashedPassword ? "upassword=?," : ""} wing=?, house_no=?, residency_type=?, contact_number=? 
        WHERE user_id=? AND building_name=?`;

      const params = hashedPassword
        ? [uname, uemail, hashedPassword, wing, house_no, residency_type, contact_number, userId, secBuilding]
        : [uname, uemail, wing, house_no, residency_type, contact_number, userId, secBuilding];

      const [result] = await dbp.query(updateQuery, params);
      if (result.affectedRows === 0) {
        return res.status(403).json({ message: "Not allowed to update this user" });
      }
    }

    const oldEmail = existingRows.length ? existingRows[0].uemail : null;
    if (uemail && uemail !== oldEmail) {
      await sendEmailChangeNotification(oldEmail, uemail).catch(console.error);
    }
    if (upassword && upassword.trim() !== "") {
      await sendPasswordChangeNotification(uemail || oldEmail).catch(console.error);
    }

    res.json({ message: "User updated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error updating user", error: err });
  }
});

app.delete("/users/:id", authenticateJWT, requireRole(["admin", "secretary", "user"]), (req, res) => {
  const { role, id: currentId } = req.currentUser;
  if (role === "user" && currentId != req.params.id) return res.status(403).json({ message: "Forbidden" });
  db.query("DELETE FROM users WHERE user_id=?", [req.params.id], (err) =>
    err ? res.status(500).json(err) : res.json({ message: "User deleted" })
  );
});

/* ======================== Issues CRUD ======================== */
const insertIssueLog = (issue_id, updated_by_type, updated_by_id, action, old_value, new_value, cb = () => { }) => {
  db.query(
    "INSERT INTO issue_logs (issue_id, updated_by_type, updated_by_id, action, old_value, new_value) VALUES (?,?,?,?,?,?)",
    [issue_id, updated_by_type, updated_by_id, action, old_value, new_value],
    cb
  );
};

/* ========= Issues API ========= */
const uploadMultiple = upload.array("images", 5);

app.post("/issues", authenticateJWT, uploadMultiple, async (req, res) => {
  try {
    const { title, description, category, priority } = req.body;
    const { id: reporter_id, role, building_name, wing, email: userEmail, name: userName } = req.currentUser;
    const issuePriority = priority || "Medium";

    if (role !== "user") return res.status(403).json({ message: "Only users can report issues" });
    if (!title || !description || !category)
      return res.status(400).json({ message: "Title, description, and category are required" });

    let imagePaths = [];
    if (req.files?.length) {
      for (const file of req.files) imagePaths.push(await resizeImage(file.path));
    }
    const imageValue = imagePaths.length > 0 ? imagePaths[0] : null;

    // Look up the user's assigned secretary_id from DB (not trusted from JWT)
    const [userSecRows] = await dbp.query("SELECT secretary_id FROM users WHERE user_id = ?", [reporter_id]);
    const issueSecretaryId = userSecRows.length ? userSecRows[0].secretary_id : null;

    const [result] = await dbp.query(
      `INSERT INTO issues 
       (reporter_type, reporter_id, secretary_id, category, title, description, building_name, wing, image, status, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ["User", reporter_id, issueSecretaryId, category, title, description, building_name, wing, imageValue, "Pending", issuePriority]
    );

    const issueId = result.insertId;
    const issueCode = `ISSUE-${String(issueId).padStart(3, "0")}`;
    await dbp.query("UPDATE issues SET issue_code=? WHERE issue_id=?", [issueCode, issueId]);

    const issue = { issue_id: issueId, issue_code: issueCode, title, building_name };

    // Notify secretary
    const secretary_id = await notifySecretaries({
      building_name,
      issue,
      notification_type: "new_issue_reported",
      customMessage: `New issue reported: "${title}" in building ${building_name}.`
    });

    // Notify admins
    await notifyAdmins({
      issue,
      secretary_id,
      notification_type: "new_issue_reported",
      building_name,
      customMessage: `New issue reported: "${title}" in building ${building_name}.`
    });

    // Send confirmation email to user
    if (userEmail) {
      await sendEmail({
        to: userEmail,
        subject: `Issue Registered: ${issueCode}`,
        html: issueCreatedEmailHtml({ name: userName || userEmail, issue_code: issueCode, title, category, priority: issuePriority, building_name })
      });
    }

    res.status(201).json({ message: "Issue created and notifications sent", issue_id: issueId, issue_code: issueCode, images: imagePaths });
  } catch (err) {
    console.error("POST /issues error:", err);
    res.status(500).json({ message: "Internal server error", error: err.message });
  }
});


app.delete("/issues/:id", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  try {
    const [rows] = await dbp.query("SELECT i.*, u.house_no FROM issues i LEFT JOIN users u ON i.reporter_id = u.user_id AND i.reporter_type = 'user' WHERE i.issue_id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Issue not found" });

    const issue = rows[0];
    await dbp.query("DELETE FROM issues WHERE issue_id=?", [req.params.id]);

    // Send notifications using correct helper functions
    const secretary_id = await notifySecretaries({
      building_name: issue.building_name,
      issue,
      notification_type: "issue_deleted",
      customMessage: `Issue "${issue.title}" in your building (${issue.building_name}) was deleted by admin.`
    });

    await notifyUser({
      user_id: issue.reporter_id,
      secretary_id,
      issue,
      notification_type: "issue_deleted",
      building_name: issue.building_name,
      customMessage: `Your reported issue "${issue.title}" has been deleted by admin.`
    });

    await notifyAdmins({
      issue,
      secretary_id,
      notification_type: "issue_deleted",
      building_name: issue.building_name,
      customMessage: `Issue "${issue.title}" in building ${issue.building_name} was deleted by an admin.`
    });

    res.json({ message: "Issue deleted successfully and notifications sent" });

  } catch (e) {
    console.error("DELETE /issues/:id error:", e);
    res.status(500).json({ message: "Server error", error: e.message });
  }
});

app.get("/issues", authenticateJWT, requireRole(["admin", "secretary", "user"]), async (req, res) => {
  const { role, id } = req.currentUser;
  const { status: filterStatus, priority: filterPriority, category: filterCategory, from_date, to_date } = req.query;

  try {
    let baseWhere = "";
    let filterParams = [];

    if (filterStatus) { baseWhere += " AND i.status = ?"; filterParams.push(filterStatus); }
    if (filterPriority) { baseWhere += " AND i.priority = ?"; filterParams.push(filterPriority); }
    if (filterCategory) { baseWhere += " AND i.category = ?"; filterParams.push(filterCategory); }
    if (from_date) { baseWhere += " AND DATE(i.created_at) >= ?"; filterParams.push(from_date); }
    if (to_date) { baseWhere += " AND DATE(i.created_at) <= ?"; filterParams.push(to_date); }

    let issuesSql = "", statsSql = "", params = [];

    if (role === "admin") {
      issuesSql = `SELECT i.*, 
                    CASE WHEN i.reporter_type = 'Admin' THEN 'Administrator' ELSE COALESCE(u.uname, 'Unknown') END AS reporter_name 
                    FROM issues i 
                    LEFT JOIN users u ON i.reporter_id = u.user_id AND i.reporter_type = 'User'
                    WHERE 1=1${baseWhere} 
                    ORDER BY i.issue_id DESC`;
      statsSql = `SELECT COUNT(*) AS total, 
                          COUNT(CASE WHEN i.status='Pending' THEN 1 END) AS pending, 
                          COUNT(CASE WHEN i.status='In Progress' THEN 1 END) AS inProgress, 
                          COUNT(CASE WHEN i.status='Resolved' THEN 1 END) AS resolved 
                    FROM issues i WHERE 1=1${baseWhere}`;
      params = [...filterParams];
    } else if (role === "secretary") {
      const secretaryId = id;
      issuesSql = `SELECT i.*, 
                    CASE WHEN i.reporter_type = 'Admin' THEN 'Administrator' ELSE COALESCE(u.uname, 'Unknown') END AS reporter_name 
                    FROM issues i 
                    LEFT JOIN users u ON i.reporter_id = u.user_id AND i.reporter_type = 'User'
                    WHERE i.secretary_id = ?${baseWhere} 
                    ORDER BY i.issue_id DESC`;
      statsSql = `SELECT COUNT(*) AS total, 
                          COUNT(CASE WHEN i.status='Pending' THEN 1 END) AS pending, 
                          COUNT(CASE WHEN i.status='In Progress' THEN 1 END) AS inProgress, 
                          COUNT(CASE WHEN i.status='Resolved' THEN 1 END) AS resolved 
                    FROM issues i 
                    WHERE i.secretary_id = ?${baseWhere}`;
      params = [secretaryId, ...filterParams];
    } else if (role === "user") {
      issuesSql = `SELECT i.*, u.uname AS reporter_name FROM issues i 
                   JOIN users u ON i.reporter_id = u.user_id 
                   WHERE i.reporter_id = ? AND i.reporter_type = 'User'${baseWhere} 
                   ORDER BY i.issue_id DESC`;
      statsSql = `SELECT COUNT(*) AS total, 
                          COUNT(CASE WHEN status='Pending' THEN 1 END) AS pending, 
                          COUNT(CASE WHEN status='In Progress' THEN 1 END) AS inProgress, 
                          COUNT(CASE WHEN status='Resolved' THEN 1 END) AS resolved 
                    FROM issues i 
                    WHERE i.reporter_id = ? AND i.reporter_type = 'User'${baseWhere}`;
      params = [id, ...filterParams];
    }

    const [issues] = await dbp.query(issuesSql, params);
    const [statsRows] = await dbp.query(statsSql, params);

    // Category counts (all expanded categories)
    const categoryStats = { personal: 0, general: 0, electrical: 0, plumbing: 0, security: 0, cleaning: 0 };
    // Priority counts
    const priorityStats = { high: 0, medium: 0, low: 0 };
    issues.forEach((i) => {
      const cat = i.category?.toLowerCase();
      if (cat && categoryStats.hasOwnProperty(cat)) categoryStats[cat]++;
      const pri = i.priority?.toLowerCase();
      if (pri && priorityStats.hasOwnProperty(pri)) priorityStats[pri]++;
    });

    const data = statsRows[0] || {};
    const statusStats = {
      total: Number(data.total) || 0,
      pending: Number(data.pending) || 0,
      inProgress: Number(data.inProgress) || 0,
      resolved: Number(data.resolved) || 0
    };

    res.json({ issues, categoryStats, statusStats, priorityStats });
  } catch (err) {
    console.error("GET /issues error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.get("/issues/:id", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    const { id: secretaryId } = req.currentUser;

    const [rows] = await dbp.query("SELECT * FROM issues WHERE issue_id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Issue not found" });

    const issue = rows[0];

    // SECURE: verify ownership via secretary_id from JWT only
    if (issue.secretary_id !== secretaryId) {
      return res.status(403).json({ message: "Forbidden: Issue not assigned to you" });
    }

    res.json(issue);
  } catch (e) {
    console.error("Error fetching issue:", e);
    res.status(500).json({ message: "Server error", error: e.message });
  }
});

app.put("/issues/:id/status", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    const { id: secretaryId, building_name: secBuilding } = req.currentUser;
    const { status } = req.body;
    const ALLOWED_STATUSES = ["Pending", "In Progress", "Resolved"];

    if (!status || !ALLOWED_STATUSES.includes(status))
      return res.status(400).json({ message: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(", ")}` });

    const [issueRows] = await dbp.query("SELECT * FROM issues WHERE issue_id=?", [req.params.id]);
    if (!issueRows.length) return res.status(404).json({ message: "Issue not found" });

    const issue = issueRows[0];

    // SECURE: ownership check via secretary_id from JWT — never from request body
    if (issue.secretary_id !== secretaryId) {
      return res.status(403).json({ message: "Forbidden: Issue not assigned to you" });
    }

    const oldStatus = issue.status;
    await dbp.query("UPDATE issues SET status=?, updated_at=NOW() WHERE issue_id=?", [status, req.params.id]);
    insertIssueLog(req.params.id, "secretary", secretaryId, "UPDATE:status", oldStatus, status);

    // Notify reporter (user)
    await notifyUser({
      user_id: issue.reporter_id,
      secretary_id: secretaryId,
      issue,
      notification_type: "issue_status_updated",
      building_name: issue.building_name,
      customMessage: `Your reported issue "${issue.title}" status updated to "${status}" by secretary.`
    });

    // Notify admins
    await notifyAdmins({
      issue,
      user_id: issue.reporter_id,
      secretary_id: secretaryId,
      notification_type: "issue_status_updated",
      building_name: issue.building_name,
      customMessage: `Issue "${issue.title}" in building ${issue.building_name} status updated to "${status}" by secretary.`
    });

    // Send email to reporter
    const [userRows] = await dbp.query("SELECT uemail, uname FROM users WHERE user_id=?", [issue.reporter_id]);
    if (userRows.length && userRows[0].uemail) {
      await sendEmail({
        to: userRows[0].uemail,
        subject: `Issue Status Updated: ${issue.issue_code || `ISSUE-${String(issue.issue_id).padStart(3, '0')}`}`,
        html: issueStatusEmailHtml({
          name: userRows[0].uname,
          issue_code: issue.issue_code || `ISSUE-${String(issue.issue_id).padStart(3, '0')}`,
          title: issue.title,
          oldStatus,
          newStatus: status
        })
      });
    }

    res.json({ message: `Issue status updated to "${status}" and notifications sent successfully` });
  } catch (err) {
    console.error("PUT /issues/:id/status error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ========= Feedback ========= */
app.post("/feedback", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const { issue_id, feedback_text } = req.body;
    const { id: user_id, building_name } = req.currentUser;

    if (!issue_id || !feedback_text?.trim())
      return res.status(400).json({ message: "Issue and feedback text are required" });

    const [issueRows] = await dbp.query(
      "SELECT issue_id, reporter_id, secretary_id, title, building_name FROM issues WHERE issue_id=?",
      [issue_id]
    );

    if (!issueRows.length) return res.status(404).json({ message: "Issue not found" });

    const issue = issueRows[0];
    if (issue.reporter_id !== user_id)
      return res.status(403).json({ message: "You can only give feedback on your own issues" });

    // Stamp secretary_id on feedback from the issue's assigned secretary (not frontend input)
    const [result] = await dbp.query(
      "INSERT INTO feedback (issue_id, giver_role, giver_id, secretary_id, feedback_text, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
      [issue_id, "user", user_id, issue.secretary_id || null, feedback_text]
    );

    const feedback_id = result.insertId;

    // Notify secretary
    const secretary_id = await notifySecretaries({
      building_name: issue.building_name,
      issue,
      feedback_id,
      notification_type: "feedback_submitted",
      customMessage: `New feedback submitted on issue "${issue.title}" by user.`
    });

    // Notify admins
    await notifyAdmins({
      issue,
      user_id,
      feedback_id,
      secretary_id,
      notification_type: "feedback_submitted",
      building_name: issue.building_name,
      customMessage: `New feedback submitted on issue "${issue.title}" in building ${issue.building_name}.`
    });

    // Notify user themselves
    await notifyUser({
      user_id,
      secretary_id,
      issue,
      feedback_id,
      notification_type: "feedback_submitted",
      building_name: issue.building_name,
      customMessage: `Your feedback on issue "${issue.title}" has been recorded.`
    });

    res.json({ message: "Feedback added successfully and notifications sent", feedback_id });
  } catch (err) {
    console.error("POST /feedback error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ========= ADMIN FEEDBACK ========= */
app.get("/admin/feedback", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  try {
    const [rows] = await dbp.query(
      `SELECT 
    f.feedback_id,
    f.feedback_text,
    f.created_at,
    u.uname AS giver_name,
    u.uemail AS giver_email,
    i.title AS issue_title,
    i.building_name
FROM feedback f
LEFT JOIN users u ON f.giver_id = u.user_id
LEFT JOIN issues i ON f.issue_id = i.issue_id
ORDER BY f.created_at DESC;`
    );
    res.json(rows);
  } catch (err) {
    console.error("Admin feedback fetch error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ========= SECRETARY FEEDBACK ========= */
app.get("/secretary/feedback", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    // SECURE: filter feedback by secretary_id from JWT only
    const { id: secretaryId } = req.currentUser;

    const [rows] = await dbp.query(
      `SELECT f.feedback_id, f.feedback_text, f.created_at,
              u.uname AS giver_name, u.uemail AS giver_email,
              i.title AS issue_title, i.building_name, i.wing
       FROM feedback f
       JOIN users u ON f.giver_id = u.user_id
       JOIN issues i ON f.issue_id = i.issue_id
       WHERE f.secretary_id = ?
       ORDER BY f.created_at DESC`,
      [secretaryId]
    );

    res.json(rows);
  } catch (e) {
    console.error("Secretary feedback error:", e);
    res.status(500).json({ message: "Server error", error: e.message });
  }
});


/* ========= User Feedback ========= */
app.get("/user/feedback", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const { id } = req.currentUser;

    const [rows] = await dbp.query(
      `SELECT f.feedback_id, f.feedback_text, f.created_at,
              i.title AS issue_title, i.building_name
       FROM feedback f
       LEFT JOIN issues i ON f.issue_id = i.issue_id
       WHERE f.giver_role='User' AND f.giver_id=?
       ORDER BY f.created_at DESC`,
      [id]
    );

    res.json(rows);
  } catch (e) {
    console.error("User feedback error:", e);
    res.status(500).json({ message: "Server error", error: e.message });
  }
});

app.get("/issue-logs", authenticateJWT, requireRole(["admin"]), (req, res) => {
  db.query(`SELECT l.*, i.title as issue_name FROM issue_logs l LEFT JOIN issues i ON l.issue_id = i.issue_id ORDER BY l.created_at DESC`, (err, rows) =>
    err ? res.status(500).json(err) : res.json(rows)
  );
});

/* ========= Get Notifications (Role-based) ========= */
app.get("/notifications", authenticateJWT, async (req, res) => {
  try {
    const { role, id } = req.currentUser; // role = admin/user/secretary

    let query = "";
    let params = [];

    if (role === "admin") {
      // Admin sees only notifications targeted to them
      query = `
        SELECT *
        FROM notifications
        WHERE receiver_type='admin' AND receiver_id=?
        ORDER BY created_at DESC
      `;
      params = [id];
    }
    else if (role === "secretary") {
      // Secretary sees only notifications targeted to them
      query = `
        SELECT *
        FROM notifications
        WHERE receiver_type='secretary' AND receiver_id=?
        ORDER BY created_at DESC
      `;
      params = [id];
    }
    else if (role === "user") {
      // User notifications
      query = `
        SELECT *
        FROM notifications
        WHERE receiver_type='user' AND receiver_id=?
        ORDER BY created_at DESC
      `;
      params = [id];
    }
    else {
      return res.status(403).json({ message: "Unauthorized role" });
    }

    const [rows] = await dbp.query(query, params);
    res.json(rows);

  } catch (err) {
    console.error("Error fetching notifications:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Unread Notifications Count
app.get("/notifications/unread/count", authenticateJWT, async (req, res) => {
  try {
    const { role, id } = req.currentUser;
    console.log("Fetching unread count for:", role, id);

    let query = "";
    let params = [];

    if (role === "admin") {
      query = "SELECT COUNT(*) AS unreadCount FROM notifications WHERE receiver_type='admin' AND is_read=0";
    }
    else if (role === "secretary") {
      const [secRows] = await dbp.query("SELECT building_name FROM secretary WHERE secretary_id=?", [id]);
      if (!secRows.length) return res.status(404).json({ message: "Secretary not found" });
      const building = secRows[0].building_name;

      query = `
        SELECT COUNT(*) AS unreadCount
        FROM notifications 
        WHERE receiver_type='secretary' AND receiver_id=?
          AND is_read=0
      `;
      params = [id];
    }
    else if (role === "user") {
      query = "SELECT COUNT(*) AS unreadCount FROM notifications WHERE receiver_type='user' AND receiver_id=? AND is_read=0";
      params = [id];
    }
    else {
      return res.status(403).json({ message: "Unauthorized role" });
    }

    const [rows] = await dbp.query(query, params);
    console.log("Unread notifications:", rows);
    res.json({ unreadCount: rows[0].unreadCount });

  } catch (err) {
    console.error("Error fetching unread count:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ==========================
// Mark Notification as Read
// ==========================
app.patch("/notifications/:id/read", authenticateJWT, async (req, res) => {
  try {
    const { role, id } = req.currentUser; // role: admin/secretary/user
    const notifId = req.params.id;

    let query = "";
    let params = [];

    // Mark notification as read
    if (role === "admin") {
      // Only notifications meant for this admin
      query = "UPDATE notifications SET is_read=1 WHERE id=? AND receiver_id=?";
      params = [notifId, id];
    }
    else if (role === "secretary") {
      query = "UPDATE notifications SET is_read=1 WHERE id=? AND receiver_type='secretary' AND receiver_id=?";
      params = [notifId, id];
    }
    else if (role === "user") {
      query = "UPDATE notifications SET is_read=1 WHERE id=? AND receiver_type='user' AND receiver_id=?";
      params = [notifId, id];
    }
    else {
      return res.status(403).json({ message: "Unauthorized role" });
    }

    await dbp.query(query, params);

    // Return updated unread count
    let countQuery = "";
    let countParams = [];

    if (role === "admin") {
      countQuery = "SELECT COUNT(*) AS unreadCount FROM notifications WHERE receiver_type='admin' AND receiver_id=? AND is_read=0";
      countParams = [id];
    }
    else if (role === "secretary") {
      countQuery = "SELECT COUNT(*) AS unreadCount FROM notifications WHERE receiver_type='secretary' AND receiver_id=? AND is_read=0";
      countParams = [id];
    }
    else {
      countQuery = "SELECT COUNT(*) AS unreadCount FROM notifications WHERE receiver_type='user' AND receiver_id=? AND is_read=0";
      countParams = [id];
    }

    const [countRows] = await dbp.query(countQuery, countParams);

    res.json({ message: "Marked as read", unreadCount: countRows[0].unreadCount });

  } catch (err) {
    console.error("Error marking notification read:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ========= Admin export api ========= */
app.get("/admin/export-issues", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  try {
    const { building_name, status, from, to } = req.query;

    let query =
      "SELECT issue_id, title, description, status, building_name, created_at FROM issues WHERE 1=1";
    const params = [];

    if (building_name) {
      query += " AND building_name = ?";
      params.push(building_name);
    }
    if (status) {
      query += " AND status = ?";
      params.push(status);
    }
    if (from) {
      query += " AND created_at >= ?";
      params.push(from + " 00:00:00");
    }
    if (to) {
      query += " AND created_at <= ?";
      params.push(to + " 23:59:59");
    }

    const [issues] = await dbp.query(query, params);
    await exportIssues(res, issues, "admin");
  } catch (err) {
    console.error("Admin export error:", err);
    res.status(500).json({ message: "Failed to export issues" });
  }
}
);

/* ========= Secretary export api ========= */
app.get("/secretary/export-issues", authenticateJWT, requireRole(["secretary"]), async (req, res) => {
  try {
    const { status, from, to } = req.query;
    // SECURE: export only this secretary's issues using JWT id
    const secretaryId = req.currentUser.id;

    let query = `
        SELECT issue_id, title, description, status, building_name, created_at
        FROM issues
        WHERE secretary_id = ?
      `;
    const params = [secretaryId];

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }
    if (from) {
      query += " AND created_at >= ?";
      params.push(from + " 00:00:00");
    }
    if (to) {
      query += " AND created_at <= ?";
      params.push(to + " 23:59:59");
    }

    const [issues] = await dbp.query(query, params);
    await exportIssues(res, issues, "secretary");
  } catch (err) {
    console.error("Secretary export error:", err);
    res.status(500).json({ message: "Failed to export issues" });
  }
}
);

/* ========= User export api ========= */
app.get("/user/export-issues", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const { status, from, to } = req.query;
    const userId = req.currentUser.id;

    let query = `
      SELECT issue_id, title, description, status, building_name, created_at
      FROM issues
      WHERE reporter_id = ?
    `;
    const params = [userId];

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }
    if (from) {
      query += " AND created_at >= ?";
      params.push(from + " 00:00:00");
    }
    if (to) {
      query += " AND created_at <= ?";
      params.push(to + " 23:59:59");
    }

    const [issues] = await dbp.query(query, params);

    await exportIssues(res, issues, "user");
  } catch (err) {
    console.error("User export error:", err);
    res.status(500).json({ message: "Failed to export issues" });
  }
});

/* ======== Events Module ======== */
app.get("/events", authenticateJWT, async (req, res) => {
  try {
    const { role, building_name, wing } = req.currentUser;
    let query = "SELECT * FROM events";
    let params = [];

    if (role === "secretary") {
      // Secretary sees society-wide + their building events
      query += " WHERE (building_name IS NULL OR LOWER(building_name)=LOWER(?))";
      params = [building_name];
    } else if (role === "user") {
      // Users see:
      //  - society-wide events (event_type = 'society' or NULL) for their building
      //  - wing-only events only if they match the user's wing
      query += " WHERE (building_name IS NULL OR LOWER(building_name)=LOWER(?))";
      query += " AND (COALESCE(event_type,'society')='society' OR (event_type='wing' AND LOWER(wing)=LOWER(?)))";
      params = [building_name, wing || ''];
    }

    query += " ORDER BY event_date ASC, event_time ASC";
    const [rows] = await dbp.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.post("/events", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { title, description, event_date, event_time, location, event_type } = req.body;
    const { id, role } = req.currentUser;
    if (!title || !event_date) return res.status(400).json({ message: "Title and date are required" });

    let eventWing = null;
    let eventBuilding = null;
    const resolvedType = event_type || "society";

    if (role === "secretary") {
      const { building_name: building, wing } = req.currentUser;
      eventBuilding = building;
      // For wing-type events, stamp the secretary's wing
      eventWing = (resolvedType === "wing") ? (wing || null) : null;
    }

    const [result] = await dbp.query(
      "INSERT INTO events (title, description, event_date, event_time, location, created_by, created_by_role, building_name, wing, event_type) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [title, description, event_date, event_time || null, location, id, role, eventBuilding, eventWing, resolvedType]
    );

    // Notify users by email (best effort)
    try {
      let userQuery = "SELECT uemail FROM users WHERE 1=1";
      let uParams = [];
      if (eventBuilding) {
        userQuery += " AND building_name=?";
        uParams.push(eventBuilding);
      }
      if (resolvedType === "wing" && eventWing) {
        userQuery += " AND wing=?";
        uParams.push(eventWing);
      }
      const [users] = await dbp.query(userQuery, uParams);
      const html = eventCreatedEmailHtml({ title, description, event_date, event_time, location });

      // Fire and forget email sending to avoid blocking the response
      const processEmails = async () => {
        for (const u of users) {
          if (u.uemail) {
            try {
              await sendEmail({ to: u.uemail, subject: `New Event: ${title}`, html });
            } catch (err) {
              console.error("Failed to send email to", u.uemail);
            }
          }
        }
      };
      processEmails(); // Do not await

    } catch (emailErr) { console.error("Event email error:", emailErr.message); }

    res.status(201).json({ message: "Event created", event_id: result.insertId });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.put("/events/:id", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { title, description, event_date, event_time, location, event_type } = req.body;
    const { role, id, wing } = req.currentUser;
    const [rows] = await dbp.query("SELECT * FROM events WHERE event_id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Event not found" });
    if (role === "secretary" && rows[0].created_by !== id)
      return res.status(403).json({ message: "You can only edit your own events" });

    const resolvedType = event_type || rows[0].event_type || "society";
    // Recalculate wing value based on event_type
    let eventWing = rows[0].wing;
    if (role === "secretary") {
      eventWing = (resolvedType === "wing") ? (wing || null) : null;
    }

    await dbp.query(
      "UPDATE events SET title=?, description=?, event_date=?, event_time=?, location=?, event_type=?, wing=?, updated_at=NOW() WHERE event_id=?",
      [title, description, event_date, event_time || null, location, resolvedType, eventWing, req.params.id]
    );
    res.json({ message: "Event updated" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.delete("/events/:id", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { role, id } = req.currentUser;
    const [rows] = await dbp.query("SELECT * FROM events WHERE event_id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Event not found" });
    if (role === "secretary" && rows[0].created_by !== id)
      return res.status(403).json({ message: "You can only delete your own events" });
    await dbp.query("DELETE FROM events WHERE event_id=?", [req.params.id]);
    res.json({ message: "Event deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ======== Event Attendance Module ======== */

// 1. Get user's own response for an event
app.get("/events/:id/attendance", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const userId = req.currentUser.id;
    const [rows] = await dbp.query(
      "SELECT * FROM event_attendance WHERE event_id = ? AND user_id = ?",
      [req.params.id, userId]
    );
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// 2. Register/Update response
app.post("/events/:id/attend", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const { guestType, attendees, contactNumber, foodPreference } = req.body;
    const userId = req.currentUser.id;
    const eventId = parseInt(req.params.id);

    // Check 24-hour restriction
    const [eventRows] = await dbp.query("SELECT event_date, event_time FROM events WHERE event_id = ?", [eventId]);
    if (!eventRows.length) return res.status(404).json({ message: "Event not found" });

    const eventData = eventRows[0];
    let eventDate = eventData.event_date;
    if (eventDate instanceof Date) {
      eventDate = eventDate.toISOString().split('T')[0];
    } else if (typeof eventDate === 'string' && eventDate.includes('T')) {
      eventDate = eventDate.split('T')[0];
    }

    const eventTime = eventData.event_time || '00:00:00';
    const eventDateTime = new Date(`${eventDate} ${eventTime}`);
    const now = new Date();
    const diffInHours = (eventDateTime - now) / (1000 * 60 * 60);

    console.log(`[RSVP] Event ${eventId}, User ${userId}, Diff ${diffInHours.toFixed(2)}h`);

    if (diffInHours <= 24) {
      return res.status(403).json({
        message: "You can no longer update your response. Changes are allowed only up to 24 hours before the event."
      });
    }

    // Upsert response
    await dbp.query(`
      INSERT INTO event_attendance (event_id, user_id, guest_type, attendees, contact_number, food_preference)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE 
        guest_type = VALUES(guest_type),
        attendees = VALUES(attendees),
        contact_number = VALUES(contact_number),
        food_preference = VALUES(food_preference)
    `, [eventId, userId, guestType, attendees, contactNumber, foodPreference]);

    res.json({ message: "Attendance updated successfully" });
  } catch (err) {
    console.error("Attendance submit error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// 3. Admin: Get participation list
app.get("/admin/events/:id/participants", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const eventId = req.params.id;
    const [eventExists] = await dbp.query("SELECT title FROM events WHERE event_id = ?", [eventId]);
    if (!eventExists.length) return res.status(404).json({ message: "Event not found" });

    const query = `
      SELECT 
        ea.*, 
        u.uname AS owner_name, 
        u.house_no, 
        u.residency_type AS flat_type,
        u.uemail AS owner_email,
        u.wing
      FROM event_attendance ea
      JOIN users u ON ea.user_id = u.user_id
      WHERE ea.event_id = ?
      ORDER BY ea.updated_at DESC
    `;
    const [rows] = await dbp.query(query, [eventId]);

    // Calculate Summary based on new schema
    const summary = {
      totalParticipants: rows.length,
      totalAttendees: rows.reduce((acc, row) => acc + (row.attendees || 0), 0),
      jainCount: rows.filter(r => r.food_preference === 'Jain').length,
      regularCount: rows.filter(r => r.food_preference === 'Regular').length
    };

    res.json({ eventName: eventExists[0].title, participants: rows, summary });
  } catch (err) {
    console.error("Get participants error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET /attendance/:event_id — fetch all attendance for an event (admin/secretary only)
app.get("/attendance/:event_id", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { role, wing: secWing } = req.currentUser;
    const { event_id } = req.params;

    let query = `
      SELECT ea.id, ea.user_id, ea.status, ea.members, ea.wing, ea.house_no, ea.created_at,
             u.uname, u.uemail
      FROM event_attendance ea
      JOIN users u ON ea.user_id = u.user_id
      WHERE ea.event_id = ?
    `;
    const params = [event_id];

    // Secretary only sees their wing's attendance
    if (role === "secretary" && secWing) {
      query += " AND ea.wing = ?";
      params.push(secWing);
    }

    query += " ORDER BY ea.status ASC, ea.house_no ASC";

    const [rows] = await dbp.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error("GET /attendance/:event_id error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ======== Maintenance Module ======== */
app.get("/maintenance/user/:userId", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { role, id } = req.currentUser;
    const userId = req.params.userId;
    if (role === "secretary") {
      const [uRows] = await dbp.query("SELECT secretary_id FROM users WHERE user_id = ?", [userId]);
      if (!uRows.length || uRows[0].secretary_id !== id) {
        return res.status(403).json({ message: "Forbidden: Not your user" });
      }
    }
    const query = `SELECT m.*, u.uname, u.building_name 
                   FROM maintenance m JOIN users u ON m.user_id=u.user_id 
                   WHERE m.user_id=? ORDER BY m.created_at DESC`;
    const [rows] = await dbp.query(query, [userId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.get("/maintenance", authenticateJWT, async (req, res) => {
  try {
    const { role, id, building_name } = req.currentUser;
    let query, params;

    const useAdvanceLogic = async (userId) => {
      const [userRows] = await dbp.query("SELECT advance_months, flat_type FROM users WHERE user_id=?", [userId]);
      if (userRows.length === 0) return;
      let { advance_months, flat_type } = userRows[0];
      if (advance_months <= 0) return;

      const amount = flat_type === "rented" ? 2500 : 2000;
      const allMonthsArr = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();

      for (let y = 2026; y <= currentYear; y++) {
        const mEnd = (y === currentYear) ? currentMonth : 11;
        for (let m = 0; m <= mEnd; m++) {
          if (advance_months <= 0) break;
          const monthStr = `${allMonthsArr[m]} ${y}`;
          const [exists] = await dbp.query("SELECT maintenance_id FROM maintenance WHERE user_id=? AND month=?", [userId, monthStr]);
          if (exists.length === 0) {
            await dbp.query("INSERT INTO maintenance (user_id, month, amount, status) VALUES (?,?,?,?)", [userId, monthStr, amount, "Paid"]);
            advance_months--;
          } else {
            // If exists but pending, we can optionally consume advance here too
            const [pending] = await dbp.query("SELECT maintenance_id FROM maintenance WHERE user_id=? AND month=? AND status='Pending'", [userId, monthStr]);
            if (pending.length > 0) {
              await dbp.query("UPDATE maintenance SET status='Paid', amount=?, updated_at=NOW() WHERE maintenance_id=?", [amount, pending[0].maintenance_id]);
              advance_months--;
            }
          }
        }
      }
      await dbp.query("UPDATE users SET advance_months=? WHERE user_id=?", [advance_months, userId]);
    };

    if (role === "admin") {
      query = `SELECT m.*, u.uname, u.uemail, u.building_name, u.wing, u.house_no, u.residency_type, u.advance_months, u.flat_type 
               FROM maintenance m JOIN users u ON m.user_id=u.user_id 
               ORDER BY m.created_at DESC`;
      params = [];
    } else if (role === "secretary") {
      query = `SELECT m.*, u.uname, u.uemail, u.building_name, u.wing, u.house_no, u.residency_type, u.advance_months, u.flat_type 
               FROM maintenance m JOIN users u ON m.user_id=u.user_id 
               WHERE u.secretary_id = ?
               ORDER BY m.created_at DESC`;
      params = [id];
    } else if (role === "user") {
      await useAdvanceLogic(id);

      const [totalRes] = await dbp.query("SELECT SUM(amount) as totalPaid FROM payments WHERE user_id = ?", [id]);
      const totalPaid = totalRes[0].totalPaid || 0;

      query = "SELECT * FROM maintenance WHERE user_id = ? ORDER BY maintenance_id DESC";
      params = [id];
      const [rows] = await dbp.query(query, params);
      return res.json({ records: rows, totalPaid });
    } else {
      return res.status(403).json({ message: "Forbidden" });
    }
    const [rows] = await dbp.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.post("/maintenance", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  const { user_id, month, status } = req.body;
  let { amount } = req.body;

  try {
    // If amount is not provided, fetch residency_type to determine pricing
    if (!amount) {
      const [userRows] = await dbp.query("SELECT residency_type FROM users WHERE user_id = ?", [user_id]);
      if (userRows.length > 0) {
        amount = userRows[0].residency_type === "Rented" ? 2500 : 2000;
      } else {
        amount = 2000; // Default fallback
      }
    }

    const [result] = await dbp.query(
      "INSERT INTO maintenance (user_id, month, amount, status) VALUES (?,?,?,?)",
      [user_id, month, amount, status || "Pending"]
    );
    res.json({ message: "Maintenance record added", id: result.insertId });
  } catch (err) {
    res.status(500).json({ message: "Error adding record", error: err });
  }
});

// New Endpoint: Send Reminders for Overdue Maintenance
app.post("/maintenance/send-reminders", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const now = new Date();
    // Get last month's name and year. E.g. "February 2026"
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const targetMonth = `${monthNames[lastMonthDate.getMonth()]} ${lastMonthDate.getFullYear()}`;

    const [overdueRows] = await dbp.query(`
      SELECT m.*, u.uname, u.uemail, u.residency_type
      FROM maintenance m
      JOIN users u ON m.user_id = u.user_id
      WHERE m.month = ? AND m.status = 'Pending'
    `, [targetMonth]);

    if (overdueRows.length === 0) {
      return res.json({ message: `No pending maintenance found for ${targetMonth}.` });
    }

    let sentCount = 0;
    for (const row of overdueRows) {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: row.uemail,
        subject: `⚠️ Maintenance Due Alert - ${row.month}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
            <h2 style="color: #d9534f;">Maintenance Due Notice</h2>
            <p>Dear <strong>${row.uname}</strong>,</p>
            <p>This is a reminder that your maintenance payment for <strong>${row.month}</strong> is still pending.</p>
            <p><strong>Amount Due:</strong> ₹${row.amount}</p>
            <p>Please pay at the earliest to avoid any inconvenience or penalties.</p>
            <hr/>
            <footer style="font-size: 0.8em; color: #777;">
              Society Management System | This is an automated reminder.
            </footer>
          </div>
        `
      };

      try {
        await mailTransporter.sendMail(mailOptions);
        sentCount++;
      } catch (mailErr) {
        console.error(`Failed to send email to ${row.uemail}:`, mailErr);
      }
    }

    res.json({ message: `Sent ${sentCount} reminders for ${targetMonth}.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error sending reminders", error: err });
  }
});

// Per-user reminder: POST /maintenance/send-reminder/:userId
app.post("/maintenance/send-reminder/:userId", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { userId } = req.params;
    const { role, id: callerId } = req.currentUser;

    // Secretary can only remind their own users
    if (role === "secretary") {
      const [uRows] = await dbp.query("SELECT secretary_id FROM users WHERE user_id = ?", [userId]);
      if (!uRows.length || uRows[0].secretary_id !== callerId) {
        return res.status(403).json({ message: "Forbidden: Not your user" });
      }
    }

    // Fetch user info
    const [userRows] = await dbp.query(
      "SELECT uname, uemail, residency_type, building_name, wing, house_no FROM users WHERE user_id = ?",
      [userId]
    );
    if (!userRows.length) return res.status(404).json({ message: "User not found" });
    const user = userRows[0];

    if (!user.uemail) return res.status(400).json({ message: "User has no registered email" });

    // Fetch all pending maintenance records for this user
    const allMonthsArr = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const [pendingRows] = await dbp.query(
      "SELECT month, amount FROM maintenance WHERE user_id = ? AND status = 'Pending' ORDER BY maintenance_id ASC",
      [userId]
    );

    // Also add virtual pending months (past months not in DB yet)
    const startYear = 2026;
    const dbMonths = pendingRows.map(r => r.month);
    const rate = user.residency_type === "Rented" ? 2500 : 2000;

    const virtualPending = [];
    for (let y = startYear; y <= currentYear; y++) {
      const mEnd = (y === currentYear) ? currentMonth - 1 : 11; // past months only
      for (let m = 0; m <= mEnd; m++) {
        const monthStr = `${allMonthsArr[m]} ${y}`;
        if (!dbMonths.includes(monthStr)) {
          virtualPending.push({ month: monthStr, amount: rate });
        }
      }
    }

    const allPending = [...pendingRows, ...virtualPending];

    if (allPending.length === 0) {
      return res.json({ message: `${user.uname} has no pending maintenance payments. No email sent.` });
    }

    // Build a nice HTML table of pending months
    const monthRows = allPending
      .map(r => `<tr>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;">${r.month}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;">₹${Number(r.amount).toLocaleString()}</td>
      </tr>`)
      .join("");

    const totalDue = allPending.reduce((sum, r) => sum + Number(r.amount), 0);

    const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;">
      <div style="background:#1a3c5e;padding:20px;text-align:center;">
        <h1 style="color:#fff;margin:0;font-size:22px;">Society Management System</h1>
        <p style="color:#cce0f0;margin:6px 0 0;font-size:13px;">Jolly Residency – Maintenance Reminder</p>
      </div>
      <div style="padding:28px;">
        <h2 style="color:#d9534f;margin-top:0;">⚠️ Maintenance Payment Reminder</h2>
        <p>Dear <strong>${user.uname}</strong>,</p>
        <p>This is a friendly reminder from the Society Management that you have <strong>${allPending.length} pending maintenance month(s)</strong> that require your attention.</p>
        <p><strong>Flat:</strong> ${user.building_name || ""} | Wing ${user.wing || ""} | House ${user.house_no || ""}</p>

        <table style="width:100%;border-collapse:collapse;margin:18px 0;background:#fafafa;border-radius:6px;overflow:hidden;">
          <thead>
            <tr style="background:#1a3c5e;color:#fff;">
              <th style="padding:10px 12px;text-align:left;">Month</th>
              <th style="padding:10px 12px;text-align:right;">Amount Due</th>
            </tr>
          </thead>
          <tbody>${monthRows}</tbody>
          <tfoot>
            <tr style="background:#fff3cd;">
              <td style="padding:10px 12px;font-weight:bold;">Total Due</td>
              <td style="padding:10px 12px;font-weight:bold;text-align:right;color:#d9534f;">₹${totalDue.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>

        <p style="margin-bottom:6px;">Please log into the Society portal and complete your payment at the earliest to avoid any late fees or inconvenience.</p>
        <p style="color:#999;font-size:12px;margin-top:20px;">If you have already made the payment, please ignore this email or contact the society secretary.</p>
      </div>
      <div style="background:#f0f4f8;padding:12px;text-align:center;font-size:12px;color:#888;">
        Society Management System &bull; This is an automated reminder &bull; Do not reply to this email
      </div>
    </div>`;

    await sendEmail({
      to: user.uemail,
      subject: `⚠️ Maintenance Payment Reminder – ${allPending.length} Month(s) Pending`,
      html
    });

    res.json({
      message: `Reminder sent to ${user.uname} (${user.uemail}) for ${allPending.length} pending month(s).`,
      pendingCount: allPending.length,
      totalDue
    });
  } catch (err) {
    console.error("send-reminder/:userId error:", err);
    res.status(500).json({ message: "Failed to send reminder", error: err.message });
  }
});

app.put("/maintenance/:id", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    const { month, amount, status } = req.body;
    await dbp.query(
      "UPDATE maintenance SET month=?, amount=?, status=?, updated_at=NOW() WHERE maintenance_id=?",
      [month, amount, status, req.params.id]
    );
    res.json({ message: "Maintenance record updated" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.delete("/maintenance/:id", authenticateJWT, requireRole(["admin", "secretary"]), async (req, res) => {
  try {
    await dbp.query("DELETE FROM maintenance WHERE maintenance_id=?", [req.params.id]);
    res.json({ message: "Maintenance record deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/* ======== Payment (Razorpay) Endpoints ======== */

// 1. Create Razorpay Order
app.post("/maintenance/create-order", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const { amount, month } = req.body; // amount in INR
    console.log(`[Razorpay] Creating order for User: ${req.user.id}, Month: ${month}, Amount: ${amount}`);

    if (!amount || !month) {
      console.warn("[Razorpay] Missing amount or month in request body.");
      return res.status(400).json({ message: "Amount and month are required" });
    }

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_SECRET_KEY) {
      console.error("[Razorpay] Keys are missing in .env file.");
      return res.status(500).json({ message: "Payment gateway configuration missing." });
    }

    const options = {
      amount: Math.round(Number(amount) * 100), // convert to paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`
    };

    console.log("[Razorpay] Order Options:", options);
    const order = await razorpay.orders.create(options);
    console.log("[Razorpay] Order Created Successfully:", order.id);

    res.json({
      order_id: order.id,
      currency: order.currency,
      amount: order.amount
    });
  } catch (err) {
    console.error("Razorpay Order Error Details:", err);
    res.status(500).json({ message: "Failed to create payment order", error: err.message });
  }
});

// 2. Verify Payment Signature and Update Maintenance
app.post("/maintenance/verify-payment", authenticateJWT, requireRole(["user"]), async (req, res) => {
  const connection = await db.promise().getConnection();
  try {
    await connection.beginTransaction();

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      selectedMonths,
      amount
    } = req.body;

    const user_id = req.currentUser.id;

    // 1. Verify Signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", rzpKeySecret || "E0D9Y3tWqZt6tH6vE9D9Y3tW")
      .update(body.toString())
      .digest("hex");

    if (razorpay_signature !== expectedSignature) {
      await connection.rollback();
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    const monthsPaidCount = selectedMonths ? selectedMonths.length : 0;

    // 2. Record the payment with selected months JSON
    const [payResult] = await connection.query(
      "INSERT INTO payments (user_id, months_paid, amount, payment_id, order_id, month, status, payment_months) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        user_id,
        monthsPaidCount,
        amount,
        razorpay_payment_id,
        razorpay_order_id,
        selectedMonths ? selectedMonths.join(", ") : `${monthsPaidCount} Months`,
        "Paid",
        JSON.stringify(selectedMonths || [])
      ]
    );
    const paymentRecordId = payResult.insertId;

    // 3. Update specific maintenance records
    if (selectedMonths && selectedMonths.length > 0) {
      const perMonthAmount = amount / monthsPaidCount;
      for (const m of selectedMonths) {
        const [record] = await connection.query("SELECT maintenance_id FROM maintenance WHERE user_id=? AND month=?", [user_id, m]);
        if (record.length > 0) {
          await connection.query(
            "UPDATE maintenance SET status='Paid', amount=?, updated_at=NOW(), payment_record_id=? WHERE maintenance_id=?",
            [perMonthAmount, paymentRecordId, record[0].maintenance_id]
          );
        } else {
          await connection.query(
            "INSERT INTO maintenance (user_id, month, amount, status, payment_record_id) VALUES (?,?,?,?,?)",
            [user_id, m, perMonthAmount, "Paid", paymentRecordId]
          );
        }
      }
    }

    await connection.commit();
    res.json({
      message: "Payment verified. Selected months marked as paid.",
      payment_id: razorpay_payment_id,
      payment_record_id: paymentRecordId
    });

  } catch (err) {
    if (connection) await connection.rollback();
    console.error("Payment Verification Error:", err);
    res.status(500).json({ message: "Internal server error during verification", error: err.message });
  } finally {
    if (connection) connection.release();
  }
});

// 3. Fetch Payment History
app.get("/maintenance/payment-history", authenticateJWT, async (req, res) => {
  try {
    const { id, role } = req.currentUser;
    const targetUserId = (role === "admin" || role === "secretary") ? req.query.userId || id : id;

    // 1. Calculate Total Paid
    const [totalRes] = await dbp.query("SELECT SUM(amount) as totalPaid FROM payments WHERE user_id = ?", [targetUserId]);
    const totalPaid = totalRes[0].totalPaid || 0;

    // 2. Fetch Payments
    let query = `
      SELECT 
        id as payment_record_id,
        months_paid,
        amount,
        status,
        payment_id as razorpay_payment_id,
        created_at as payment_date
      FROM payments
      WHERE user_id = ?
      ORDER BY created_at DESC
    `;
    const [payments] = await dbp.query(query, [targetUserId]);

    // 3. For each payment, fetch the months it cleared
    const historyWithMonths = await Promise.all(payments.map(async (p) => {
      const [mRows] = await dbp.query(
        "SELECT month FROM maintenance WHERE payment_record_id = ? ORDER BY maintenance_id ASC",
        [p.payment_record_id]
      );
      return {
        ...p,
        months_list: mRows.map(m => m.month)
      };
    }));

    res.json({
      totalPaid,
      history: historyWithMonths
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch history" });
  }
});

/* ======== Rules (Admin Only for Write, Everyone for Read) ======== */

app.get("/rules", authenticateJWT, async (req, res) => {
  try {
    const [rows] = await dbp.query("SELECT * FROM rules ORDER BY created_at ASC");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error fetching rules" });
  }
});

app.post("/rules", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  const { title, content, category } = req.body;
  if (!title || !content) return res.status(400).json({ message: "Title and content required" });
  try {
    await dbp.query("INSERT INTO rules (title, content, category) VALUES (?, ?, ?)", [title, content, category || 'General']);
    res.json({ message: "Rule added successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to add rule" });
  }
});

app.put("/rules/:id", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  const { title, content, category } = req.body;
  const ruleId = req.params.id;
  try {
    await dbp.query("UPDATE rules SET title=?, content=?, category=? WHERE rule_id=?", [title, content, category || 'General', ruleId]);
    res.json({ message: "Rule updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update rule" });
  }
});

app.delete("/rules/:id", authenticateJWT, requireRole(["admin"]), async (req, res) => {
  try {
    await dbp.query("DELETE FROM rules WHERE rule_id=?", [req.params.id]);
    res.json({ message: "Rule deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete rule" });
  }
});

/* ========= Sever Start ========= */
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));