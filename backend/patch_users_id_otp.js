const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

// Update PUT /users/:id
code = code.replace(
  'const { uname, uemail, upassword, wing, house_no, building_name, residency_type } = req.body;',
  'const { uname, uemail, upassword, wing, house_no, building_name, residency_type, contact_number, otp } = req.body;'
);

const beforeAdminQuery = `    // OTP Validation for Email Change
    const [existingRows] = await dbp.query("SELECT * FROM users WHERE user_id=?", [userId]);
    if (existingRows.length && uemail && uemail !== existingRows[0].uemail) {
        if (!otp) return res.status(400).json({ message: "OTP is required to update email" });
        const [otpRows] = await dbp.query(
            "SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = 'update' AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
            [uemail, otp]
        );
        if (!otpRows.length && !(process.env.OTP_BYPASS === "true" && otp === "123456")) {
            return res.status(400).json({ message: "Invalid or expired OTP" });
        }
        if (otpRows.length) await dbp.query("UPDATE otp_verifications SET used = 1 WHERE otp_id = ?", [otpRows[0].otp_id]);
    }

    if (req.currentUser.role === "admin") {`;

code = code.replace(
  'if (req.currentUser.role === "admin") {',
  beforeAdminQuery
);

code = code.replace(
  `        UPDATE users \n        SET uname=?, uemail=?, \${hashedPassword ? "upassword=?," : ""} wing=?, house_no=?, building_name=?, residency_type=? \n        WHERE user_id=?`,
  `        UPDATE users \n        SET uname=?, uemail=?, \${hashedPassword ? "upassword=?," : ""} wing=?, house_no=?, building_name=?, residency_type=?, contact_number=? \n        WHERE user_id=?`
);

code = code.replace(
  '[uname, uemail, hashedPassword, wing, house_no, building_name, residency_type, userId]',
  '[uname, uemail, hashedPassword, wing, house_no, building_name, residency_type, contact_number, userId]'
);

code = code.replace(
  '[uname, uemail, wing, house_no, building_name, residency_type, userId]',
  '[uname, uemail, wing, house_no, building_name, residency_type, contact_number, userId]'
);

code = code.replace(
  `        UPDATE users \n        SET uname=?, uemail=?, \${hashedPassword ? "upassword=?," : ""} wing=?, house_no=?, residency_type=? \n        WHERE user_id=? AND building_name=?`,
  `        UPDATE users \n        SET uname=?, uemail=?, \${hashedPassword ? "upassword=?," : ""} wing=?, house_no=?, residency_type=?, contact_number=? \n        WHERE user_id=? AND building_name=?`
);

code = code.replace(
  '[uname, uemail, hashedPassword, wing, house_no, residency_type, userId, secBuilding]',
  '[uname, uemail, hashedPassword, wing, house_no, residency_type, contact_number, userId, secBuilding]'
);

code = code.replace(
  '[uname, uemail, wing, house_no, residency_type, userId, secBuilding]',
  '[uname, uemail, wing, house_no, residency_type, contact_number, userId, secBuilding]'
);

fs.writeFileSync('server.js', code);
console.log('Patch complete.');
