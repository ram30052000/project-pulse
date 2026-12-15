import { columns, initialState } from "./data.js";
import { createStore } from "./store.js";

const store = createStore({ storage: window.localStorage });
const app = document.querySelector("#app");
const filters = { search: "", projectId: "all", priority: "all", view: "board", page: "overview" };
let selectedTaskId = null;
let draggedTaskId = null;
let toastTimer;

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));
const statusLabel = (status) => columns.find((column) => column.id === status)?.label ?? status;
const projectFor = (state, id) => state.projects.find((project) => project.id === id) ?? { name: "General", color: "#9296a7" };
const avatarTone = (initials = "") => {
  const tones = ["#eeeaff", "#e7f5ef", "#fff1df", "#eaf1ff", "#fdecef"];
  return tones[(initials.charCodeAt(0) || 0) % tones.length];
};
const formatDate = (value) => {
  if (!value) return "No due date";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
};
const isOverdue = (value, status) => Boolean(value && status !== "done" && value < new Date().toISOString().slice(0, 10));

function initialsAvatar(initials, extraClass = "") {
  return `<span class="avatar ${extraClass}" style="background:${avatarTone(initials)}">${escapeHtml(initials || "—")}</span>`;
}

function taskRow(task, state) {
  const project = projectFor(state, task.projectId);
  return `<tr data-task-id="${escapeHtml(task.id)}">
    <td class="task-title-cell">${escapeHtml(task.title)}</td>
    <td><span class="project-cell"><i class="project-dot" style="background:${escapeHtml(project.color)}"></i>${escapeHtml(project.name)}</span></td>
    <td><span class="status-pill status-${escapeHtml(task.status)}">${escapeHtml(statusLabel(task.status))}</span></td>
    <td><span class="priority-pill ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span></td>
    <td><span class="assignee-cell">${initialsAvatar(task.initials)}${escapeHtml(task.assignee)}</span></td>
    <td>${escapeHtml(formatDate(task.dueDate))}</td>
  </tr>`;
}

function taskCard(task, state) {
  const project = projectFor(state, task.projectId);
  return `<article class="task-card" draggable="true" data-task-id="${escapeHtml(task.id)}" tabindex="0" aria-label="${escapeHtml(task.title)}">
    <div class="task-card-top">
      <span class="task-project"><i class="project-dot" style="background:${escapeHtml(project.color)}"></i>${escapeHtml(project.name)}</span>
      <span class="priority-pill ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
    </div>
    <h3>${escapeHtml(task.title)}</h3>
    <div class="task-tags">${task.tags.slice(0, 2).map((tag) => `<span class="task-tag">${escapeHtml(tag)}</span>`).join("")}</div>
    <div class="task-card-footer">${initialsAvatar(task.initials)}<span class="due-date ${isOverdue(task.dueDate, task.status) ? "overdue" : ""}">◷ ${escapeHtml(formatDate(task.dueDate))}</span></div>
  </article>`;
}

function visibleTasks(state) {
  const query = filters.search.trim().toLowerCase();
  return state.tasks.filter((task) => {
    const projectMatches = filters.projectId === "all" || task.projectId === filters.projectId;
    const priorityMatches = filters.priority === "all" || task.priority === filters.priority;
    const searchMatches = !query || [task.title, task.description, task.assignee, ...task.tags].join(" ").toLowerCase().includes(query);
    return projectMatches && priorityMatches && searchMatches;
  });
}

