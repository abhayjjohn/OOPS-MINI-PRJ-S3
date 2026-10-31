
const express = require("express");
const mongoose = require("mongoose");

const Booking = require("../modules/booking");
const Room = require("../modules/room");

const router = express.Router();

function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) {
        return null;
    }

    const date = new Date(value + "T00:00:00.000Z");

    if (Number.isNaN(date.getTime())) return null;

    if (date.toISOString().slice(0, 10) !== value) {
        return null;
    }

    return date;
}

// CREATE BOOKING
router.post("/", async (req, res, next) => {
    try {
        const { roomId, checkIn, checkOut } = req.body;
        const guests = Number(req.body.guests);

        if (
            !mongoose.isValidObjectId(roomId) ||
            !Number.isInteger(guests) ||
            guests < 1
        ) {
            return res.status(400).json({
                message: "Invalid booking information."
            });
        }

        const startDate = parseDate(checkIn);
        const endDate = parseDate(checkOut);

        if (!startDate || !endDate || endDate <= startDate) {
            return res.status(400).json({
                message: "Please select valid check-in and check-out dates."
            });
        }

        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        if (startDate < today) {
            return res.status(400).json({
                message: "Check-in cannot be in the past."
            });
        }

        const room = await Room.findOne({
            _id: roomId,
            isActive: true
        });

        if (!room) {
            return res.status(404).json({
                message: "Room not available."
            });
        }

        if (guests > room.capacity) {
            return res.status(400).json({
                message: `Maximum capacity is ${room.capacity} guests.`
            });
        }

        // Check for overlapping reservations
        const existingBooking = await Booking.findOne({
            roomId,
            status: "confirmed",
            checkIn: { $lt: endDate },
            checkOut: { $gt: startDate }
        });

        if (existingBooking) {
            return res.status(409).json({
                message: "Room is already booked for these dates."
            });
        }

        const nights = (endDate - startDate) /
            (1000 * 60 * 60 * 24);

        const totalAmount = nights * room.price;

        const booking = await Booking.create({
            userId: req.session.userId,
            roomId,
            checkIn: startDate,
            checkOut: endDate,
            guests,
            totalAmount
        });

        res.status(201).json({
            message: "Room booked successfully!",
            booking
        });

    } catch (error) {
        next(error);
    }
});

// GET CUSTOMER BOOKINGS
router.get("/my", async (req, res, next) => {
    try {
        const bookings = await Booking.find({
            userId: req.session.userId
        })
            .populate("roomId", "roomNumber roomType price image")
            .sort({ createdAt: -1 });

        res.json({ bookings });

    } catch (error) {
        next(error);
    }
});

// CANCEL BOOKING
router.patch("/:id/cancel", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid booking ID."
            });
        }

        const booking = await Booking.findOne({
            _id: req.params.id,
            userId: req.session.userId
        });

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found."
            });
        }

        if (booking.status === "cancelled") {
            return res.status(400).json({
                message: "Booking is already cancelled."
            });
        }

        booking.status = "cancelled";
        await booking.save();

        res.json({
            message: "Booking cancelled successfully!",
            booking
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
