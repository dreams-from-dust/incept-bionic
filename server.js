require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); 
const cors = require('cors');
const path = require('path');

const app = express();
const dbURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/inceptDB";

// SERVERLESS OPTIMIZED: Uses mongoose.connection.readyState
const connectDB = async () => {
    // 1 = connected, 2 = connecting
    if (mongoose.connection.readyState >= 1) return;
    
    try {
        await mongoose.connect(dbURI, {
            serverSelectionTimeoutMS: 5000, // Crash quickly if Atlas is down
        });
        console.log("Atlas Connected");
    } catch (err) {
        console.error("DB Error:", err);
    }
};

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Middleware: Connects DB before any request
app.use(async (req, res, next) => {
    await connectDB();
    next();
});

app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/data', require('./routes/data'));

// Page Routing
app.get('/auth.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

app.get('/*', (req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ msg: "Route Not Found" });
    }
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Port listener for local PC only
if (process.env.NODE_ENV !== 'production') {
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`Active on ${PORT}`));
}

// CRITICAL: Must export for Vercel
module.exports = app;