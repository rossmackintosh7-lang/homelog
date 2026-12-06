const state = { view: "overview", inspections: [], properties: [] };
const $ = (s) => document.querySelector(s),
  list = $("#inspectionList"),
  modal = $("#comparisonModal");
const toast = (message) => {
  let n = $("#toast");
  if (!n) {
    n = document.createElement("div");
    n.id = "toast";
    n.className = "toast";
    document.body.append(n);
  }
  n.textContent = message;
  n.classList.add("show");
  clearTimeout(n.timer);
  n.timer = setTimeout(() => n.classList.remove("show"), 2600);
};
function renderInspections() {
  if (!list) return;
  list.innerHTML = state.inspections.length
    ? state.inspections
        .map(
          (x, i) =>
            `<article class="inspection" data-index="${i}" tabindex="0"><span class="inspection-thumb"></span><div class="inspection-info"><b>${x.address}</b><small>${x.detail} · ${x.person}</small></div><div class="inspection-meta"><small>Live record</small><span class="status ${x.tone}">● ${x.status}</span></div></article>`,
        )
        .join("")
    : '<div class="empty-panel"><strong>No inspections yet</strong><p>Create an inspection after adding a property.</p></div>';
}
function openComparison(address = "14 Elm Row") {
  modal.hidden = false;
  $("#modalTitle").textContent = `${address} · Move-in / move-out`;
  $("#closeModal").focus();
}
function closeComparison() {
  modal.hidden = true;
}
function propertyRows() {
  return state.properties
    .map(
      (p, i) =>
        `<tr><td><div class="property"><span class="property-thumb thumb-${["one", "two", "three"][i % 3]}"></span><span><b>${p[0]}</b><small>${p[1]}</small></span></div></td><td><span class="status ${p[3]}">● ${p[2]}</span></td><td>${p[4]}</td><td><span class="open-item">${p[5]}</span></td><td><button class="row-button" data-action="compare" data-address="${p[0]}">View dossier <span>→</span></button></td></tr>`,
    )
    .join("");
}
function addInspection() {
  const address = window.prompt(
    "Which property is this inspection for?",
    "10 Willow Street",
  );
  if (!address) return;
  state.inspections.unshift({
    address,
    detail: "New inspection · Draft",
    person: "You",
    status: "Draft",
    tone: "waiting",
  });
  state.view === "overview" ? renderInspections() : renderView("inspections");
  toast(`Inspection created for ${address}`);
}
const views = {
  properties: `<div class="view-hero"><div><p class="eyebrow">Portfolio</p><h1>Properties</h1><p class="subhead">Every property dossier, ready when you need it.</p></div><button class="primary-button" data-action="add-property">＋ Add property</button></div><div class="panel dossier-panel"><div class="panel-head"><div><h2>All properties</h2><p>3 sample dossiers in this workspace.</p></div><div class="search-box">⌕ <input aria-label="Search properties" id="viewSearch" placeholder="Search by address"></div></div><div class="table-wrap"><table><thead><tr><th>PROPERTY</th><th>STATUS</th><th>LAST INSPECTION</th><th>OPEN ITEMS</th><th></th></tr></thead><tbody>${propertyRows()}</tbody></table></div></div>`,
  inspections: `<div class="view-hero"><div><p class="eyebrow">Workflow</p><h1>Inspections</h1><p class="subhead">Plan, run and share property inspections.</p></div><button class="primary-button" data-action="new-inspection">＋ New inspection</button></div><div class="panel dossier-panel"><div class="panel-head"><div><h2>Inspection queue</h2><p>All scheduled and active inspections.</p></div></div><div class="inspection-list" id="viewInspectionList"></div></div>`,
  repairs: `<div class="view-hero"><div><p class="eyebrow">Maintenance</p><h1>Repair tasks</h1><p class="subhead">Keep small issues from becoming handover blockers.</p></div><button class="primary-button" data-action="add-task">＋ Add repair task</button></div><div class="panel dossier-panel"><div class="panel-head"><div><h2>Open tasks</h2><p>5 tasks across 3 properties.</p></div></div><div class="task-list"><div class="task-row"><span class="task-priority high">High</span><div><b>Boiler pressure dropping</b><small>8 Larch Avenue · Assigned to Alex King</small></div><span class="status progress">● Open</span></div><div class="task-row"><span class="task-priority medium">Medium</span><div><b>Kitchen cupboard hinge</b><small>22 Meadow Lane · Unassigned</small></div><span class="status waiting">● Pending</span></div><div class="task-row"><span class="task-priority low">Low</span><div><b>Scuffed hallway wall</b><small>4 Park View · Assigned to Jamie Shaw</small></div><span class="status complete">● Scheduled</span></div></div></div>`,
  reports: `<div class="view-hero"><div><p class="eyebrow">Evidence</p><h1>Reports</h1><p class="subhead">Fixed, shareable records for every handover.</p></div><button class="primary-button" data-action="generate-report">＋ Generate report</button></div><div class="report-grid"><div class="report-card"><span class="report-icon">▤</span><b>Handover report</b><small>14 Elm Row · signed 05 Dec 2026</small><button data-action="download-report">Download PDF</button></div><div class="report-card"><span class="report-icon">▧</span><b>Portfolio summary</b><small>November 2026 · 24 properties</small><button data-action="download-report">Download PDF</button></div></div>`,
  contacts: `<div class="view-hero"><div><p class="eyebrow">People</p><h1>Contacts</h1><p class="subhead">Tenants, owners and contractors in one place.</p></div><button class="primary-button" data-action="add-contact">＋ Add contact</button></div><div class="panel dossier-panel"><div class="contact-list"><div class="contact-row"><span class="contact-avatar">JS</span><div><b>Jordan Smith</b><small>Tenant · 8 Larch Avenue</small></div><button data-action="email">Email</button></div><div class="contact-row"><span class="contact-avatar orange">AK</span><div><b>Alex King</b><small>Contractor · Boiler & Co.</small></div><button data-action="email">Email</button></div><div class="contact-row"><span class="contact-avatar purple">RM</span><div><b>Ross Mackintosh</b><small>Workspace administrator</small></div><button data-action="email">Email</button></div></div></div>`,
  settings: `<div class="view-hero"><div><p class="eyebrow">Workspace</p><h1>Settings</h1><p class="subhead">Configure how your team documents property condition.</p></div></div><div class="settings-grid"><div class="panel setting-card"><b>Workspace details</b><small>Harbour Homes</small><label>Workspace name<input value="Harbour Homes"></label><button class="primary-button" data-action="save-settings">Save changes</button></div><div class="panel setting-card"><b>Notifications</b><small>Choose what reaches your inbox.</small><label class="check-label"><input type="checkbox" checked> Inspection reminders</label><label class="check-label"><input type="checkbox" checked> Repair task updates</label><label class="check-label"><input type="checkbox"> Weekly portfolio digest</label></div></div>`,
};
function bindDynamicActions() {
  document
    .querySelectorAll('[data-action="compare"]')
    .forEach((b) =>
      b.addEventListener("click", () => openComparison(b.dataset.address)),
    );
  document
    .querySelectorAll('[data-action="new-inspection"]')
    .forEach((b) => b.addEventListener("click", addInspection));
  [
    "add-property",
    "add-task",
    "generate-report",
    "download-report",
    "add-contact",
    "email",
    "save-settings",
  ].forEach((a) =>
    document
      .querySelectorAll(`[data-action="${a}"]`)
      .forEach((b) =>
        b.addEventListener("click", () =>
          toast(
            a === "save-settings"
              ? "Workspace settings saved."
              : a === "download-report"
                ? "Sample PDF download prepared."
                : `${a.replaceAll("-", " ")} action opened.`,
          ),
        ),
      ),
  );
  const s = $("#viewSearch");
  if (s)
    s.addEventListener("input", () =>
      document
        .querySelectorAll("tbody tr")
        .forEach(
          (r) =>
            (r.hidden = !r.textContent
              .toLowerCase()
              .includes(s.value.toLowerCase())),
        ),
    );
}
function renderView(view) {
  state.view = view;
  document
    .querySelectorAll(".nav-item")
    .forEach((i) => i.classList.toggle("active", i.dataset.view === view));
  $("#breadcrumbCurrent").textContent = view[0].toUpperCase() + view.slice(1);
  $(".page-wrap").innerHTML =
    `<div class="view-shell">${views[view]}</div><footer>© 2026 HomeLog <span>·</span> Built for better handovers</footer>`;
  if (view === "inspections") {
    $("#viewInspectionList").innerHTML = state.inspections
      .map(
        (x, i) =>
          `<article class="inspection" data-index="${i}" tabindex="0"><span class="inspection-thumb"></span><div class="inspection-info"><b>${x.address}</b><small>${x.detail} · ${x.person}</small></div><div class="inspection-meta"><span class="status ${x.tone}">● ${x.status}</span></div></article>`,
      )
      .join("");
  }
  bindDynamicActions();
}
document
  .querySelectorAll(".nav-item")
  .forEach((i) =>
    i.addEventListener("click", () =>
      i.dataset.view === "overview"
        ? window.location.reload()
        : renderView(i.dataset.view),
    ),
  );
