const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost", user: "root", password: "", database: "issue_tracking"
  });
  const [rows] = await db.query("DESC payments");
  rows.forEach(r => console.log(`COLUMN: ${r.Field}`));
  process.exit(0);
})();
