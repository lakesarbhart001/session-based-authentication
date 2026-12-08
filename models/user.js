const { Timestamp } = require('bson')
const mongoose = require('mongoose')
const { join } = require('node:path')
const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },

    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },

    password: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        required: true,
        trim: true
    },

    dateOfBirth: {
        type: Date,
        required: true
    },

    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other'],
        required: true
    },

    bio: {
        type: String,
        trim: true,
        maxlength: 300,
        default: ''
    }

}, {
    timestamps: true
})

module.exports = mongoose.model('user',userSchema)