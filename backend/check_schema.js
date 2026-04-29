const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost", user: "root", password: "", database: "issue_tracking"
  });
  const [rows] = await db.query("DESC payments");
  console.log(JSON.stringify(rows, null, 2));
  process.exit(0);
})();
