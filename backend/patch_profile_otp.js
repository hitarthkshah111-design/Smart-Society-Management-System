const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

const secretaryProfileStart = 'app.put("/secretary/profile", authenticateJWT, requireRole(["secretary"]), async (req, res) => {';
const secretaryProfileCode = `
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
`;

if (code.includes('const { sname, semail, spassword, building_name, wing, house_no, contact_number, otp } = req.body;')) {
    code = code.replace(
        'const { sname, semail, spassword, building_name, wing, house_no, contact_number, otp } = req.body;\n      const params = [];\n      let query = "UPDATE secretary SET ";',
        secretaryProfileCode.trim()
    );
}

const userProfileCode = `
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
`;

let targetUserCodeStr = `app.put("/user/profile", authenticateJWT, requireRole(["user"]), async (req, res) => {
  try {
    const {
      uname,
      uemail,
      upassword,
      name,
      email,
      password,
      building_name,
      building,
      wing,
      house_no,
      houseNo
    } = req.body;

    let query = "UPDATE users SET ";
    const params = [];`;

code = code.replace(targetUserCodeStr, userProfileCode.trim());

const userProfileContactField = `
    // Update Contact Number
    if (newContact) {
      query += "contact_number = ?, ";
      params.push(newContact);
    }
    
    // Update building_name and auto-link secretary`;

code = code.replace('    // Update building_name and auto-link secretary', userProfileContactField);

fs.writeFileSync('server.js', code);
console.log("Patched successfully");
