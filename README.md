# Project Pulse

Project Pulse is a responsive project-management workspace for small teams. It brings an at-a-glance dashboard, a drag-and-drop task board, project filters, task details, and team activity into one lightweight app.

## Run locally

Requires Node.js 20 or newer. No package installation is needed.

```sh
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The app saves changes in your browser's local storage.

## Features

- Dashboard with task totals, completion, overdue work, activity, and team workload.
- Kanban and list views with search and project/priority filters.
- Drag tasks between workflow stages, or change status from task details.
- Create and delete tasks, assign teammates, set dates, priorities, and descriptions.
- Export the workspace task list as CSV.
- Responsive layout for desktop and mobile.

## Project structure

- `src/main.js` — UI rendering, navigation, task interactions, and CSV export.
- `src/store.js` — validated task operations, subscriptions, and local persistence.
- `src/data.js` — starter workspace, sample projects, and workflow columns.
- `src/styles.css` — responsive visual system and component styles.
- `tests/store.test.js` — store behavior and persistence tests.

Run the test suite with:

```sh
npm test
```