function sidebar(state) {
  const activeCount = state.tasks.filter((task) => task.status !== "done").length;
  return `<aside class="sidebar" id="sidebar">
    <div class="brand"><span class="brand-mark">P</span> project pulse</div>
    <button class="workspace-switcher" type="button" aria-label="Current workspace">
      <span class="workspace-avatar">S</span><span class="workspace-copy"><strong>Studio North</strong><small>Free workspace</small></span><span class="workspace-chevron">⌄</span>
    </button>
    <p class="nav-label">Workspace</p>
    <nav class="nav-list" aria-label="Main navigation">
      ${[
        ["overview", "◫", "Overview", ""],
        ["board", "▦", "My tasks", String(activeCount)],
        ["roadmap", "⌁", "Roadmap", ""],
        ["reports", "▤", "Reports", ""],
      ].map(([id, icon, label, count]) => `<button class="nav-item ${filters.page === id ? "active" : ""}" data-page="${id}" type="button"><span class="nav-icon">${icon}</span>${label}${count ? `<span class="nav-count">${count}</span>` : ""}</button>`).join("")}
    </nav>
    <p class="nav-label">Your projects <span style="float:right">＋</span></p>
    <div class="project-nav">${state.projects.map((project) => `<button class="project-link" data-project="${escapeHtml(project.id)}" type="button"><i class="project-dot" style="background:${escapeHtml(project.color)}"></i>${escapeHtml(project.name)}<span class="project-total">${state.tasks.filter((task) => task.projectId === project.id && task.status !== "done").length}</span></button>`).join("")}</div>
    <div class="sidebar-spacer"></div>
    <div class="sidebar-footer">
      <div class="help-link"><span>ⓘ</span> Help &amp; feedback</div>
      <div class="user-card">${initialsAvatar("MC")}<div><strong>Maya Chen</strong><small>Product designer</small></div><span class="workspace-chevron" style="margin-left:auto">···</span></div>
    </div>
  </aside>`;
}

function header() {
  const page = filters.page === "overview" ? "Overview" : filters.page === "board" ? "My tasks" : filters.page[0].toUpperCase() + filters.page.slice(1);
  return `<header class="topbar">
    <div style="display:flex;align-items:center;gap:11px"><button class="icon-button mobile-menu-button" data-action="menu" aria-label="Open menu">☰</button><div class="breadcrumbs">Studio North <span>›</span> <strong>${escapeHtml(page)}</strong></div></div>
    <div class="top-actions"><button class="icon-button" data-action="search" aria-label="Search">⌕</button><button class="icon-button" aria-label="Notifications">♧<i class="notification-dot"></i></button><span class="top-divider"></span>${initialsAvatar("MC")}</div>
  </header>`;
}

function metrics(state) {
  const completed = state.tasks.filter((task) => task.status === "done").length;
  const open = state.tasks.length - completed;
  const overdue = state.tasks.filter((task) => isOverdue(task.dueDate, task.status)).length;
  const completion = state.tasks.length ? Math.round(completed / state.tasks.length * 100) : 0;
  return `<section class="metric-grid" aria-label="Workspace metrics">
    <article class="metric-card"><div class="metric-top">Total tasks <span class="metric-icon">▤</span></div><div class="metric-value">${state.tasks.length}</div><div class="metric-foot"><span class="metric-change">↑ 12%</span> vs. last month</div></article>
    <article class="metric-card"><div class="metric-top">In progress <span class="metric-icon blue">◷</span></div><div class="metric-value">${state.tasks.filter((task) => task.status === "in-progress").length}</div><div class="metric-foot">Across ${state.projects.length} active projects</div></article>
    <article class="metric-card"><div class="metric-top">Completed <span class="metric-icon green">✓</span></div><div class="metric-value">${completed}</div><div class="metric-foot"><span class="metric-change">${completion}%</span> completion rate</div></article>
    <article class="metric-card"><div class="metric-top">Overdue <span class="metric-icon orange">!</span></div><div class="metric-value">${overdue}</div><div class="metric-foot">${open} tasks still open</div></article>
  </section>`;
}

