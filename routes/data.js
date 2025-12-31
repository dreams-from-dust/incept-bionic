const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/user'); // Ensure this matches your filename (user.js)

// Middleware to verify the user from their phone or PC
const auth = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ msg: 'No token, access denied' });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
        req.user = decoded.user;
        next();
    } catch (err) {
        res.status(401).json({ msg: 'Invalid Token' });
    }
};

// GET: Pulls PC memories to Phone
router.get('/history', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: "User not found" });
        // FIXED: Using 'saveSummaries' to match your User.js schema
        res.json(user.saveSummaries || []);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
});

// POST: Saves memory to Atlas
router.post('/history', auth, async (req, res) => {
    try {
        const { title, transcript, content } = req.body;
        const user = await User.findById(req.user.id);
        
        // FIXED: Push to 'saveSummaries' to match your User.js schema
        user.saveSummaries.unshift({ title, transcript, content });
        await user.save();
        
        res.json(user.saveSummaries);
    } catch (err) {
        res.status(500).json({ msg: "Sync Failed" });
    }
});

// DELETE: Clear all memories
router.delete('/history/clear', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        user.saveSummaries = [];
        await user.save();
        res.json({ msg: "Neural Core Wiped" });
    } catch (err) {
        res.status(500).json({ msg: "Wipe Failed" });
    }
});

module.exports = router;