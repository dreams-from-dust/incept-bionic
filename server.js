require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); 
const cors = require('cors');
const path = require('path');

const app = express();
const dbURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/inceptDB";

// DATABASE: Serverless optimized connection
let isConnected = false;
const connectDB = async () => {
    if (isConnected) return;
    try {
        await mongoose.connect(dbURI);
        isConnected = true;
        console.log("Atlas Connected");
    } catch (err) {
        console.error("DB Error:", err);
    }
};

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Middleware to connect DB before any API call
app.use(async (req, res, next) => {
    if (req.path.startsWith('/api/')) {
        await connectDB();
    }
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

// CRITICAL: This must be here for Vercel
module.exports = app;