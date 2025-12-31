require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); 
const cors = require('cors');
const path = require('path');

const app = express();

const dbURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/inceptDB";

// SERVERLESS OPTIMIZATION: Use a variable to track the connection
let cachedDb = null;

const connectDB = async () => {
    if (cachedDb && mongoose.connection.readyState === 1) return cachedDb;
    
    console.log("Neural Link: Establishing new Atlas connection...");
    cachedDb = await mongoose.connect(dbURI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    });
    return cachedDb;
};

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// IMPORTANT: Middleware to ensure DB is connected before ANY request
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        res.status(500).json({ msg: "Neural Link Connection Timeout", error: err.message });
    }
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

// Vercel Environment Check
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Neural Link active locally on port ${PORT}`);
    });
}

// Export for vercel.json
module.exports = app;