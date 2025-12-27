// models/User.js
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    accessibilityMode: { 
        type: String, 
        // Updated to allow Universal
        enum: ['Deaf-Assist', 'Blind-Assist', 'Cognitive-Ease', 'Standard', 'Universal'],
        default: 'Universal'
    },
    saveSummaries: [{
        title: String,
        content: String,
        date: { type: Date, default: Date.now }
    }]
});

module.exports = mongoose.model('User', UserSchema);