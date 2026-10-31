
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: 2,
            maxlength: 60
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
            match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"]
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            select: false
        },

        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true,
            minlength: 7,
            maxlength: 20
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
