const jwt = require("jsonwebtoken");
const axios = require("axios");
require("dotenv").config();

(async () => {
  const SECRET_KEY = process.env.JWT_SECRET || "your_jwt_secret";
  const token = jwt.sign({ id: 17, role: 'secretary', email: 'shitarth95@gmail.com' }, SECRET_KEY, { expiresIn: '1h' });

  try {
    const res = await axios.get("http://localhost:5000/secretary/profile", {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("RESPONSE:", res.data);
  } catch (err) {
    console.error("ERROR:", err.response ? err.response.data : err.message);
  }
})();
