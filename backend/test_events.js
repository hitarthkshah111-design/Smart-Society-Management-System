const jwt = require('jsonwebtoken');
const axios = require('axios');
const token = jwt.sign({ id: 7, role: 'secretary', email: 'shitarth95@gmail.com', name: 'Hitarth Shah', building_name: 'Jolly residency', wing: 'G' }, 'My-jwt-key', { expiresIn: '10h' });
axios.post('http://127.0.0.1:5000/events', {
  title: 'Test Event',
  description: 'Testing',
  event_date: '2026-05-01',
  event_time: '12:00',
  location: 'Hall',
  event_type: 'society'
}, { headers: { Authorization: `Bearer ${token}` } })
.then(r => console.log('Success:', r.data))
.catch(e => console.log('Error:', e.response ? e.response.data : e.message));
