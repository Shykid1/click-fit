const express = require('express');
const path = require('path');
const { initDb } = require('./db/init-sqlite');

const app = express();
const PORT = process.env.PORT || 3000;

// Make sure the users table exists and is seeded before we start serving
initDb();

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Click Fit running at http://localhost:${PORT}`);
});
