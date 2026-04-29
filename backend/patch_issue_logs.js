const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

code = code.replace(
  'db.query("SELECT * FROM issue_logs ORDER BY created_at DESC", (err, rows) =>',
  'db.query(`SELECT l.*, i.title as issue_name FROM issue_logs l LEFT JOIN issues i ON l.issue_id = i.issue_id ORDER BY l.created_at DESC`, (err, rows) =>'
);

fs.writeFileSync('server.js', code);
