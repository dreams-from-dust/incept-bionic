require('dotenv').config();
const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');
const path = require('path');

const app = express();
connectDB();

app.use(express.json());
app.use(cors());

// Serve Frontend static files from 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/data', require('./routes/data'));

// Route for all other requests to index.html (SPA feel)
// 1. First, serve all your static files (CSS, JS, Images)
app.use(express.static(path.join(__dirname, 'public')));

// 2. Define your API routes BEFORE the catch-all
app.use('/api/auth', require('./routes/auth'));
app.use('/api/data', require('./routes/data'));

// 3. The Catch-All: If a request doesn't match an API or a static file, send index.html
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Incept Server: http://localhost:${PORT}`));