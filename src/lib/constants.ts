export const APP_NAME = "Callstead";
export const APP_TAGLINE = "AI Sales Call Coach & Summary Agent";

export const PERMISSIONS: { key: string; description: string }[] = [
  { key: "admin.access", description: "Open the staff console" },
  { key: "calls.read", description: "View every call" },
  { key: "calls.write", description: "Edit any call" },
  { key: "calls.delete", description: "Delete any call" },
  { key: "actions.read", description: "View every action item" },
  { key: "actions.write", description: "Edit any action item" },
  { key: "actions.delete", description: "Delete any action item" },
  { key: "tracks.write", description: "Edit talk tracks and their keywords" },
  { key: "users.read", description: "View user accounts" },
  { key: "users.write", description: "Create and edit user accounts" },
  { key: "users.delete", description: "Delete user accounts" },
  { key: "users.roles", description: "Change the role assigned to a user" },
  { key: "roles.write", description: "Create roles and change their permissions" },
  { key: "notifications.write", description: "Send and remove notifications" },
  { key: "audit.read", description: "Read the audit log" },
  { key: "jobs.manage", description: "Enqueue and run background jobs" },
  { key: "settings.write", description: "Change workspace settings" },
  { key: "blog.write", description: "Publish and edit blog posts" },
  { key: "contacts.read", description: "Read contact form messages" },
  { key: "contacts.write", description: "Update and delete contact messages" },
  { key: "testimonials.write", description: "Edit testimonials" },
  { key: "pricing.write", description: "Edit pricing plans" },
  { key: "media.write", description: "Upload and edit media" },
  { key: "export.calls", description: "Export calls as CSV" },
  { key: "export.actions", description: "Export action items as CSV" },
];

export const STAFF_DENIED = ["users.delete", "users.roles", "roles.write"];

export const SYSTEM_ROLE_KEYS = ["ADMIN", "STAFF", "USER"];

export const ACTION_STATUSES = ["open", "done", "blocked"] as const;
export const CONTACT_STATUSES = ["new", "read", "archived"] as const;
export const CONTACT_TOPICS = ["product", "pilot", "security", "press", "other"] as const;
export const THEMES = ["system", "light", "dark"] as const;
export const TIMEZONES = [
  "UTC",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
] as const;

export const REGISTERED_JOB_TYPES = ["CALL_COACH"] as const;

export const ADMIN_ROLE_LOCK = ["admin.access", "roles.write", "users.delete", "users.roles"];
