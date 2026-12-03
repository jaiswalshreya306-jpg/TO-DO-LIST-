
/* =====================================
   TASKFLOW - SMART TODO APPLICATION
===================================== */

// DOM ELEMENTS
const form = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const categoryInput = document.querySelector("#categoryInput");
const priorityInput = document.querySelector("#priorityInput");
const dateInput = document.querySelector("#dateInput");

const allTask = document.querySelector("#allTask");
const searchInput = document.querySelector("#searchInput");
const sortSelect = document.querySelector("#sortSelect");

const totalTasks = document.querySelector("#totalTasks");
const pendingTasks = document.querySelector("#pendingTasks");
const completedTasks = document.querySelector("#completedTasks");
const progressPercent = document.querySelector("#progressPercent");

const progressBar = document.querySelector("#progressBar");
const progressLabel = document.querySelector("#progressLabel");
const taskCount = document.querySelector("#taskCount");

const filterButtons = document.querySelectorAll(".filter-btn");
const navItems = document.querySelectorAll(".nav-item");

const themeToggle = document.querySelector("#themeToggle");

const editModal = document.querySelector("#editModal");
const editForm = document.querySelector("#editForm");
const editTaskInput = document.querySelector("#editTaskInput");
const editCategoryInput = document.querySelector("#editCategoryInput");
const editPriorityInput = document.querySelector("#editPriorityInput");
const editDateInput = document.querySelector("#editDateInput");
const cancelEdit = document.querySelector("#cancelEdit");

// APPLICATION STATE
let tasks = [];
let currentFilter = "all";
let currentCategory = null;
let editingTaskId = null;


// =====================================
// 1. LOCAL STORAGE
// =====================================

function saveTasks() {
    try {
        localStorage.setItem("taskflow_tasks", JSON.stringify(tasks));
    } catch (error) {
        console.error("Unable to save tasks:", error);
        alert("Tasks could not be saved in browser storage.");
    }
}

function loadTasks() {
    try {
        const savedTasks = JSON.parse(
            localStorage.getItem("taskflow_tasks") || "[]"
        );

        tasks = Array.isArray(savedTasks)
            ? savedTasks.filter(task =>
                task &&
                typeof task.id === "string" &&
                typeof task.text === "string" &&
                ["Personal", "Work", "Study"].includes(task.category) &&
                ["Low", "Medium", "High"].includes(task.priority) &&
                typeof task.completed === "boolean" &&
                typeof task.createdAt === "number"
            )
            : [];

    } catch (error) {
        console.error("Unable to load tasks:", error);
        tasks = [];
    }
}


// =====================================
// 2. UNIQUE ID
// =====================================

