const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

code = code.replace(
  'const [rows] = await dbp.query("SELECT * FROM issues WHERE issue_id=?", [req.params.id]);',
  'const [rows] = await dbp.query("SELECT i.*, u.house_no FROM issues i LEFT JOIN users u ON i.reporter_id = u.user_id AND i.reporter_type = \'user\' WHERE i.issue_id=?", [req.params.id]);'
);

fs.writeFileSync('server.js', code);
