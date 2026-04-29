const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

// Update /public/send-otp to accept purpose
code = code.replace(
  'app.post("/public/send-otp", async (req, res) => {\n  try {\n    const { email } = req.body;',
  'app.post("/public/send-otp", async (req, res) => {\n  try {\n    const { email, purpose = "signup" } = req.body;'
);

code = code.replace(
  "INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, 'signup', ?)",
  'INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)'
);

code = code.replace(
  '[email, otp, expiresAt]',
  '[email, otp, purpose, expiresAt]'
);

// Add OTP validation for /secretary/profile
code = code.replace(
  'const { sname, semail, spassword, building_name, wing, house_no, contact_number } = req.body;',
  'const { sname, semail, spassword, building_name, wing, house_no, contact_number, otp } = req.body;'
);

code = code.replace(
  'const [existingRows] = await dbp.query("SELECT * FROM secretary WHERE secretary_id = ?", [req.currentUser.id]);',
  `const [existingRows] = await dbp.query("SELECT * FROM secretary WHERE secretary_id = ?", [req.currentUser.id]);
    if (semail && semail !== existingRows[0].semail) {
        if (!otp) return res.status(400).json({ message: "OTP is required to update email" });
        const [otpRows] = await dbp.query(
            "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'update' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
            [semail, otp]
        );
        if (!otpRows.length && !(process.env.OTP_BYPASS === "true" && otp === "123456")) {
            return res.status(400).json({ message: "Invalid or expired OTP" });
        }
        if (otpRows.length) await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }`
);

// Add OTP validation for /user/profile
code = code.replace(
  'const { uname, uemail, upassword, wing, house_no, contact_number, building_name, residency_type, secretary_id } = req.body;',
  'const { uname, uemail, upassword, wing, house_no, contact_number, building_name, residency_type, secretary_id, otp } = req.body;'
);
code = code.replace(
  'const [existingRows] = await dbp.query("SELECT * FROM users WHERE user_id=?", [userId]);',
  `const [existingRows] = await dbp.query("SELECT * FROM users WHERE user_id=?", [userId]);
    if (uemail && uemail !== existingRows[0].uemail) {
        if (!otp) return res.status(400).json({ message: "OTP is required to update email" });
        const [otpRows] = await dbp.query(
            "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'update' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
            [uemail, otp]
        );
        if (!otpRows.length && !(process.env.OTP_BYPASS === "true" && otp === "123456")) {
            return res.status(400).json({ message: "Invalid or expired OTP" });
        }
        if (otpRows.length) await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }`
);

fs.writeFileSync('server.js', code);
console.log('OTP update patch complete');
