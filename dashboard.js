// --- API --- //

const API_URL = "https://intern-crud-task-api.onrender.com";

// --- AUTHENTICATION --- //

const accessToken = localStorage.getItem("accessToken");

const currentUser = JSON.parse(localStorage.getItem("currentUser"));

if (!accessToken) {
  window.location.href = "loginForm.html";
}

// --- ELEMENTS --- //

const taskInput = document.getElementById("taskInput");

const addTaskBtn = document.getElementById("addTaskBtn");

const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");

const pendingTasks = document.getElementById("pendingTasks");

const completedTasks = document.getElementById("completedTasks");

const welcomeUser = document.getElementById("welcomeUser");

const logoutBtn = document.getElementById("logoutBtn");

const dashboardMessage = document.getElementById("dashboardMessage");

// --- MODALS --- //

const editModal = document.getElementById("editModal");

const editTaskInput = document.getElementById("editTaskInput");

const cancelEdit = document.getElementById("cancelEdit");

const saveEdit = document.getElementById("saveEdit");

const deleteModal = document.getElementById("deleteModal");

const cancelDelete = document.getElementById("cancelDelete");

const confirmDelete = document.getElementById("confirmDelete");

// --- VARIABLES --- //

let tasks = [];

let currentFilter = "all";

let editingTaskId = null;

let deletingTaskId = null;

// --- WELCOME USER --- //

if (currentUser) {
  welcomeUser.textContent = `Hello, ${currentUser.name || currentUser.email || "User"}!`;
}

// --- AUTH HEADER --- //

function getHeaders() {
  return {
    "Content-Type": "application/json",

    Authorization: `Bearer ${accessToken}`,
  };
}

// --- LOAD TASKS --- //

async function loadTasks() {
  try {
    dashboardMessage.textContent = "Loading tasks...";

    const response = await fetch(`${API_URL}/api/tasks`, {
      method: "GET",

      headers: getHeaders(),
    });

    // TOKEN INVALID //

    if (response.status === 401) {
      localStorage.removeItem("accessToken");

      localStorage.removeItem("currentUser");

      window.location.href = "loginForm.html";

      return;
    }

    const data = await response.json();

    console.log("TASK RESPONSE:", data);

    if (!response.ok) {
      throw new Error(data.message || data.error || "Failed to load tasks");
    }

    /*
      Some APIs return:

      [
        {...},
        {...}
      ]

      Others return:

      {
        tasks: [...]
      }

      This handles both.
    */

    if (Array.isArray(data)) {
      tasks = data;
    } else if (Array.isArray(data.tasks)) {
      tasks = data.tasks;
    } else if (Array.isArray(data.data)) {
      tasks = data.data;
    } else {
      tasks = [];
    }

    dashboardMessage.textContent = "";

    displayTasks();
  } catch (error) {
    console.error("LOAD TASK ERROR:", error);

    dashboardMessage.textContent = error.message;
  }
}

// --- DISPLAY TASKS --- //

function displayTasks() {
  taskList.innerHTML = "";

  updateStatistics();

  let filteredTasks = tasks.filter(function (task) {
    const status = normalizeStatus(task.status);

    if (currentFilter === "all") {
      return true;
    }

    if (currentFilter === "pending") {
      return status !== "completed";
    }

    if (currentFilter === "completed") {
      return status === "completed";
    }
  });

  if (filteredTasks.length === 0) {
    taskList.innerHTML = `
      <div class="empty-state">
        No tasks found.
      </div>
    `;

    return;
  }

  filteredTasks.forEach(function (task) {
    createTaskElement(task);
  });
}

// --- NORMALIZE STATUS --- //

function normalizeStatus(status) {
  if (!status) {
    return "pending";
  }

  return status.toString().toLowerCase();
}

// --- CREATE TASK HTML --- //

