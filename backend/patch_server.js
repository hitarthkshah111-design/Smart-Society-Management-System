const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');

// /public/users
code = code.replace(
  'const { uname, uemail, upassword, wing, house_no, building_name, residency_type, otp } = req.body;',
  'const { uname, uemail, upassword, wing, house_no, contact_number, building_name, residency_type, otp } = req.body;'
);
code = code.replace(
  'INSERT INTO users (uname, uemail, upassword, role, building_name, wing, house_no, secretary_id, residency_type) VALUES (?, ?, ?, \'user\', ?, ?, ?, ?, ?, ?)',
  'INSERT INTO users (uname, uemail, upassword, role, building_name, wing, house_no, contact_number, secretary_id, residency_type) VALUES (?, ?, ?, \'user\', ?, ?, ?, ?, ?, ?, ?)'
);
code = code.replace(
  '[uname, uemail, hashedPassword, building_name, wing, house_no, secretary_id, residency_type]',
  '[uname, uemail, hashedPassword, building_name, wing, house_no, contact_number, secretary_id, residency_type]'
);

// /secretary/profile PUT
code = code.replace(
  'const { sname, semail, spassword, building_name, wing, house_no } = req.body;',
  'const { sname, semail, spassword, building_name, wing, house_no, contact_number } = req.body;'
);
code = code.replace(
  'if (house_no) { query += "house_no = ?, "; params.push(house_no); }',
  'if (house_no) { query += "house_no = ?, "; params.push(house_no); }\n      if (contact_number) { query += "contact_number = ?, "; params.push(contact_number); }'
);

// POST /secretaries
code = code.replace(
  'const { sname, semail, spassword, wing, house_no, building_name, residency_type } = req.body;',
  'const { sname, semail, spassword, wing, house_no, contact_number, building_name, residency_type } = req.body;'
);
code = code.replace(
  'INSERT INTO secretary (sname, semail, spassword, role, wing, house_no, building_name) VALUES (?, ?, ?, \'secretary\', ?, ?, ?)',
  'INSERT INTO secretary (sname, semail, spassword, role, wing, house_no, contact_number, building_name) VALUES (?, ?, ?, \'secretary\', ?, ?, ?, ?)'
);
code = code.replace(
  '[sname, semail, hashedPassword, wing, house_no, building_name]',
  '[sname, semail, hashedPassword, wing, house_no, contact_number, building_name]'
);

code = code.replace(
  'INSERT INTO secretary (sname, semail, spassword, wing, house_no, building_name, role, residency_type) VALUES (?, ?, ?, ?, ?, ?, \'secretary\', ?)',
  'INSERT INTO secretary (sname, semail, spassword, wing, house_no, contact_number, building_name, role, residency_type) VALUES (?, ?, ?, ?, ?, ?, ?, \'secretary\', ?)'
);
code = code.replace(
  '[sname, semail, hashedPassword, wing, house_no, building_name, residency_type]',
  '[sname, semail, hashedPassword, wing, house_no, contact_number, building_name, residency_type]'
);


// PUT /secretaries/:id
code = code.replace(
  'const { sname, semail, spassword, wing, house_no, building_name } = req.body;',
  'const { sname, semail, spassword, wing, house_no, contact_number, building_name } = req.body;'
);
code = code.replace(
  'UPDATE secretary SET sname=?, semail=?, spassword=?, wing=?, house_no=?, building_name=? WHERE secretary_id=?',
  'UPDATE secretary SET sname=?, semail=?, spassword=?, wing=?, house_no=?, contact_number=?, building_name=? WHERE secretary_id=?'
);
code = code.replace(
  '[sname, semail, hashedPassword, wing, house_no, building_name, req.params.id]',
  '[sname, semail, hashedPassword, wing, house_no, contact_number, building_name, req.params.id]'
);
code = code.replace(
  '[sname, semail, spassword, wing, house_no, building_name, req.params.id]',
  '[sname, semail, spassword, wing, house_no, contact_number, building_name, req.params.id]'
);

// POST /users/add
code = code.replace(
  'const { uname, uemail, upassword, wing, house_no, residency_type, building_name } = req.body;',
  'const { uname, uemail, upassword, wing, house_no, contact_number, residency_type, building_name } = req.body;'
);
code = code.replace(
  'INSERT INTO users (uname, uemail, upassword, role, wing, house_no, building_name, secretary_id, residency_type) VALUES (?,?, ?, \'user\', ?,?,?,?,?)',
  'INSERT INTO users (uname, uemail, upassword, role, wing, house_no, contact_number, building_name, secretary_id, residency_type) VALUES (?,?, ?, \'user\', ?,?,?,?,?,?)'
);
code = code.replace(
  '[uname, uemail, hashedPassword, wing, house_no, uBuilding, sId, residency_type]',
  '[uname, uemail, hashedPassword, wing, house_no, contact_number, uBuilding, sId, residency_type]'
);

// /user/profile GET
code = code.replace(
  'SELECT u.user_id, u.uname, u.uemail, u.building_name, u.wing, u.house_no, u.secretary_id, u.residency_type, u.advance_months, u.flat_type, s.sname AS secretary_name',
  'SELECT u.user_id, u.uname, u.uemail, u.building_name, u.wing, u.house_no, u.contact_number, u.secretary_id, u.residency_type, u.advance_months, u.flat_type, s.sname AS secretary_name'
);
code = code.replace(
  'u.house_no,\n    u.secretary_id',
  'u.house_no,\n    u.contact_number,\n    u.secretary_id'
);

// GET /users and /secretaries 
code = code.replace(
  'SELECT user_id, uname, uemail, building_name, wing, house_no, residency_type FROM users',
  'SELECT user_id, uname, uemail, building_name, wing, house_no, contact_number, residency_type FROM users'
);
code = code.replace(
  'SELECT secretary_id, sname, semail, building_name, wing, house_no FROM secretary',
  'SELECT secretary_id, sname, semail, building_name, wing, house_no, contact_number FROM secretary'
);

// PUT /user/profile
code = code.replace(
  'if (house_no) { query += "house_no=?, "; params.push(house_no); }',
  'if (house_no) { query += "house_no=?, "; params.push(house_no); }\n      if (contact_number) { query += "contact_number=?, "; params.push(contact_number); }'
);
code = code.replace(
  'const { uname, uemail, upassword, wing, house_no, residency_type } = req.body;',
  'const { uname, uemail, upassword, wing, house_no, contact_number, residency_type } = req.body;'
);
code = code.replace(
  'const { uname, uemail, upassword, wing, house_no, building_name, residency_type, secretary_id } = req.body;',
  'const { uname, uemail, upassword, wing, house_no, contact_number, building_name, residency_type, secretary_id } = req.body;'
);


fs.writeFileSync('server.js', code);
console.log('Patch complete');
