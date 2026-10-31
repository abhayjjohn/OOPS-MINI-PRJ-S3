
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const switchButton = document.getElementById("switchButton");
const messageBox = document.getElementById("message");

// Display messages
function showMessage(message, type = "danger") {
    messageBox.textContent = message;
    messageBox.className = `alert alert-${type}`;
}

// Send authentication request
async function sendAuthRequest(url, data) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "same-origin",
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message);
    }

    return result;
}

// Switch login and registration forms
switchButton.addEventListener("click", () => {
    const registering = !registerForm.classList.contains("d-none");

    loginForm.classList.toggle("d-none", !registering);
    registerForm.classList.toggle("d-none", registering);

    document.getElementById("formTitle").textContent =
        registering ? "Sign in" : "Create account";

    document.getElementById("formSubtitle").textContent =
        registering
            ? "Access your reservations and profile."
            : "Create an account to reserve your stay.";

    document.getElementById("switchLabel").textContent =
        registering
            ? "New to Luxe Stay?"
            : "Already have an account?";

    switchButton.textContent =
        registering ? "Create an account" : "Sign in";

    messageBox.classList.add("d-none");
});

// LOGIN
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        await sendAuthRequest("/api/auth/login", {
            email: document.getElementById("loginEmail").value,
            password: document.getElementById("loginPassword").value
        });

        window.location.href = "/customer.html";

    } catch (error) {
        showMessage(error.message);
    }
});

// REGISTER
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        await sendAuthRequest("/api/auth/register", {
            name: document.getElementById("registerName").value,
            email: document.getElementById("registerEmail").value,
            phone: document.getElementById("registerPhone").value,
            password: document.getElementById("registerPassword").value
        });

        window.location.href = "/customer.html";

    } catch (error) {
        showMessage(error.message);
    }
});

// Check existing login session
async function checkSession() {
    try {
        const response = await fetch("/api/auth/me");

        if (response.ok) {
            window.location.href = "/customer.html";
        }
    } catch (error) {
        console.error(error);
    }
}

checkSession();