function createTaskElement(task) {
  const taskId = task.id ?? task._id;

  /*
    This prevents the /undefined problem.
  */

  if (taskId === undefined || taskId === null) {
    console.error("Task has no ID:", task);

    return;
  }

  const status = normalizeStatus(task.status);

  const completed = status === "completed";

  const taskElement = document.createElement("div");

  taskElement.className = "task-card";

  taskElement.innerHTML = `

    <div class="task-left">

      <input
        type="checkbox"
        class="task-checkbox"
        ${completed ? "checked" : ""}
      >

      <span
        class="task-title ${completed ? "completed" : ""}"
      >
        ${escapeHTML(task.title || "")}
      </span>

    </div>


    <div class="task-actions">

      <button
        class="edit-btn"
      >
        Edit
      </button>

      <button
        class="delete-btn"
      >
        Delete
      </button>

    </div>

  `;

  // CHECKBOX //

  const checkbox = taskElement.querySelector(".task-checkbox");

  checkbox.addEventListener("change", function () {
    const newStatus = checkbox.checked ? "completed" : "pending";

    updateStatus(taskId, newStatus);
  });

  // EDIT //

  const editBtn = taskElement.querySelector(".edit-btn");

  editBtn.addEventListener("click", function () {
    openEditModal(task);
  });

  // DELETE //

  const deleteBtn = taskElement.querySelector(".delete-btn");

  deleteBtn.addEventListener("click", function () {
    openDeleteModal(taskId);
  });

  taskList.appendChild(taskElement);
}

// --- ESCAPE HTML --- //

function escapeHTML(value) {
  const div = document.createElement("div");

  div.textContent = value;

  return div.innerHTML;
}

// --- STATISTICS --- //

function updateStatistics() {
  const total = tasks.length;

  const completed = tasks.filter(function (task) {
    return normalizeStatus(task.status) === "completed";
  }).length;

  const pending = total - completed;

  totalTasks.textContent = total;

  completedTasks.textContent = completed;

  pendingTasks.textContent = pending;
}

// --- ADD TASK --- //

addTaskBtn.addEventListener("click", addTask);

taskInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    addTask();
  }
});

async function addTask() {
  const title = taskInput.value.trim();

  if (!title) {
    dashboardMessage.textContent = "Please enter a task.";

    return;
  }

  try {
    addTaskBtn.disabled = true;

    const response = await fetch(`${API_URL}/api/tasks`, {
      method: "POST",

      headers: getHeaders(),

      body: JSON.stringify({
        title: title,

        status: "pending",
      }),
    });

    if (response.status === 401) {
      handleUnauthorized();

      return;
    }

    const data = await response.json();

    console.log("CREATE TASK:", data);

    if (!response.ok) {
      throw new Error(data.message || data.error || "Could not create task");
    }

    taskInput.value = "";

    dashboardMessage.textContent = "";

    await loadTasks();
  } catch (error) {
    console.error("ADD TASK ERROR:", error);

    dashboardMessage.textContent = error.message;
  } finally {
    addTaskBtn.disabled = false;
  }
}

// --- EDIT MODAL --- //

function openEditModal(task) {
  editingTaskId = task.id ?? task._id;

  editTaskInput.value = task.title || "";

  editModal.classList.add("show");

  editTaskInput.focus();
}

cancelEdit.addEventListener("click", function () {
  editModal.classList.remove("show");

  editingTaskId = null;
});

// --- SAVE EDIT --- //

saveEdit.addEventListener("click", async function () {
  const newTitle = editTaskInput.value.trim();

  if (!newTitle) {
    dashboardMessage.textContent = "Please enter a task title.";

    return;
  }

  if (editingTaskId === null || editingTaskId === undefined) {
    dashboardMessage.textContent =
      "Unable to find the task to edit. Please try again.";

    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/tasks/${editingTaskId}`, {
      method: "PATCH",

      headers: getHeaders(),

      body: JSON.stringify({
        title: newTitle,
      }),
    });

    if (response.status === 401) {
      handleUnauthorized();

      return;
    }

    const responseBody = await response.text();
    let data = {};

    try {
      data = responseBody ? JSON.parse(responseBody) : {};
    } catch {
      throw new Error(
        `Could not edit task. Server returned ${response.status} ${response.statusText}.`,
      );
    }

    console.log("EDIT TASK:", data);

    if (!response.ok) {
      throw new Error(data.message || data.error || "Could not edit task");
    }

    editModal.classList.remove("show");

    editingTaskId = null;

    dashboardMessage.textContent = "";

    await loadTasks();
  } catch (error) {
    console.error("EDIT ERROR:", error);

    dashboardMessage.textContent = error.message;
  }
});

// --- DELETE MODAL --- //

function openDeleteModal(id) {
  if (id === undefined || id === null) {
    console.error("Invalid task ID");

    return;
  }

  deletingTaskId = id;

  deleteModal.classList.add("show");
}

cancelDelete.addEventListener("click", function () {
  deleteModal.classList.remove("show");

  deletingTaskId = null;
});

// --- CONFIRM DELETE --- //

confirmDelete.addEventListener("click", async function () {
  if (deletingTaskId === null || deletingTaskId === undefined) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/tasks/${deletingTaskId}`, {
      method: "DELETE",

      headers: getHeaders(),
    });

    if (response.status === 401) {
      handleUnauthorized();

      return;
    }

    let data = null;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    console.log("DELETE TASK:", data);

    if (!response.ok) {
      throw new Error(data?.message || data?.error || "Could not delete task");
    }

    deleteModal.classList.remove("show");

    deletingTaskId = null;

    await loadTasks();
  } catch (error) {
    console.error("DELETE ERROR:", error);

    dashboardMessage.textContent = error.message;
  }
});

