const mysql = require('mysql2/promise');
const jwt = require("jsonwebtoken");
const axios = require("axios");

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost', user: 'root', password: '', database: 'issue_tracking'
  });
  const [rows] = await conn.query("SELECT secretary_id FROM secretary WHERE sname LIKE '%Hitarth%'");
  const id = rows[0].secretary_id;
  await conn.end();

  const token = jwt.sign({ id: id, role: 'secretary', email: 'shitarth95@gmail.com' }, "My-jwt-key", { expiresIn: '1h' });

  try {
    const res = await axios.get("http://localhost:5000/secretary/profile", {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("RESPONSE DATA:", res.data);
  } catch (err) {
    console.error("ERROR:", err.response ? err.response.data : err.message);
  }
})();
