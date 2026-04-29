const fs = require('fs');
const lines = fs.readFileSync('server.js', 'utf8').split('\n');
let out = '';
lines.forEach((l, i) => {
  if (l.includes('tower')) {
    out += (i+1) + ': ' + l + '\n';
  }
});
fs.writeFileSync('temp_out.txt', out);
