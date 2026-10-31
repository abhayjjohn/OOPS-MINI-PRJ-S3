const roomsList = document.getElementById("roomsList");
const bookingsList = document.getElementById("bookingsList");
const messageBox = document.getElementById("message");

const bookingForm = document.getElementById("bookingForm");
const bookingModalElement = document.getElementById("bookingModal");
const bookingModal = new bootstrap.Modal(bookingModalElement);

let rooms = [];
let selectedRoom = null;
let availabilityChecked = false;

const availabilityCheckIn =
    document.getElementById("availabilityCheckIn");

const availabilityCheckOut =
    document.getElementById("availabilityCheckOut");

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function safeImageUrl(value) {
    if (!value) return "/images/room-placeholder.jpg";

    try {
        const url = new URL(value, window.location.origin);

        if (
            url.origin === window.location.origin ||
            url.protocol === "https:"
        ) {
            return url.href;
        }
    } catch {
        // Invalid image URL: use the fallback.
    }

    return "/images/room-placeholder.jpg";
}

function showMessage(message, type = "success") {
    messageBox.textContent = message;
    messageBox.className = `alert alert-${type}`;
}

function showBookingMessage(message, type = "danger") {
    const box = document.getElementById("bookingMessage");
    box.textContent = message;
    box.className = `alert alert-${type}`;
}