list.addEventListener("click", (e) => {
  const c = e.target.closest(".inspection");
  if (c) {
    document
      .querySelectorAll(".inspection")
      .forEach((i) => i.classList.remove("selected"));
    c.classList.add("selected");
    toast(
      `Opened inspection for ${state.inspections[c.dataset.index].address}`,
    );
  }
});
$("#newInspection").addEventListener("click", addInspection);
document
  .querySelectorAll('[data-action="compare"]')
  .forEach((b) =>
    b.addEventListener("click", () =>
      openComparison(
        b.closest("tr")?.querySelector(".property b")?.textContent ||
          "14 Elm Row",
      ),
    ),
  );
$("#closeModal").addEventListener("click", closeComparison);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeComparison();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeComparison();
});
$("#startComparison").addEventListener("click", () => {
  closeComparison();
  toast("Move-out inspection created as a draft.");
});
$("#globalSearch").addEventListener("click", () => {
  const q = window.prompt("Search your workspace", "");
  if (q) toast(`Searching for “${q}”`);
});
$("#notifications").addEventListener("click", () =>
  toast("You have 3 recent updates."),
);
document
  .querySelectorAll("[data-footer]")
  .forEach((b) =>
    b.addEventListener("click", () =>
      toast(
        b.dataset.footer === "support"
          ? "Help centre opened."
          : "Privacy settings opened.",
      ),
    ),
  );
