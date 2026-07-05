const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { initDb } = require('./db/init-sqlite');

const app = express();
const PORT = process.env.PORT || 3000;

// Make sure the users table exists and is seeded before we start serving
initDb();

app.use(express.static(path.join(__dirname, 'public')));

// Everything the user uploads goes into upload_images/ in the project root
const UPLOAD_DIR = path.join(__dirname, 'upload_images');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-z0-9.\-_]/gi, '_');
    cb(null, `${Date.now()}-${safe}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) return cb(null, true);
    cb(new Error('Only image files are allowed'));
  }
});

app.post('/upload', (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ ok: false, error: err.message });
    if (!req.file) return res.status(400).json({ ok: false, error: 'No file received' });
    res.json({ ok: true, file: req.file.filename });
  });
});

app.get('/api/uploads', (req, res) => {
  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return res.status(500).json({ files: [] });
    const images = files.filter(f => f !== '.gitkeep').sort().reverse();
    res.json({ files: images });
  });
});

// Let the browser preview whatever has been uploaded
app.use('/upload_images', express.static(UPLOAD_DIR));

// Only the main page exists — anything else returns the branded 404 page
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

app.listen(PORT, () => {
  console.log(`Click Fit running at http://localhost:${PORT}`);
});
