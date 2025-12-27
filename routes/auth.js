const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth'); // Import the middleware we created
const User = require('../models/User');

// @route   POST api/auth/register
// @desc    Register a new Bionic User
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, accessibilityMode } = req.body;

        // 1. Check if user exists
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: "User already registered" });

        // 2. Create new user instance
        user = new User({
            name,
            email,
            password,
            accessibilityMode
        });

        // 3. Hash the password for security
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);

        // 4. Save to Local MongoDB
        await user.save();

        // 5. Return a Token
        const payload = { user: { id: user.id } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
            if (err) throw err;
            res.json({ token, user: { name, email, accessibilityMode } });
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error in Incept Registration");
    }
});

// @route   POST api/auth/login
// @desc    Authenticate user & get token
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // 1. Check if user exists
        let user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        // 2. Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        // 3. Generate Token
        const payload = { user: { id: user.id } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
            if (err) throw err;
            res.json({ 
                token, 
                user: { name: user.name, accessibilityMode: user.accessibilityMode } 
            });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error during login');
    }
});

// @route   GET api/auth/me
// @desc    Get current user data (including bionic history)
// @access  Private (Needs Token)
router.get('/me', auth, async (req, res) => {
    try {
        // Use req.user.id provided by the 'auth' middleware
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error fetching user history");
    }
});

module.exports = router;