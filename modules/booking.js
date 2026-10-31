
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Customer ID is required"]
        },

        roomId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: [true, "Room ID is required"]
        },

        checkIn: {
            type: Date,
            required: [true, "Check-in date is required"]
        },

        checkOut: {
            type: Date,
            required: [true, "Check-out date is required"],
            validate: {
                validator: function (value) {
                    return value > this.checkIn;
                },
                message: "Check-out must be after check-in"
            }
        },

        guests: {
            type: Number,
            required: [true, "Number of guests is required"],
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Guests must be a whole number"
            }
        },

        totalAmount: {
            type: Number,
            required: [true, "Total amount is required"],
            min: 0
        },

        status: {
            type: String,
            enum: ["confirmed", "cancelled"],
            default: "confirmed"
        }
    },
    {
        timestamps: true
    }
);

// Helps queries that check room availability.
bookingSchema.index({
    roomId: 1,
    status: 1,
    checkIn: 1,
    checkOut: 1
});

// Helps retrieve a customer's bookings.
bookingSchema.index({
    userId: 1,
    createdAt: -1
});

module.exports = mongoose.model("Booking", bookingSchema);
