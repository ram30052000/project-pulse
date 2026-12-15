const today = new Date();
const dateOffset = (days) => {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

export const initialState = {
  projects: [
    { id: "atlas", name: "Atlas redesign", color: "#635bff" },
    { id: "mobile", name: "Mobile app", color: "#19a889" },
    { id: "growth", name: "Growth experiments", color: "#f29b38" },
  ],
  tasks: [
    { id: "t-01", title: "Finalize onboarding flow", projectId: "mobile", status: "in-progress", priority: "high", assignee: "Maya Chen", initials: "MC", dueDate: dateOffset(1), tags: ["Design", "Mobile"], description: "Polish the first-run experience and align copy with the new activation journey.", createdAt: dateOffset(-5) },
    { id: "t-02", title: "Audit component library", projectId: "atlas", status: "review", priority: "medium", assignee: "Jordan Lee", initials: "JL", dueDate: dateOffset(2), tags: ["Design system"], description: "Document component gaps before the next design-system release.", createdAt: dateOffset(-4) },
    { id: "t-03", title: "Instrument activation events", projectId: "growth", status: "todo", priority: "high", assignee: "Avery Patel", initials: "AP", dueDate: dateOffset(3), tags: ["Analytics"], description: "Add the events needed to measure the new-user activation funnel.", createdAt: dateOffset(-3) },
    { id: "t-04", title: "Build settings screen", projectId: "mobile", status: "in-progress", priority: "medium", assignee: "Sam Rivera", initials: "SR", dueDate: dateOffset(4), tags: ["iOS", "Android"], description: "Ship account preferences, notification controls, and a clear save state.", createdAt: dateOffset(-3) },
    { id: "t-05", title: "Review Q3 research notes", projectId: "atlas", status: "done", priority: "low", assignee: "Maya Chen", initials: "MC", dueDate: dateOffset(-1), tags: ["Research"], description: "Synthesize customer interviews into the redesign opportunity map.", createdAt: dateOffset(-7) },
    { id: "t-06", title: "Create pricing test variants", projectId: "growth", status: "todo", priority: "medium", assignee: "Noah Kim", initials: "NK", dueDate: dateOffset(5), tags: ["Experiment"], description: "Prepare two pricing-page variants and define the success metric.", createdAt: dateOffset(-2) },
    { id: "t-07", title: "Improve empty states", projectId: "atlas", status: "review", priority: "low", assignee: "Jordan Lee", initials: "JL", dueDate: dateOffset(6), tags: ["UX"], description: "Add useful guidance and next steps to the primary empty states.", createdAt: dateOffset(-2) },
    { id: "t-08", title: "Set up release checklist", projectId: "mobile", status: "todo", priority: "high", assignee: "Sam Rivera", initials: "SR", dueDate: dateOffset(7), tags: ["Release"], description: "Create a repeatable checklist for QA, store submission, and rollout.", createdAt: dateOffset(-1) },
    { id: "t-09", title: "Ship dashboard filters", projectId: "atlas", status: "done", priority: "medium", assignee: "Avery Patel", initials: "AP", dueDate: dateOffset(-2), tags: ["Frontend"], description: "Make the overview filters shareable and keep the selected state in the URL.", createdAt: dateOffset(-8) },
    { id: "t-10", title: "Map referral journey", projectId: "growth", status: "in-progress", priority: "low", assignee: "Noah Kim", initials: "NK", dueDate: dateOffset(8), tags: ["Growth"], description: "Map the referral loop and identify the highest-friction handoff.", createdAt: dateOffset(-1) },
    { id: "t-11", title: "Prototype activity timeline", projectId: "atlas", status: "todo", priority: "medium", assignee: "Maya Chen", initials: "MC", dueDate: dateOffset(9), tags: ["Prototype"], description: "Explore a compact timeline for updates that matter to each project.", createdAt: dateOffset(0) },
    { id: "t-12", title: "QA deep links", projectId: "mobile", status: "done", priority: "high", assignee: "Sam Rivera", initials: "SR", dueDate: dateOffset(-3), tags: ["QA"], description: "Verify app links from notifications across supported mobile platforms.", createdAt: dateOffset(-9) },
  ],
  activity: [
    { id: "a-01", text: "Maya completed “Review Q3 research notes”", time: "12 minutes ago", initials: "MC", tone: "purple" },
    { id: "a-02", text: "Jordan moved “Audit component library” to Review", time: "38 minutes ago", initials: "JL", tone: "green" },
    { id: "a-03", text: "Avery created “Instrument activation events”", time: "1 hour ago", initials: "AP", tone: "orange" },
    { id: "a-04", text: "Sam updated the Mobile app release plan", time: "3 hours ago", initials: "SR", tone: "blue" },
  ],
};

export const columns = [
  { id: "todo", label: "To do", tone: "slate" },
  { id: "in-progress", label: "In progress", tone: "blue" },
  { id: "review", label: "In review", tone: "amber" },
  { id: "done", label: "Done", tone: "green" },
];