// --- UPDATE STATUS --- //

async function updateStatus(id, status) {
  if (id === undefined || id === null) {
    console.error("Invalid task ID:", id);

    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/tasks/${id}/status`, {
      method: "PATCH",

      headers: getHeaders(),

      body: JSON.stringify({
        status: status,
      }),
    });

    if (response.status === 401) {
      handleUnauthorized();

      return;
    }

    const data = await response.json();

    console.log("STATUS UPDATE:", data);

    if (!response.ok) {
      throw new Error(data.message || data.error || "Could not update status");
    }

    await loadTasks();
  } catch (error) {
    console.error("STATUS ERROR:", error);

    dashboardMessage.textContent = error.message;
  }
}

// --- FILTER --- //

document.querySelectorAll(".filter").forEach(function (button) {
  button.addEventListener("click", function () {
    document.querySelectorAll(".filter").forEach(function (btn) {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    currentFilter = button.dataset.filter;

    displayTasks();
  });
});

// --- LOGOUT --- //

logoutBtn.addEventListener("click", function () {
  localStorage.removeItem("accessToken");

  localStorage.removeItem("currentUser");

  window.location.href = "loginForm.html";
});

// --- UNAUTHORIZED --- //

function handleUnauthorized() {
  alert("Your login session has expired. Please login again.");

  localStorage.removeItem("accessToken");

  localStorage.removeItem("currentUser");

  window.location.href = "loginForm.html";
}

// --- CLOSE MODALS ON OUTSIDE CLICK --- //

window.addEventListener("click", function (event) {
  if (event.target === editModal) {
    editModal.classList.remove("show");
  }

  if (event.target === deleteModal) {
    deleteModal.classList.remove("show");
  }
});

// --- INITIAL LOAD --- //

loadTasks();

// --- SIDEBAR --- //

const sidebar = document.querySelector(".sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

// --- OPEN / CLOSE SIDEBAR --- //

sidebarToggle.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
});

// --- SIDEBAR MENU --- //

const sidebarLinks = document.querySelectorAll(
  ".side-menu a[data-side-filter]",
);

sidebarLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();

    const filterName = link.dataset.sideFilter;

    // Find corresponding filter button
    const filterButton = document.querySelector(
      `.filter[data-filter="${filterName}"]`,
    );

    // Click the filter
    if (filterButton) {
      filterButton.click();
    }

    // Change active sidebar menu
    document.querySelectorAll(".side-menu a").forEach((item) => {
      item.classList.remove("active");
    });

    link.classList.add("active");
  });
});

// --- DASHBOARD MENU --- //

const dashboardLink = document.querySelector(
  '.side-menu a[href="dashboard.html"]',
);

if (dashboardLink) {
  dashboardLink.addEventListener("click", (e) => {
    e.preventDefault();

    // Show all tasks
    const allButton = document.querySelector('.filter[data-filter="all"]');

    if (allButton) {
      allButton.click();
    }

    // Remove active from all menu items
    document.querySelectorAll(".side-menu a").forEach((item) => {
      item.classList.remove("active");
    });

    // Make Dashboard active
    dashboardLink.classList.add("active");

    // CLOSE SIDEBAR
    sidebar.classList.add("collapsed");
  });
}

// --- MY TASKS MENU --- //

const myTasksLink = document.querySelector('.side-menu a[href="#tasks"]');

if (myTasksLink) {
  myTasksLink.addEventListener("click", (e) => {
    e.preventDefault();

    // Show all tasks
    const allButton = document.querySelector('.filter[data-filter="all"]');

    if (allButton) {
      allButton.click();
    }

    // Scroll to tasks
    document.getElementById("tasks").scrollIntoView({
      behavior: "smooth",
    });

    // Active menu
    document.querySelectorAll(".side-menu a").forEach((item) => {
      item.classList.remove("active");
    });

    myTasksLink.classList.add("active");
  });
}
