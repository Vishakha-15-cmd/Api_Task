const API_URL = "https://intern-crud-task-api.onrender.com";

const signupForm = document.getElementById("signupForm");

const signupMessage = document.getElementById("signupMessage");

signupForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  // --- GET FORM VALUES --- //

  const fullName = document.getElementById("fullName").value.trim();

  const email = document.getElementById("email").value.trim();

  const password = document.getElementById("password").value.trim();

  const gender = document.getElementById("gender").value;

  // --- VALIDATION --- //

  if (!fullName || !email || !password || !gender) {
    signupMessage.textContent = "Please fill all fields.";

    return;
  }

  try {
    signupMessage.style.color = "#635bff";
    signupMessage.textContent = "Creating account...";

    // --- SIGNUP API --- //

    const response = await fetch(`${API_URL}/api/auth/signup`, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        fullName: fullName,

        email: email,

        password: password,

        gender: gender,
      }),
    });

    const data = await response.json();

    console.log("SIGNUP RESPONSE:", data);

    // --- ERROR --- //

    if (!response.ok) {
      signupMessage.textContent =
        data.message || data.error || "Signup failed.";

      return;
    }

    // // Store registered user locally
    // const registeredUsers =
    //   JSON.parse(localStorage.getItem("registeredUsers")) || [];

    // registeredUsers.push({
    //   id: data.id,

    //   fullName: fullName,

    //   email: email,

    //   password: password,

    //   gender: gender,
    // });

    // localStorage.setItem("registeredUsers", JSON.stringify(registeredUsers));

    // --- SUCCESS --- //

    signupMessage.textContent = "Account created successfully!";

    signupForm.reset();

    setTimeout(function () {
      window.location.href = "loginForm.html";
    }, 1000);
  } catch (error) {
    console.error("SIGNUP ERROR:", error);

    signupMessage.textContent = "Unable to connect to server.";
  }
});