function activityPanel(state) {
  const completed = state.tasks.filter((task) => task.status === "done").length;
  const rate = state.tasks.length ? Math.round(completed / state.tasks.length * 100) : 0;
  const people = [...new Set(state.tasks.map((task) => task.assignee))].slice(0, 4);
  return `<aside style="display:grid;align-content:start;gap:14px">
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Team activity</h2><p class="panel-subtitle">The latest from your workspace</p></div><button class="text-button" type="button">View all</button></div>
      <div class="activity-list">${state.activity.slice(0, 4).map((item) => `<div class="activity-item"><span class="activity-avatar ${escapeHtml(item.tone)}">${escapeHtml(item.initials)}</span><div class="activity-copy">${escapeHtml(item.text)}<time>${escapeHtml(item.time)}</time></div></div>`).join("")}</div>
    </section>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Team progress</h2><p class="panel-subtitle">This week's delivery</p></div><span style="color:#8e91a2;font-size:9px">This week⌄</span></div>
      <div class="progress-wrap"><div class="progress-line"><span>Tasks completed</span><strong>${completed} / ${state.tasks.length}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${rate}%"></div></div></div>
      <div class="workload">${people.map((person) => {
        const task = state.tasks.find((item) => item.assignee === person);
        const count = state.tasks.filter((item) => item.assignee === person && item.status !== "done").length;
        return `<div class="workload-row">${initialsAvatar(task.initials)}<span class="workload-name">${escapeHtml(person.split(" ")[0])}</span><span class="workload-bar"><i style="width:${Math.min(100, count * 25)}%"></i></span><span class="workload-count">${count}</span></div>`;
      }).join("")}</div>
    </section>
  </aside>`;
}

