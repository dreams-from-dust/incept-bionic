const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // Ensure this file exists to verify tokens
const User = require('../models/User'); // Ensure path to your User model is correct

// @route   GET /api/data/history
// @desc    Get user history (Pulls PC data to Phone)
router.get('/history', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        res.json(user.history || []);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/data/history
// @desc    Save new memory (Sync to Atlas)
router.get('/history', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        // Ensure user exists and history is an array
        if (!user) return res.status(404).json({ msg: "User not found" });
        res.json(user.history || []);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
});

router.post('/history', auth, async (req, res) => {
    try {
        const { title, transcript, content, timestamp } = req.body;
        const newEntry = { title, transcript, content, timestamp };
        
        const user = await User.findById(req.user.id);
        user.history.unshift(newEntry); // Add to beginning
        await user.save();
        
        res.json(user.history);
    } catch (err) {
        res.status(500).json({ msg: "Sync Failed" });
    }
});

// @route   DELETE /api/data/history/clear
// @desc    Wipe all memories
router.delete('/history/clear', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        user.history = [];
        await user.save();
        res.json({ msg: "Neural Core Wiped" });
    } catch (err) {
        res.status(500).json({ msg: "Wipe Failed" });
    }
});

// @route   DELETE /api/data/history/:id
// @desc    Delete single memory
router.delete('/history/:id', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        user.history = user.history.filter(item => item._id.toString() !== req.params.id);
        await user.save();
        res.json(user.history);
    } catch (err) {
        res.status(500).json({ msg: "Delete Failed" });
    }
});

module.exports = router;