renderInspections();
bindDynamicActions();
const moduleCopy = {
  agreement: [
    "Tenancy agreement",
    "14 Elm Row · AST agreement",
    "Review the draft, capture signatures from landlord and renter, then keep the signed PDF in the property dossier.",
    "Open agreement",
  ],
  reference: [
    "Reference check",
    "Jordan Smith · 8 Larch Avenue",
    "Record employer, previous landlord and affordability answers with a clear audit trail.",
    "Start reference check",
  ],
  upload: [
    "Documents and images",
    "Secure evidence vault",
    "Upload tenancy agreements, identity documents, deposit certificates, room photos and inspection evidence.",
    "Choose files",
  ],
  field: [
    "Agent inspection",
    "Pre-rental condition report",
    "Take room-by-room photos, add meter readings and log condition before the renter moves in.",
    "Start inspection",
  ],
  issue: [
    "Log an issue",
    "Renter maintenance request",
    "Tell the agent what happened, add photos and track the repair from reported to resolved.",
    "Report issue",
  ],
  messages: [
    "Messages",
    "Harbour Homes team",
    "Keep the conversation with the agent attached to the property and tenancy record.",
    "Message agent",
  ],
};
document.querySelectorAll("[data-module]").forEach((card) =>
  card.addEventListener("click", () => {
    const [title, context, copy, action] = moduleCopy[card.dataset.module];
    const body =
      card.dataset.module === "upload"
        ? `<input id="moduleFileInput" type="file" multiple accept="image/*,.pdf,.doc,.docx" style="display:block;margin:16px 0"><p class="modal-copy">Accepted: images, PDF and Word documents. Files are attached to the active property dossier.</p>`
        : card.dataset.module === "issue"
          ? `<label class="module-field">Issue title<input placeholder="e.g. Leak under kitchen sink"></label><label class="module-field">What happened?<textarea placeholder="Describe the issue"></textarea></label><input id="moduleFileInput" type="file" accept="image/*" style="display:block;margin:16px 0">`
          : card.dataset.module === "messages"
            ? `<textarea class="message-box" placeholder="Write a message to your agent"></textarea>`
            : `<div class="module-detail"><span class="status progress">● Draft</span><p>${copy}</p><label class="module-field">${card.dataset.module === "reference" ? "Reference notes" : "Property / tenancy"}<input placeholder="${context}"></label></div>`;
    $("#modalTitle").textContent = title;
    $(".modal-copy").textContent = context;
    document.querySelector(".comparison-cards").innerHTML = body;
    $("#startComparison").textContent = action;
    modal.hidden = false;
    $("#startComparison").onclick = () => {
      const input = $("#moduleFileInput");
      if (input && input.files.length)
        toast(`${input.files.length} file(s) attached to ${context}`);
      else toast(`${title} opened for ${context}`);
      closeComparison();
    };
    $("#closeModal").focus();
  }),
);
$("#roleSwitcher").addEventListener("change", (e) => {
  const role = e.target.value;
  const agent = role === "agent";
  $("#portalTitle").textContent = agent
    ? "Agent operations"
    : role === "renter"
      ? "Renter portal"
      : "Company administration";
  $("#portalDescription").textContent = agent
    ? "Capture evidence, manage tenancy paperwork and keep renters informed."
    : role === "renter"
      ? "View signed documents, message your agent and report issues from one place."
      : "Manage employees, access levels, properties and company-wide records.";
  toast(`${role[0].toUpperCase() + role.slice(1)} view active`);
});
window.homeLogApi = {
  health: () => fetch("/api/health").then((r) => r.json()),
  properties: () => fetch("/api/properties").then((r) => r.json()),
  createProperty: (body) =>
    fetch("/api/properties", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.json()),
  inspections: () => fetch("/api/inspections").then((r) => r.json()),
  reportIssue: (body) =>
    fetch("/api/issues", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.json()),
  sendMessage: (body) =>
    fetch("/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.json()),
  uploadFile: (file, key) =>
    fetch(`/api/files?key=${encodeURIComponent(key)}`, {
      method: "PUT",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    }).then((r) => r.json()),
  registerDocument: (body) =>
    fetch("/api/documents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.json()),
  inviteAgent: (body) =>
    fetch("/api/invitations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.json()),
  team: () => fetch("/api/team").then((r) => r.json()),
  setupMfa: () =>
    fetch("/api/auth/mfa/setup", { method: "POST" }).then((r) => r.json()),
  enableMfa: (code) =>
    fetch("/api/auth/mfa/enable", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code }),
    }).then((r) => r.json()),
};
homeLogApi
  .health()
  .then((result) => {
    if (result.ok) document.body.dataset.backend = "connected";
  })
  .catch(() => toast("Backend connection unavailable"));