function overview(state) {
  const upcoming = [...state.tasks].filter((task) => task.status !== "done").sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase();
  return `<main class="content">
    <div class="page-heading"><div><div class="eyebrow">${escapeHtml(dateLabel)}</div><h1>Good morning, Maya <span style="font-size:22px">✳</span></h1><p class="subtitle">Here's what's happening across your projects today.</p></div><div class="heading-actions"><button class="button" data-action="share">↗ &nbsp;Share</button><button class="button button-primary" data-action="new-task">＋ &nbsp;New task</button></div></div>
    ${metrics(state)}
    <div class="dashboard-grid">
      <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Upcoming tasks</h2><p class="panel-subtitle">What needs your attention next</p></div><button class="text-button" data-page="board">View all tasks &nbsp;→</button></div>
        <div style="overflow-x:auto"><table class="task-table"><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th></tr></thead><tbody>${upcoming.map((task) => `<tr data-task-id="${escapeHtml(task.id)}"><td class="task-title-cell">${escapeHtml(task.title)}</td><td><span class="project-cell"><i class="project-dot" style="background:${escapeHtml(projectFor(state, task.projectId).color)}"></i>${escapeHtml(projectFor(state, task.projectId).name)}</span></td><td><span class="status-pill status-${escapeHtml(task.status)}">${escapeHtml(statusLabel(task.status))}</span></td><td><span class="priority-pill ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span></td><td>${initialsAvatar(task.initials)}</td></tr>`).join("")}</tbody></table></div>
      </section>
      ${activityPanel(state)}
    </div>
  </main>`;
}

function boardPage(state) {
  const tasks = visibleTasks(state);
  return `<main class="content">
    <div class="page-heading"><div><div class="eyebrow">YOUR WORKSPACE / TASKS</div><h1>My tasks</h1><p class="subtitle">Plan, prioritize, and keep your work moving forward.</p></div><div class="heading-actions"><button class="button" data-action="export">↓ &nbsp;Export</button><button class="button button-primary" data-action="new-task">＋ &nbsp;New task</button></div></div>
    <div class="toolbar">
      <label class="search-box"><span>⌕</span><input id="task-search" type="search" placeholder="Search tasks..." value="${escapeHtml(filters.search)}" aria-label="Search tasks"></label>
      <select class="filter-select" id="project-filter" aria-label="Filter by project"><option value="all">All projects</option>${state.projects.map((project) => `<option value="${escapeHtml(project.id)}" ${filters.projectId === project.id ? "selected" : ""}>${escapeHtml(project.name)}</option>`).join("")}</select>
      <select class="filter-select" id="priority-filter" aria-label="Filter by priority"><option value="all">All priorities</option>${["high", "medium", "low"].map((priority) => `<option value="${priority}" ${filters.priority === priority ? "selected" : ""}>${priority[0].toUpperCase() + priority.slice(1)} priority</option>`).join("")}</select>
      <span class="toolbar-spacer"></span><span style="color:#a0a3b2;font-size:9px">${tasks.length} tasks</span>
      <div class="view-toggle"><button class="${filters.view === "board" ? "active" : ""}" data-view="board">Board</button><button class="${filters.view === "list" ? "active" : ""}" data-view="list">List</button></div>
    </div>
    ${filters.view === "board" ? `<section class="board" aria-label="Task board">${columns.map((column) => {
      const columnTasks = tasks.filter((task) => task.status === column.id);
      return `<div class="board-column" data-status="${column.id}"><div class="column-heading"><i class="column-indicator ${column.tone}"></i>${column.label}<span class="column-count">${columnTasks.length}</span><button class="column-add" data-action="new-task" data-status="${column.id}" aria-label="Add ${column.label} task">＋</button></div>${columnTasks.length ? columnTasks.map((task) => taskCard(task, state)).join("") : `<div class="empty-state">Drop a task here</div>`}</div>`;
    }).join("")}</section>` : `<div class="list-shell"><table class="task-table"><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due date</th></tr></thead><tbody>${tasks.length ? tasks.map((task) => taskRow(task, state)).join("") : `<tr><td colspan="6"><div class="empty-state">No tasks match your filters.</div></td></tr>`}</tbody></table></div>`}
  </main>`;
}

function alternatePage(state) {
  const label = filters.page[0].toUpperCase() + filters.page.slice(1);
  return `<main class="content"><div class="page-heading"><div><div class="eyebrow">STUDIO NORTH / WORKSPACE</div><h1>${escapeHtml(label)}</h1><p class="subtitle">${filters.page === "roadmap" ? "A clear view of project delivery and what's coming up." : "A snapshot of delivery, team workload, and project health."}</p></div><div class="heading-actions"><button class="button button-primary" data-action="new-task">＋ &nbsp;New task</button></div></div>
    ${metrics(state)}
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">${filters.page === "roadmap" ? "Project timeline" : "All workspace tasks"}</h2><p class="panel-subtitle">${state.tasks.length} tasks across ${state.projects.length} projects</p></div><button class="text-button" data-page="board">Open task board &nbsp;→</button></div>
      <div class="list-shell" style="border:0;border-radius:0"><table class="task-table"><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due date</th></tr></thead><tbody>${[...state.tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((task) => taskRow(task, state)).join("")}</tbody></table></div>
    </section>
  </main>`;
}

function detailPanel(state) {
  const task = state.tasks.find((item) => item.id === selectedTaskId);
  if (!task) return "";
  const project = projectFor(state, task.projectId);
  return `<aside class="detail-panel" aria-label="Task details">
    <div class="detail-top"><span class="eyebrow" style="margin:0">TASK DETAILS</span><div class="detail-actions"><button class="icon-button" data-action="delete-task" aria-label="Delete task">⌫</button><button class="icon-button" data-action="close-detail" aria-label="Close details">×</button></div></div>
    <span class="status-pill status-${escapeHtml(task.status)}">${escapeHtml(statusLabel(task.status))}</span>
    <h2>${escapeHtml(task.title)}</h2><p class="detail-description">${escapeHtml(task.description || "No description yet.")}</p>
    <div class="detail-meta">
      <div class="detail-row"><span>Assignee</span><span class="detail-value">${initialsAvatar(task.initials)}${escapeHtml(task.assignee)}</span></div>
      <div class="detail-row"><span>Project</span><span class="detail-value"><i class="project-dot" style="background:${escapeHtml(project.color)}"></i>${escapeHtml(project.name)}</span></div>
      <div class="detail-row"><span>Due date</span><span class="detail-value">${escapeHtml(formatDate(task.dueDate))}</span></div>
      <div class="detail-row"><span>Priority</span><span class="detail-value"><span class="priority-pill ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span></span></div>
      <div class="detail-row"><span>Status</span><span class="detail-value"><select class="filter-select" id="detail-status" data-task-id="${escapeHtml(task.id)}">${columns.map((column) => `<option value="${column.id}" ${task.status === column.id ? "selected" : ""}>${column.label}</option>`).join("")}</select></span></div>
    </div>
    <div class="detail-tags"><p class="nav-label">Labels</p><div class="task-tags">${task.tags.map((tag) => `<span class="task-tag">${escapeHtml(tag)}</span>`).join("") || `<span class="task-tag">No labels</span>`}</div></div>
  </aside>`;
}

function render() {
  const state = store.getState();
  const page = filters.page === "overview" ? overview(state) : filters.page === "board" ? boardPage(state) : alternatePage(state);
  app.innerHTML = `<div class="app-shell">${sidebar(state)}<div class="main-area">${header()}${page}</div>${detailPanel(state)}</div>`;
  bindEvents();
}

function showToast(message) {
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = `<span class="toast-mark">✓</span>${escapeHtml(message)}`;
  document.body.append(toast);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.remove(), 2600);
}

function showTaskForm(defaultStatus = "todo") {
  const state = store.getState();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
    <div class="modal-header"><div><h2 id="task-modal-title">Create a new task</h2><p>Add a little more momentum to the team.</p></div><button class="modal-close" data-action="close-modal" aria-label="Close">×</button></div>
    <form class="task-form" id="task-form">
      <div class="form-field"><label for="task-title">Task name</label><input id="task-title" name="title" maxlength="120" placeholder="e.g. Prepare launch checklist" required autofocus></div>
      <div class="form-field"><label for="task-description">Description</label><textarea id="task-description" name="description" maxlength="1000" placeholder="What needs to get done?"></textarea></div>
      <div class="form-row"><div class="form-field"><label for="task-project">Project</label><select id="task-project" name="projectId">${state.projects.map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}</option>`).join("")}</select></div><div class="form-field"><label for="task-status">Status</label><select id="task-status" name="status">${columns.map((column) => `<option value="${column.id}" ${defaultStatus === column.id ? "selected" : ""}>${column.label}</option>`).join("")}</select></div></div>
      <div class="form-row"><div class="form-field"><label for="task-priority">Priority</label><select id="task-priority" name="priority"><option value="medium">Medium</option><option value="high">High</option><option value="low">Low</option></select></div><div class="form-field"><label for="task-assignee">Assignee</label><select id="task-assignee" name="assignee"><option value="Maya Chen">Maya Chen</option><option value="Jordan Lee">Jordan Lee</option><option value="Avery Patel">Avery Patel</option><option value="Sam Rivera">Sam Rivera</option><option value="Noah Kim">Noah Kim</option></select></div></div>
      <div class="form-field"><label for="task-due">Due date</label><input id="task-due" name="dueDate" type="date"></div>
      <p class="form-error" id="form-error"></p>
      <div class="form-actions"><button class="button" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Create task</button></div>
    </form>
  </section>`;
  document.body.append(backdrop);
  backdrop.querySelector("#task-title").focus();
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop || event.target.closest('[data-action="close-modal"]')) backdrop.remove();
  });
  backdrop.querySelector("#task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const assignee = formData.get("assignee");
    const nameParts = String(assignee).split(" ");
    try {
      const task = store.addTask({
        title: formData.get("title"),
        description: formData.get("description"),
        projectId: formData.get("projectId"),
        status: formData.get("status"),
        priority: formData.get("priority"),
        assignee,
        initials: nameParts.map((part) => part[0]).join(""),
        dueDate: formData.get("dueDate"),
      });
      backdrop.remove();
      filters.page = "board";
      selectedTaskId = task.id;
      render();
      showToast("Task created successfully");
    } catch (error) {
      const errorElement = backdrop.querySelector("#form-error");
      errorElement.textContent = error.message;
      errorElement.classList.add("visible");
    }
  });
}

function bindEvents() {
  app.querySelectorAll("[data-page]").forEach((button) => button.addEventListener("click", () => {
    filters.page = button.dataset.page;
    selectedTaskId = null;
    render();
  }));
  app.querySelectorAll("[data-action='new-task']").forEach((button) => button.addEventListener("click", () => showTaskForm(button.dataset.status ?? "todo")));
  app.querySelectorAll("[data-task-id]").forEach((element) => {
    element.addEventListener("click", (event) => {
      if (event.target.closest("button")) return;
      selectedTaskId = element.dataset.taskId;
      render();
    });
  });
  app.querySelectorAll("[data-project]").forEach((button) => button.addEventListener("click", () => {
    filters.page = "board";
    filters.projectId = button.dataset.project;
    render();
  }));
  app.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
    filters.view = button.dataset.view;
    render();
  }));
  app.querySelector("#task-search")?.addEventListener("input", (event) => {
    filters.search = event.target.value;
    const position = event.target.selectionStart;
    render();
    const input = app.querySelector("#task-search");
    input.focus();
    input.setSelectionRange(position, position);
  });
  app.querySelector("#project-filter")?.addEventListener("change", (event) => {
    filters.projectId = event.target.value;
    render();
  });
  app.querySelector("#priority-filter")?.addEventListener("change", (event) => {
    filters.priority = event.target.value;
    render();
  });
  app.querySelector("#detail-status")?.addEventListener("change", (event) => {
    try {
      store.updateTask(event.target.dataset.taskId, { status: event.target.value });
      showToast("Task status updated");
    } catch (error) {
      showToast(error.message);
    }
  });
  app.querySelector("[data-action='close-detail']")?.addEventListener("click", () => {
    selectedTaskId = null;
    render();
  });
  app.querySelector("[data-action='delete-task']")?.addEventListener("click", () => {
    if (!selectedTaskId || !window.confirm("Delete this task? This can't be undone.")) return;
    try {
      store.deleteTask(selectedTaskId);
      selectedTaskId = null;
      render();
      showToast("Task deleted");
    } catch (error) {
      showToast(error.message);
    }
  });
  app.querySelector("[data-action='menu']")?.addEventListener("click", () => app.querySelector("#sidebar").classList.toggle("open"));
  app.querySelector("[data-action='search']")?.addEventListener("click", () => {
    filters.page = "board";
    render();
    app.querySelector("#task-search")?.focus();
  });
  app.querySelector("[data-action='share']")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Workspace link copied");
    } catch {
      showToast("Copying the workspace link isn't available in this browser");
    }
  });
  app.querySelector("[data-action='export']")?.addEventListener("click", () => {
    const state = store.getState();
    const headers = ["Task", "Project", "Status", "Priority", "Assignee", "Due date"];
    const lines = state.tasks.map((task) => [task.title, projectFor(state, task.projectId).name, statusLabel(task.status), task.priority, task.assignee, task.dueDate].map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","));
    const blob = new Blob([[headers.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "project-pulse-tasks.csv";
    link.click();
    URL.revokeObjectURL(link.href);
    showToast("Task list exported");
  });
  app.querySelectorAll(".task-card").forEach((card) => {
    card.addEventListener("dragstart", () => { draggedTaskId = card.dataset.taskId; });
    card.addEventListener("dragend", () => { draggedTaskId = null; });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectedTaskId = card.dataset.taskId;
        render();
      }
    });
  });
  app.querySelectorAll(".board-column").forEach((column) => {
    column.addEventListener("dragover", (event) => { event.preventDefault(); column.classList.add("drag-over"); });
    column.addEventListener("dragleave", () => column.classList.remove("drag-over"));
    column.addEventListener("drop", (event) => {
      event.preventDefault();
      column.classList.remove("drag-over");
      if (!draggedTaskId) return;
      try {
        store.updateTask(draggedTaskId, { status: column.dataset.status });
        showToast("Task moved");
      } catch (error) {
        showToast(error.message);
      }
      draggedTaskId = null;
    });
  });
}

store.subscribe(render);
render();
