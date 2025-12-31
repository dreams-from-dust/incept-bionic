require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); 
const cors = require('cors');
const path = require('path');

const app = express();
const dbURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/inceptDB";

// Connection pool for Vercel stability
let isConnected = false;
const connectDB = async () => {
    if (isConnected) return;
    try {
        const db = await mongoose.connect(dbURI);
        isConnected = db.connections[0].readyState;
        console.log("Neural Link: Atlas Sync Established.");
    } catch (err) {
        console.error("Atlas Connection Error:", err);
    }
};

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Middleware: Connects DB before running routes
app.use(async (req, res, next) => {
    await connectDB();
    next();
});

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

// Vercel Production Guard
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server active on port ${PORT}`);
    });
}

module.exports = app;