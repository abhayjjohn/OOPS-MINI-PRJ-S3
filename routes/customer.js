
const express = require("express");
const User = require("../modules/user");

const router = express.Router();

// GET CUSTOMER PROFILE
router.get("/profile", async (req, res) => {
    try {
        const user = await User.findById(req.session.userId)
            .select("name email phone createdAt");

        if (!user) {
            return res.status(404).json({
                message: "Customer not found."
            });
        }

        res.json({ user });

    } catch (error) {
        res.status(500).json({
            message: "Unable to load customer profile."
        });
    }
});

// UPDATE CUSTOMER PROFILE
router.put("/profile", async (req, res) => {
    try {
        const { name, phone } = req.body;

        if (!name || name.trim().length < 2 || !phone || !phone.trim()) {
            return res.status(400).json({
                message: "Please enter a valid name and phone number."
            });
        }

        const user = await User.findByIdAndUpdate(
            req.session.userId,
            {
                name: name.trim(),
                phone: phone.trim()
            },
            {
                new: true,
                runValidators: true
            }
        ).select("name email phone createdAt");

        if (!user) {
            return res.status(404).json({
                message: "Customer not found."
            });
        }

        res.json({
            message: "Profile updated successfully.",
            user
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update profile."
        });
    }
});

module.exports = router;
