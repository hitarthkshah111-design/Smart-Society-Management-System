const fs = require('fs');

let code = fs.readFileSync('server.js', 'utf8');

// Replace specific exact strings across the file:

const replacements = [
  // JWT Payloads
  [', tower: user.tower', ''],
  ['tower: user.tower, ', ''],
  [', tower: userRows[0].tower', ''],
  ['tower: userRows[0].tower, ', ''],
  [', tower: rows[0].tower', ''],
  ['tower: rows[0].tower,\n', ''],
  ['tower: rows[0].tower\n', '\n'],
  ['tower: rows[0].tower, \n', '\n'],
  [' wing, tower', ' wing'],
  [' building_name, tower', ' building_name'],
  ['tower, wing, ', 'wing, '],
  ['wing, tower, ', 'wing, '],
  [', tower,', ','],

  // Variables extraction from req.body or req.currentUser
  [', tower } = req.body', ' } = req.body'],
  [', tower, ', ', '],
  [' || !tower', ''],
  ['wing, tower', 'wing'],
  ['tower, role', 'role'], // in INSERT statements
  
  // Queries
  [', tower FROM', ' FROM'],
  [', tower = ?', ''],
  [', tower=? WHERE', ' WHERE'],
  [', tower=?WHERE', ' WHERE'],
  ['tower=?, ', ''],
  [', tower)', ')'],
  ['(tower, ', '('],
  [' AND tower=?', ''],
  
  // Specific line removals
  ['if (tower) { query += "tower = ?, "; params.push(tower); }\n', ''],
  ['eventTower = tower || null;\n', ''],
  
  // others
  [', i.tower', ''],
  [', u.tower', '']
];

for (const [search, replace] of replacements) {
    code = code.split(search).join(replace);
}

// Clean up any stray commas before closing objects or arrays or parentheses
code = code.replace(/,(\s*\})/g, '$1');
code = code.replace(/,(\s*\])/g, '$1');
// Ensure it works for WHERE clauses like `wing=? AND tower=?`

fs.writeFileSync('server.js', code);
console.log('Done refactoring tower out of server.js!');
