const profileForm = document.getElementById("profileForm");
const messageBox = document.getElementById("message");
const saveButton = document.getElementById("saveButton");

function showMessage(message, type = "success") {
    messageBox.textContent = message;
    messageBox.className = `alert alert-${type}`;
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
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}

function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0])
        .join("")
        .toUpperCase();
}

async function loadProfile() {
    try {
        const data = await api("/api/customer/profile");
        const user = data.user;

        document.getElementById("name").value = user.name || "";
        document.getElementById("email").value = user.email || "";
        document.getElementById("phone").value = user.phone || "";

        document.getElementById("welcomeName").textContent =
            user.name?.split(" ")[0] || "Guest";

        document.getElementById("summaryName").textContent =
            user.name || "Customer";

        document.getElementById("summaryEmail").textContent =
            user.email || "";

        document.getElementById("profileInitials").textContent =
            getInitials(user.name || "Guest");

        document.getElementById("memberSince").textContent =
            formatDate(user.createdAt);

        document.getElementById("createdAt").value =
            formatDate(user.createdAt);

    } catch (error) {
        showMessage(error.message, "danger");
    }
}

profileForm.addEventListener("submit", async event => {
    event.preventDefault();

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    const profile = {
        name: document.getElementById("name").value.trim(),
        phone: document.getElementById("phone").value.trim()
    };

    try {
        const data = await api("/api/customer/profile", {
            method: "PUT",
            body: JSON.stringify(profile)
        });

        showMessage("Your profile has been updated successfully.");

        document.getElementById("welcomeName").textContent =
            data.user.name.split(" ")[0];

        document.getElementById("summaryName").textContent =
            data.user.name;

        document.getElementById("profileInitials").textContent =
            getInitials(data.user.name);

    } catch (error) {
        showMessage(error.message, "danger");
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Changes";
    }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
    try {
        await fetch("/api/auth/logout", {
            method: "POST",
            credentials: "same-origin"
        });

        window.location.href = "/login.html";
    } catch {
        showMessage("Unable to log out. Please try again.", "danger");
    }
});

loadProfile();