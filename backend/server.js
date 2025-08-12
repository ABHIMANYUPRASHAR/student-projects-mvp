const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'data.json');
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [], projects: [] }, null, 2));
}

// multer for file uploads - stores in backend/uploads
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadDir); },
  filename: function (req, file, cb) { cb(null, Date.now() + '-' + file.originalname); }
});
const upload = multer({ storage });

// helper to read/write data.json
function readData() { return JSON.parse(fs.readFileSync(DATA_FILE)); }
function writeData(d) { fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2)); }

// --- Auth (very simple; JWT can be added later)
// Signup
app.post('/signup', (req, res) => {
  const { name, email, course, year } = req.body;
  const data = readData();
  if (data.users.find(u => u.email === email)) return res.status(400).json({ error: 'Email exists' });
  const user = { id: 'u' + Date.now(), name, email, course, year, university: '', skills: [], bio: '' };
  data.users.push(user);
  writeData(data);
  res.json({ user });
});

// Login
app.post('/login', (req, res) => {
  const { email } = req.body;
  const data = readData();
  const user = data.users.find(u => u.email === email);
  if (!user) return res.status(404).json({ error: 'No user' });
  // In the future: sign JWT and return token
  res.json({ user });
});

// List projects
app.get('/projects', (req, res) => {
  const data = readData();
  res.json({ projects: data.projects });
});

// Create project (with optional file uploads)
app.post('/projects', upload.array('files'), (req, res) => {
  const { title, description, tags, ownerId, status } = req.body;
  const data = readData();
  const files = (req.files || []).map(f => ({ name: f.filename, url: '/uploads/' + f.filename, mimetype: f.mimetype }));
  const p = { id: 'p' + Date.now(), title, description, tags: tags ? tags.split(',').map(s=>s.trim()).filter(Boolean) : [], ownerId, status, createdAt: new Date().toISOString(), comments: [], files };
  data.projects.unshift(p);
  writeData(data);
  res.json({ project: p });
});

// Static serve uploads
app.use('/uploads', express.static(uploadDir));

// Simple health
app.get('/', (req, res) => res.send('Student Projects backend running'));

// Start
app.listen(PORT, () => console.log('Server listening on', PORT));
