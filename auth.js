// REGISTER
function register() {
    const username = document.getElementById("regUsername").value;
    const password = document.getElementById("regPassword").value;

    fetch("http://localhost:8081/auth/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password })
    })
    .then(res => res.text())
    .then(data => {
        document.getElementById("message").innerText = data;
        alert(data);
    })
    .catch(() => {
        alert("Registration failed ❌");
    });
}

// LOGIN
function login() {
    const username = document.getElementById("loginUsername").value;
    const password = document.getElementById("loginPassword").value;

    if (!username.trim() || !password.trim()) {
        alert("Please enter username and password");
        return;
    }

    fetch("http://localhost:8081/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password })
    })
    .then(async (res) => {
        const data = await res.text();
        const messageEl = document.getElementById("message");
        const loginMessageEl = document.getElementById("loginMessage");
        if (messageEl) {
            messageEl.innerText = data;
        }
        if (loginMessageEl) {
            loginMessageEl.innerText = data;
        }

        // Redirect on successful HTTP response, regardless of message wording.
        if (res.ok) {
            localStorage.setItem("username", username);
            window.location.href = "index.html";
            return;
        }

        alert(data || "Login failed");
    })
    .catch(() => {
        alert("Unable to reach server. Please check backend is running.");
    });
}