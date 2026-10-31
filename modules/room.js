
const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
    {
        roomNumber: {
            type: String,
            required: [true, "Room number is required"],
            unique: true,
            trim: true,
            uppercase: true
        },

        roomType: {
            type: String,
            required: [true, "Room type is required"],
            trim: true,
            maxlength: 40
        },

        price: {
            type: Number,
            required: [true, "Room price is required"],
            min: [0, "Price cannot be negative"]
        },

        capacity: {
            type: Number,
            required: [true, "Room capacity is required"],
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Capacity must be a whole number"
            }
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        image: {
            type: String,
            trim: true,
            default: ""
        },

        facilities: {
            type: [String],
            default: []
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Room", roomSchema);
