const API_URL = "https://intern-crud-task-api.onrender.com";

const loginForm = document.getElementById("loginForm");

const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();

  const password = document.getElementById("password").value.trim();

  try {
    // const registeredUsers =
    //   JSON.parse(localStorage.getItem("registeredUsers")) || [];

    // const localUser = registeredUsers.find(
    //   (user) => user.email === email && user.password === password,
    // );

    // if (localUser) {
    //   localStorage.setItem("currentUser", JSON.stringify(localUser));

    //   const accessToken = localStorage.getItem("accessToken");

    //   localStorage.setItem("accessToken", accessToken);

    //   window.location.href = "dashboard.html";

    //   return;
    // }

    loginMessage.textContent = "Logging in...";

    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        email: email,
        password: password,
      }),
    });

    const data = await response.json();

    console.log("LOGIN RESPONSE:", data);

    if (!response.ok) {
      loginMessage.textContent = data.message || data.error || "Login failed";

      return;
    }

    /*
      IMPORTANT

      Different APIs use different token names.

      We check the common possibilities.
    */

    const token = data.accessToken || data.access_token || data.token;

    if (!token) {
      console.error("No token found in login response:", data);

      loginMessage.textContent =
        "Login successful, but API did not return a token.";

      return;
    }

    // SAVE REAL TOKEN

    localStorage.setItem("accessToken", token);

    // Save user information if API provides it

    if (data.user) {
      localStorage.setItem("currentUser", JSON.stringify(data.user));
    } else {
      localStorage.setItem(
        "currentUser",
        JSON.stringify({
          email: email,
          password: password,
        }),
      );
    }

    console.log("Token saved successfully");

    window.location.href = "dashboard.html";
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    loginMessage.textContent = "Unable to connect to server.";
  }
});
