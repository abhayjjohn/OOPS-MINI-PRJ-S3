const express = require("express");
const router = express.Router();

const Room = require("../modules/room");
const Booking = require("../modules/booking");

// GET ALL ACTIVE ROOMS
router.get("/", async (req, res) => {
    try {
        const rooms = await Room.find({ isActive: true })
            .sort({ price: 1 });

        res.json({ rooms });

    } catch (error) {
        res.status(500).json({
            message: "Unable to load rooms."
        });
    }
});

// GET /api/rooms/availability
// Check which rooms are available for selected dates

router.get("/availability", async (req, res) => {
    try {
        const { checkIn, checkOut } = req.query;

        // Validate date format
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;

        if (
            !datePattern.test(checkIn || "") ||
            !datePattern.test(checkOut || "")
        ) {
            return res.status(400).json({
                message: "Please provide valid check-in and check-out dates."
            });
        }

        const startDate = new Date(`${checkIn}T00:00:00.000Z`);
        const endDate = new Date(`${checkOut}T00:00:00.000Z`);

        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime()) ||
            startDate.toISOString().slice(0, 10) !== checkIn ||
            endDate.toISOString().slice(0, 10) !== checkOut ||
            endDate <= startDate
        ) {
            return res.status(400).json({
                message: "Check-out must be after check-in."
            });
        }

        const rooms = await Room.find({ isActive: true })
            .sort({ price: 1 });

        const availability = await Promise.all(
            rooms.map(async room => {
                const existingBooking = await Booking.findOne({
                    roomId: room._id,
                    status: "confirmed",
                    checkIn: { $lt: endDate },
                    checkOut: { $gt: startDate }
                }).select("_id");

                return {
                    ...room.toObject(),
                    isAvailable: !existingBooking
                };
            })
        );

        res.json({
            checkIn,
            checkOut,
            rooms: availability
        });

    } catch (error) {
        console.error("Room availability error:", error);

        res.status(500).json({
            message: "Unable to check room availability."
        });
    }
});

// GET ONE ROOM
router.get("/:id", async (req, res, next) => {
    try {
        const room = await Room.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!room) {
            return res.status(404).json({
                message: "Room not found."
            });
        }

        res.json({ room });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
