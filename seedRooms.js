require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./db/db");
const Room = require("./modules/room");

const sampleRooms = [
    {
        roomNumber: "101",
        roomType: "Single",
        price: 1800,
        capacity: 1,
        description: "A comfortable single room with a cozy bed and modern essentials.",
        image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32",
        facilities: ["WiFi", "AC", "TV"],
        isActive: true
    },
    {
        roomNumber: "102",
        roomType: "Double",
        price: 2800,
        capacity: 2,
        description: "A spacious double room perfect for couples or two guests.",
        image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32",
        facilities: ["WiFi", "AC", "TV", "King Bed"],
        isActive: true
    },
    {
        roomNumber: "103",
        roomType: "Single",
        price: 2000,
        capacity: 1,
        description: "A peaceful single room with a work desk and relaxing atmosphere.",
        image: "https://images.unsplash.com/photo-1590490360182-c33d57733427",
        facilities: ["WiFi", "Work Desk", "TV"],
        isActive: true
    },
    {
        roomNumber: "201",
        roomType: "Deluxe",
        price: 4500,
        capacity: 3,
        description: "An elegant deluxe room featuring premium interiors and extra comfort.",
        image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32",
        facilities: ["WiFi", "AC", "TV", "Mini Bar"],
        isActive: true
    },
    {
        roomNumber: "202",
        roomType: "Double",
        price: 3000,
        capacity: 2,
        description: "A modern double room with comfortable bedding and room service.",
        image: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0",
        facilities: ["WiFi", "AC", "TV", "Room Service"],
        isActive: true
    },
    {
        roomNumber: "203",
        roomType: "Deluxe",
        price: 5000,
        capacity: 3,
        description: "A beautiful deluxe room with a private balcony and premium facilities.",
        image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0",
        facilities: ["WiFi", "Balcony", "Mini Bar", "TV"],
        isActive: true
    },
    {
        roomNumber: "301",
        roomType: "Suite",
        price: 7500,
        capacity: 4,
        description: "A luxurious suite with a separate living area and elegant interiors.",
        image: "https://images.unsplash.com/photo-1613977257363-707ba9348227",
        facilities: ["WiFi", "Living Area", "Mini Bar", "Balcony"],
        isActive: true
    },
    {
        roomNumber: "302",
        roomType: "Suite",
        price: 8500,
        capacity: 4,
        description: "An exclusive premium suite with a king bed and spacious living area.",
        image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c",
        facilities: ["WiFi", "Living Area", "King Bed", "Mini Bar"],
        isActive: true
    },
    {
        roomNumber: "303",
        roomType: "Deluxe",
        price: 4800,
        capacity: 3,
        description: "A stylish deluxe room with a relaxing balcony and modern amenities.",
        image: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea",
        facilities: ["WiFi", "AC", "Balcony", "TV"],
        isActive: true
    },
    {
        roomNumber: "304",
        roomType: "Double",
        price: 3200,
        capacity: 2,
        description: "A welcoming double room designed for a comfortable and relaxing stay.",
        image: "https://images.unsplash.com/photo-1591088398332-8a7791972843",
        facilities: ["WiFi", "AC", "TV", "Room Service"],
        isActive: true
    }
];

async function seedRooms() {
    try {
        await connectDB();

        for (const room of sampleRooms) {
            await Room.updateOne(
                { roomNumber: room.roomNumber },
                { $set: room },
                { upsert: true, runValidators: true }
            );
        }

        console.log("Successfully added or updated 10 sample rooms!");
    } catch (error) {
        console.error("Error adding sample rooms:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
}

seedRooms();