require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); 
const cors = require('cors');
const path = require('path');

const app = express();

// Use 127.0.0.1 for local, but ensure MONGO_URI is used for Atlas
const dbURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/inceptDB";

// Connection logic that works for both Local and Vercel
mongoose.connect(dbURI)
    .then(() => console.log(`Connected: ${process.env.MONGO_URI ? 'Atlas' : 'Local'}`))
    .catch(err => console.error("Database error:", err));

app.use(express.json({ limit: '10mb' }));
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/data', require('./routes/data'));

// Page Routing
app.get('/auth.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

// Catch-all for Frontend
app.get('/*', (req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ msg: "API Route Not Found" });
    }
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// CRITICAL FIX: This prevents the Vercel 500 Crash
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server active on port ${PORT}`);
    });
}

// CRITICAL FIX: Exports the app for your vercel.json destination
module.exports = app;