document.querySelectorAll('[data-action="add-property"]').forEach((button) =>
  button.addEventListener("click", async () => {
    const address = window.prompt("Property address");
    if (!address) return;
    const details = window.prompt("Property details (optional)", "");
    const result = await homeLogApi.createProperty({ address, details });
    if (result.property) {
      toast(`Added ${address}`);
      await loadWorkspace();
    } else toast(result.error || "Could not add property");
  }),
);
document.addEventListener("click", async (event) => {
  const button = event.target.closest('[data-action="add-property"]');
  if (!button) return;
  const address = window.prompt("Property address");
  if (!address) return;
  const details = window.prompt("Property details (optional)", "");
  const result = await homeLogApi.createProperty({ address, details });
  if (result.property) {
    toast(`Added ${address}`);
    await loadWorkspace();
  } else toast(result.error || "Could not add property");
});
async function loadWorkspace() {
  try {
    const [p, i] = await Promise.all([
      homeLogApi.properties(),
      homeLogApi.inspections(),
    ]);
    state.properties = (p.properties || []).map((x) => [
      x.address,
      x.details,
      x.status,
      x.status === "Complete"
        ? "complete"
        : x.status === "In progress"
          ? "progress"
          : "waiting",
      x.last_inspection,
      `${x.open_items} item${x.open_items === 1 ? "" : "s"}`,
    ]);
    state.inspections = (i.inspections || []).map((x) => ({
      address: x.address,
      detail: `${x.kind} · ${x.scheduled_for}`,
      person: x.agent_name,
      status: x.status,
      tone:
        x.status === "In progress"
          ? "progress"
          : x.status === "Ready to start"
            ? "complete"
            : "waiting",
    }));
    const pc = $("#propertyCount"),
      ic = $("#inspectionCount");
    if (pc) pc.textContent = state.properties.length;
    if (ic)
      ic.textContent = state.inspections.filter(
        (x) => x.status === "In progress",
      ).length;
    renderInspections();
    const body = $("#propertyTableBody");
    if (body)
      body.innerHTML = state.properties.length
        ? propertyRows()
        : '<tr><td colspan="5" class="empty-state">No properties yet. Use “New inspection” or add a property to begin.</td></tr>';
  } catch (error) {
    toast("Could not load workspace data");
  }
}
loadWorkspace();
async function requireSession() {
  const result = await fetch("/api/auth/me")
    .then((r) => r.json())
    .catch(() => ({ user: null }));
  if (result.user) return;
  const gate = document.createElement("div");
  gate.className = "auth-gate";
  gate.innerHTML =
    '<form class="auth-card" id="authForm"><div class="brand auth-brand"><span class="brand-mark">⌂</span><span>Home<span>Log</span></span></div><p class="eyebrow">Secure workspace</p><h1>Sign in to HomeLog</h1><p class="auth-copy">Your properties, tenancies and renter records stay behind your account.</p><label>Email<input type="email" name="email" required></label><label>Password<input type="password" name="password" required></label><label>Authenticator code <span class="muted">(if enabled)</span><input inputmode="numeric" pattern="[0-9]{6}" name="code" autocomplete="one-time-code"></label><button class="primary-button" type="submit">Sign in</button><button class="auth-secondary" type="button" id="showRegister">Create company workspace</button><p class="auth-error" id="authError"></p></form>';
  document.body.append(gate);
  let register = false;
  gate.querySelector("#showRegister").onclick = () => {
    register = true;
    gate.querySelector("h1").textContent = "Create your HomeLog workspace";
    gate.querySelector("button[type=submit]").textContent = "Create workspace";
    gate.querySelector("#showRegister").remove();
  };
  gate.querySelector("#authForm").onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (register) {
      data.name = prompt("Your name");
      data.workspace = prompt("Company name") || "HomeLog workspace";
    }
    const response = await fetch(
      register ? "/api/auth/register" : "/api/auth/login",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      },
    );
    if (response.ok) location.reload();
    else
      gate.querySelector("#authError").textContent =
        (await response.json()).error || "Unable to sign in";
  };
}
requireSession();