async function api(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
        window.location.href = "/login.html";
        throw new Error("Please log in again.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
}

function formatDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

async function loadRooms() {
    try {
        const data = await api("/api/rooms");

        rooms = data.rooms || [];
        availabilityChecked = false;
        renderRooms();

    } catch (error) {
        roomsList.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger">
                    ${escapeHTML(error.message)}
                </div>
            </div>
        `;
    }
}

function renderRooms() {
    const search = document.getElementById("searchRoom")
        .value.toLowerCase().trim();

    const type = document.getElementById("typeFilter").value;
    const maxPrice = Number(document.getElementById("priceFilter").value);
    const sort = document.getElementById("sortRooms").value;

    let filtered = rooms.filter(room => {
        const searchableText = [
            room.roomNumber,
            room.roomType,
            room.description,
            ...(room.facilities || [])
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);
        const matchesType = !type || room.roomType === type;
        const matchesPrice = !maxPrice || room.price <= maxPrice;

        return matchesSearch && matchesType && matchesPrice;
    });

    if (sort === "low") {
        filtered.sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
        filtered.sort((a, b) => b.price - a.price);
    }

    document.getElementById("roomCount").textContent =
        `${filtered.length} room${filtered.length === 1 ? "" : "s"} found`;

    document.getElementById("noRooms")
        .classList.toggle("d-none", filtered.length > 0);

    if (filtered.length === 0) {
        roomsList.innerHTML = "";
        return;
    }

    roomsList.innerHTML = filtered.map(room => {
        const image = safeImageUrl(room.image);

        const facilities = (room.facilities || [])
            .slice(0, 4)
            .map(item =>
                `<span class="facility-tag">${escapeHTML(item)}</span>`
            )
            .join("");

        let availabilityBadge = "";
        let buttonText = "Check Dates";
        let buttonDisabled = true;
        let buttonClass = "btn-secondary";

        if (availabilityChecked) {
            if (room.isAvailable) {
                availabilityBadge = `
                    <span class="availability-badge available">
                        ● Available
                    </span>
                `;

                buttonText = "Book Now";
                buttonDisabled = false;
                buttonClass = "btn-gold";
            } else {
                availabilityBadge = `
                    <span class="availability-badge reserved">
                        ● Reserved
                    </span>
                `;

                buttonText = "Not Available";
                buttonDisabled = true;
                buttonClass = "btn-secondary";
            }
        } else {
            availabilityBadge = `
                <span class="availability-badge unchecked">
                    ● Check Dates
                </span>
            `;
        }

        return `
            <div class="col-xl-4 col-md-6">
                <article class="room-card h-100">

                    <div class="room-image-wrap">
                        <img src="${escapeHTML(image)}"
                             class="room-image"
                             alt="${escapeHTML(room.roomType)} room"
                             loading="lazy">

                        <span class="room-type-badge">
                            ${escapeHTML(room.roomType)}
                        </span>
                    </div>

                    <div class="room-card-body">

                        <div class="room-status-row">
                            <h3>Room ${escapeHTML(room.roomNumber)}</h3>
                            ${availabilityBadge}
                        </div>

                        <div class="room-capacity">
                            ♙ ${escapeHTML(room.capacity)} guests
                        </div>

                        <p class="room-description">
                            ${escapeHTML(room.description || "A comfortable room for your stay.")}
                        </p>

                        <div class="room-facilities">
                            ${facilities}
                        </div>

                        <div class="room-card-footer">
                            <div>
                                <strong>${formatPrice(room.price)}</strong>
                                <small> / night</small>
                            </div>

                            <button
                                class="btn ${buttonClass} book-room"
                                data-room-id="${escapeHTML(room._id)}"
                                ${buttonDisabled ? "disabled" : ""}>
                                ${buttonText}
                            </button>
                        </div>

                    </div>
                </article>
            </div>
        `;
    }).join("");
}

function openBooking(roomId) {
    selectedRoom = rooms.find(room => room._id === roomId);

    if (!selectedRoom || !availabilityChecked || !selectedRoom.isAvailable) {
        showMessage("Please check availability before booking this room.", "warning");
        return;
    }

    document.getElementById("roomId").value = selectedRoom._id;

    document.getElementById("modalRoomName").textContent =
        `Room ${selectedRoom.roomNumber} · ${selectedRoom.roomType}`;

    document.getElementById("modalRoomPrice").textContent =
        `${formatPrice(selectedRoom.price)} per night`;

    document.getElementById("capacityText").textContent =
        `Maximum capacity: ${selectedRoom.capacity} guests`;

    bookingForm.reset();

    document.getElementById("roomId").value = selectedRoom._id;

    const guestsInput = document.getElementById("guests");
    guestsInput.max = selectedRoom.capacity;
    guestsInput.value = 1;

    document.getElementById("checkIn").min = getToday();
    document.getElementById("checkIn").value = availabilityCheckIn.value;

    document.getElementById("checkOut").min = availabilityCheckIn.value;
    document.getElementById("checkOut").value = availabilityCheckOut.value;

    document.getElementById("estimatedTotal").textContent = "₹0";
    document.getElementById("nightCount").textContent = "Calculating...";

    document.getElementById("bookingMessage").className = "alert d-none";

    calculateEstimate();
    bookingModal.show();
}

function calculateEstimate() {
    if (!selectedRoom) return;

    const checkIn = document.getElementById("checkIn").value;
    const checkOut = document.getElementById("checkOut").value;

    if (!checkIn || !checkOut) return;

    const start = new Date(`${checkIn}T00:00:00`);
    const end = new Date(`${checkOut}T00:00:00`);

    const nights = Math.round((end - start) / 86400000);

    if (nights <= 0) {
        document.getElementById("estimatedTotal").textContent = "₹0";
        document.getElementById("nightCount").textContent =
            "Check-out must be after check-in.";
        return;
    }

    const total = nights * selectedRoom.price;

    document.getElementById("estimatedTotal").textContent =
        formatPrice(total);

    document.getElementById("nightCount").textContent =
        `${nights} night${nights === 1 ? "" : "s"}`;
}

async function loadBookings() {
    try {
        const data = await api("/api/bookings/my");
        const bookings = data.bookings || [];

        if (bookings.length === 0) {
            bookingsList.innerHTML = `
                <div class="empty-state">
                    <h4>No reservations yet</h4>
                    <p>Your bookings will appear here after you reserve a room.</p>
                    <a href="#roomSection" class="btn btn-gold">Explore Rooms</a>
                </div>
            `;
            return;
        }

        bookingsList.innerHTML = bookings.map(booking => {
            const room = booking.roomId || {};
            const cancelled = booking.status === "cancelled";

            return `
                <article class="reservation-card">
                    <div class="reservation-main">
                        <div>
                            <span class="eyebrow">ROOM RESERVATION</span>
                            <h4>
                                ${escapeHTML(room.roomType || "Hotel Room")}
                                ${room.roomNumber
                                    ? ` · Room ${escapeHTML(room.roomNumber)}`
                                    : ""}
                            </h4>

                            <div class="reservation-dates">
                                <span>
                                    <small>CHECK-IN</small>
                                    <strong>${formatDate(booking.checkIn)}</strong>
                                </span>

                                <span>
                                    <small>CHECK-OUT</small>
                                    <strong>${formatDate(booking.checkOut)}</strong>
                                </span>

                                <span>
                                    <small>GUESTS</small>
                                    <strong>${escapeHTML(booking.guests)}</strong>
                                </span>
                            </div>
                        </div>

                        <div class="reservation-side">
                            <span class="reservation-status ${cancelled ? "cancelled" : "confirmed"}">
                                ${cancelled ? "Cancelled" : "Confirmed"}
                            </span>

                            <strong>${formatPrice(booking.totalAmount)}</strong>

                            ${!cancelled ? `
                                <button class="btn btn-sm btn-outline-danger cancel-booking"
                                        data-booking-id="${escapeHTML(booking._id)}">
                                    Cancel Reservation
                                </button>
                            ` : ""}
                        </div>
                    </div>
                </article>
            `;
        }).join("");

    } catch (error) {
        bookingsList.innerHTML = `
            <div class="alert alert-danger">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}

async function checkAvailability() {
    const checkIn = availabilityCheckIn.value;
    const checkOut = availabilityCheckOut.value;

    if (!checkIn || !checkOut) {
        showMessage("Please select both check-in and check-out dates.", "warning");
        return;
    }

    if (checkIn < getToday()) {
        showMessage("Check-in date cannot be in the past.", "warning");
        return;
    }

    if (checkOut <= checkIn) {
        showMessage("Check-out must be after check-in.", "warning");
        return;
    }

    const button = document.getElementById("checkAvailability");
    const statusMessage = document.getElementById("availabilityMessage");

    button.disabled = true;
    button.textContent = "Checking...";

    try {
        const data = await api(
            `/api/rooms/availability?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
        );

        rooms = data.rooms || [];
        availabilityChecked = true;

        const availableCount = rooms.filter(
            room => room.isAvailable
        ).length;

        const reservedCount = rooms.length - availableCount;

        statusMessage.textContent =
            `${availableCount} rooms available and ${reservedCount} rooms reserved for your selected dates.`;

        renderRooms();

    } catch (error) {
        availabilityChecked = false;
        statusMessage.textContent = error.message;
        renderRooms();
    } finally {
        button.disabled = false;
        button.textContent = "Check Availability";
    }
}

// Room card button clicks
roomsList.addEventListener("click", event => {
    const button = event.target.closest(".book-room");

    if (button) {
        openBooking(button.dataset.roomId);
    }
});

// Reservation cancellation
bookingsList.addEventListener("click", async event => {
    const button = event.target.closest(".cancel-booking");

    if (!button) return;

    const confirmed = window.confirm(
        "Are you sure you want to cancel this reservation?"
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Cancelling...";

    try {
        await api(`/api/bookings/${button.dataset.bookingId}/cancel`, {
            method: "PATCH"
        });

        showMessage("Your reservation has been cancelled.");
        await loadBookings();

    } catch (error) {
        showMessage(error.message, "danger");
        button.disabled = false;
        button.textContent = "Cancel Reservation";
    }
});

// Booking submission
bookingForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!selectedRoom) return;

    const checkIn = document.getElementById("checkIn").value;
    const checkOut = document.getElementById("checkOut").value;
    const guests = Number(document.getElementById("guests").value);

    const start = new Date(`${checkIn}T00:00:00`);
    const end = new Date(`${checkOut}T00:00:00`);

    if (!checkIn || !checkOut || end <= start) {
        showBookingMessage("Please select valid check-in and check-out dates.");
        return;
    }

    if (guests < 1 || guests > selectedRoom.capacity) {
        showBookingMessage(
            `This room can accommodate up to ${selectedRoom.capacity} guests.`
        );
        return;
    }

    const button = document.getElementById("confirmBooking");
    button.disabled = true;
    button.textContent = "Processing...";

    try {
        await api("/api/bookings", {
            method: "POST",
            body: JSON.stringify({
                roomId: selectedRoom._id,
                checkIn,
                checkOut,
                guests
            })
        });

        bookingModal.hide();
        showMessage("Your room has been reserved successfully!");

        await loadBookings();

        document.getElementById("reservations").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        showBookingMessage(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Confirm Reservation";
    }
});

// Update price estimate and checkout minimum date
document.getElementById("checkIn").addEventListener("change", () => {
    const checkIn = document.getElementById("checkIn").value;
    const checkOutInput = document.getElementById("checkOut");

    checkOutInput.min = checkIn || getToday();

    if (checkOutInput.value && checkOutInput.value <= checkIn) {
        checkOutInput.value = "";
    }

    calculateEstimate();
});

document.getElementById("checkOut").addEventListener("change", calculateEstimate);

// Search and filters
["searchRoom", "typeFilter", "priceFilter", "sortRooms"].forEach(id => {
    document.getElementById(id).addEventListener("input", renderRooms);
});

document.getElementById("clearFilters").addEventListener("click", () => {
    document.getElementById("searchRoom").value = "";
    document.getElementById("typeFilter").value = "";
    document.getElementById("priceFilter").value = "";
    document.getElementById("sortRooms").value = "default";

    renderRooms();
});

// Logout
document.getElementById("logoutButton").addEventListener("click", async () => {
    await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin"
    });

    window.location.href = "/login.html";
});

// Check availability button
document.getElementById("checkAvailability")
    .addEventListener("click", checkAvailability);

// Reset availability search
document.getElementById("resetAvailability")
    .addEventListener("click", async () => {
        availabilityCheckIn.value = "";
        availabilityCheckOut.value = "";

        availabilityChecked = false;

        document.getElementById("availabilityMessage").textContent =
            "Select your check-in and check-out dates to check room availability.";

        await loadRooms();
    });

// Check-out must be after check-in
availabilityCheckIn.addEventListener("change", () => {
    availabilityCheckOut.min =
        availabilityCheckIn.value || getToday();

    if (
        availabilityCheckOut.value &&
        availabilityCheckOut.value <= availabilityCheckIn.value
    ) {
        availabilityCheckOut.value = "";
    }

    availabilityChecked = false;
    document.getElementById("availabilityMessage").textContent =
        "Your dates changed. Check availability again.";
    renderRooms();
});

availabilityCheckOut.addEventListener("change", () => {
    availabilityChecked = false;
    document.getElementById("availabilityMessage").textContent =
        "Your dates changed. Check availability again.";
    renderRooms();
});

// Initial page loading
loadRooms();
loadBookings();