function generateId() {
    if (window.crypto && window.crypto.randomUUID) {
        return window.crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}


// =====================================
// 3. DATE HELPER
// =====================================

function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

dateInput.min = getTodayDate();
editDateInput.min = getTodayDate();


// =====================================
// 4. ADD TASK
// =====================================

form.addEventListener("submit", function (e) {

    e.preventDefault();

    const text = taskInput.value.trim();

    if (!text) {
        taskInput.focus();
        return;
    }

    const newTask = {
        id: generateId(),
        text: text,
        category: categoryInput.value,
        priority: priorityInput.value,
        dueDate: dateInput.value,
        completed: false,
        createdAt: Date.now()
    };

    tasks.unshift(newTask);

    saveTasks();

    form.reset();

    currentFilter = "all";
    currentCategory = null;

    updateActiveFilters();
    renderTasks();

    taskInput.focus();

});


// =====================================
// 5. RENDER TASKS
// =====================================

function renderTasks() {

    allTask.innerHTML = "";

    let filteredTasks = [...tasks];

    // STATUS FILTER
    if (currentFilter === "active") {
        filteredTasks = filteredTasks.filter(
            task => !task.completed
        );
    }

    if (currentFilter === "completed") {
        filteredTasks = filteredTasks.filter(
            task => task.completed
        );
    }

    // CATEGORY FILTER
    if (currentCategory) {
        filteredTasks = filteredTasks.filter(
            task => task.category === currentCategory
        );
    }

    // SEARCH
    const searchText = searchInput.value.trim().toLowerCase();

    if (searchText) {
        filteredTasks = filteredTasks.filter(task =>
            task.text.toLowerCase().includes(searchText) ||
            task.category.toLowerCase().includes(searchText) ||
            task.priority.toLowerCase().includes(searchText)
        );
    }

    // SORT
    const sortValue = sortSelect.value;

    if (sortValue === "newest") {
        filteredTasks.sort(
            (a, b) => b.createdAt - a.createdAt
        );
    }

    else if (sortValue === "oldest") {
        filteredTasks.sort(
            (a, b) => a.createdAt - b.createdAt
        );
    }

    else if (sortValue === "priority") {

        const priorityOrder = {
            High: 3,
            Medium: 2,
            Low: 1
        };

        filteredTasks.sort(
            (a, b) =>
                priorityOrder[b.priority] -
                priorityOrder[a.priority]
        );
    }

    else if (sortValue === "date") {

        filteredTasks.sort((a, b) => {

            if (!a.dueDate && !b.dueDate) return 0;
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;

            return a.dueDate.localeCompare(b.dueDate);
        });

    }

    // EMPTY STATE
    if (filteredTasks.length === 0) {

        const empty = document.createElement("div");
        empty.className = "empty-state";

        const icon = document.createElement("div");
        icon.className = "empty-icon";
        icon.textContent = "✦";

        const heading = document.createElement("h3");

        heading.textContent = tasks.length === 0
            ? "No tasks yet!"
            : "No matching tasks!";

        const message = document.createElement("p");

        message.textContent = tasks.length === 0
            ? "Add your first task and start being productive."
            : "Try changing your search or filters.";

        empty.append(icon, heading, message);
        allTask.append(empty);
    }

    // DISPLAY TASKS
    filteredTasks.forEach(task => {
        allTask.append(createTaskElement(task));
    });

    updateStats();

    const count = filteredTasks.length;

    taskCount.textContent =
        `${count} ${count === 1 ? "task" : "tasks"} available`;

}


// =====================================
// 6. CREATE TASK ELEMENT
// =====================================

function createTaskElement(task) {

    const parent = document.createElement("div");

    parent.className = "task-item";

    if (task.completed) {
        parent.classList.add("task-completed");
    }

    // CHECKBOX
    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;

    checkbox.setAttribute(
        "aria-label",
        `Mark ${task.text} as completed`
    );

    checkbox.addEventListener("change", () => {
        toggleTask(task.id);
    });

    // DETAILS
    const details = document.createElement("div");
    details.className = "task-details";

    const title = document.createElement("span");
    title.className = "task-text";
    title.textContent = task.text;

    // META
    const meta = document.createElement("div");
    meta.className = "task-meta";

    const priority = document.createElement("span");
    priority.className = `priority ${task.priority}`;
    priority.textContent = task.priority;

    const category = document.createElement("span");
    category.className = "category-tag";
    category.textContent = task.category;

    meta.append(priority, category);

    // DUE DATE
    if (task.dueDate) {

        const date = document.createElement("span");
        date.textContent = "Due: " + task.dueDate;

        if (!task.completed && task.dueDate < getTodayDate()) {
            date.classList.add("overdue");
            date.textContent += " (Overdue)";
        }

        meta.append(date);
    }

    details.append(title, meta);

    // ACTIONS
    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.className = "action-btn";
    editButton.textContent = "✎";
    editButton.setAttribute("aria-label", "Edit task");

    editButton.addEventListener("click", () => {
        openEditModal(task.id);
    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "action-btn delete-btn";
    deleteButton.textContent = "✕";
    deleteButton.setAttribute("aria-label", "Delete task");

    deleteButton.addEventListener("click", () => {
        deleteTask(task.id);
    });

    actions.append(editButton, deleteButton);

    parent.append(checkbox, details, actions);

    return parent;
}


// =====================================
// 7. COMPLETE / UNDO TASK
// =====================================

function toggleTask(id) {

    tasks = tasks.map(task => {

        if (task.id === id) {
            return {
                ...task,
                completed: !task.completed
            };
        }

        return task;
    });

    saveTasks();
    renderTasks();
}


// =====================================
// 8. DELETE TASK
// =====================================

function deleteTask(id) {

    const shouldDelete = confirm(
        "Are you sure you want to delete this task?"
    );

    if (!shouldDelete) return;

    tasks = tasks.filter(task => task.id !== id);

    saveTasks();
    renderTasks();
}


// =====================================
// 9. EDIT TASK
// =====================================

function openEditModal(id) {

    const task = tasks.find(task => task.id === id);

    if (!task) return;

    editingTaskId = id;

    editTaskInput.value = task.text;
    editCategoryInput.value = task.category;
    editPriorityInput.value = task.priority;
    editDateInput.value = task.dueDate || "";

    editModal.classList.remove("hidden");

    editTaskInput.focus();
}

function closeEditModal() {

    editModal.classList.add("hidden");

    editingTaskId = null;
}

cancelEdit.addEventListener("click", closeEditModal);

editModal.addEventListener("click", function (e) {

    if (e.target === editModal) {
        closeEditModal();
    }

});

document.addEventListener("keydown", function (e) {

    if (
        e.key === "Escape" &&
        !editModal.classList.contains("hidden")
    ) {
        closeEditModal();
    }

});

editForm.addEventListener("submit", function (e) {

    e.preventDefault();

    const text = editTaskInput.value.trim();

    if (!text || !editingTaskId) return;

    tasks = tasks.map(task => {

        if (task.id === editingTaskId) {

            return {
                ...task,
                text: text,
                category: editCategoryInput.value,
                priority: editPriorityInput.value,
                dueDate: editDateInput.value
            };
        }

        return task;
    });

    saveTasks();

    closeEditModal();

    renderTasks();
});


// =====================================
// 10. SEARCH
// =====================================

searchInput.addEventListener("input", renderTasks);


// =====================================
// 11. SORT
// =====================================

sortSelect.addEventListener("change", renderTasks);


// =====================================
// 12. FILTER
// =====================================

function setFilter(filter) {

    currentFilter = filter;
    currentCategory = null;

    updateActiveFilters();
    renderTasks();
}

filterButtons.forEach(button => {

    button.addEventListener("click", () => {
        setFilter(button.dataset.filter);
    });

});


// SIDEBAR FILTERS
navItems.forEach(button => {

    button.addEventListener("click", () => {

        if (button.dataset.category) {

            currentCategory = button.dataset.category;
            currentFilter = "all";

        } else if (button.dataset.filter) {

            currentFilter = button.dataset.filter;
            currentCategory = null;

        }

        updateActiveFilters();
        renderTasks();
    });

});


// ACTIVE FILTER STYLING
function updateActiveFilters() {

    filterButtons.forEach(button => {

        const isActive =
            !currentCategory &&
            button.dataset.filter === currentFilter;

        button.classList.toggle("active", isActive);
    });

    navItems.forEach(button => {

        let isActive = false;

        if (button.dataset.category) {

            isActive =
                button.dataset.category === currentCategory;

        } else if (button.dataset.filter) {

            isActive =
                !currentCategory &&
                button.dataset.filter === currentFilter;

        }

        button.classList.toggle("active", isActive);
    });
}


// =====================================
// 13. DASHBOARD STATISTICS
// =====================================

function updateStats() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = total - completed;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    totalTasks.textContent = total;
    pendingTasks.textContent = pending;
    completedTasks.textContent = completed;

    progressPercent.textContent = percentage + "%";
    progressLabel.textContent = percentage + "% Completed";

    progressBar.style.width = percentage + "%";
}


// =====================================
// 14. DARK / LIGHT MODE
// =====================================

function applyTheme(theme) {

    document.body.classList.toggle(
        "dark",
        theme === "dark"
    );

    themeToggle.textContent =
        theme === "dark" ? "☾" : "☀";
}

let savedTheme = "light";

try {
    savedTheme = localStorage.getItem("taskflow_theme") || "light";
} catch (error) {
    console.error("Unable to read theme:", error);
}

applyTheme(savedTheme === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", () => {

    const newTheme = document.body.classList.contains("dark")
        ? "light"
        : "dark";

    try {
        localStorage.setItem("taskflow_theme", newTheme);
    } catch (error) {
        console.error("Unable to save theme:", error);
    }

    applyTheme(newTheme);
});


// =====================================
// 15. INITIALIZE APPLICATION
// =====================================

function initApp() {

    loadTasks();

    updateActiveFilters();

    renderTasks();
}

initApp();
