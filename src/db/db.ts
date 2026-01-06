import * as SQLite from "expo-sqlite";

export type Priority = "low" | "medium" | "high";
export type Status = "pending" | "completed";

export type Task = {
  id: number;
  title: string;
  description: string;
  dueDate: string | null;
  priority: Priority;
  status: Status;
  createdAt: string;
  updatedAt: string;
  notificationId: string | null;
};

// ✅ NEW API: strongly typed and no transaction callbacks
const db = SQLite.openDatabaseSync("tasks.db");

function nowISO() {
  return new Date().toISOString();
}

export async function initDb() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      dueDate TEXT,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      notificationId TEXT
    );
  `);
}

export async function createTask(input: {
  title: string;
  description?: string;
  dueDate?: string | null;
  priority: Priority;
  status: Status;
  notificationId?: string | null;
}) {
  const n = nowISO();
  const stmt = db.prepareSync(
    `INSERT INTO tasks (title, description, dueDate, priority, status, createdAt, updatedAt, notificationId)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?);`
  );

  try {
    const res = stmt.executeSync([
      input.title.trim(),
      (input.description ?? "").trim(),
      input.dueDate ?? null,
      input.priority,
      input.status,
      n,
      n,
      input.notificationId ?? null,
    ]);
    return Number(res.lastInsertRowId);
  } finally {
    stmt.finalizeSync();
  }
}

export async function getTasks(): Promise<Task[]> {
  const rows = db.getAllSync<Task>(
    `SELECT * FROM tasks ORDER BY status ASC, dueDate ASC, updatedAt DESC;`
  );
  return rows ?? [];
}

export async function getTaskById(id: number): Promise<Task | null> {
  const row = db.getFirstSync<Task>(`SELECT * FROM tasks WHERE id = ?;`, [id]);
  return row ?? null;
}

export async function updateTask(
  id: number,
  updates: {
    title: string;
    description: string;
    dueDate: string | null;
    priority: Priority;
    status: Status;
    notificationId: string | null;
  }
) {
  const stmt = db.prepareSync(
    `UPDATE tasks
     SET title = ?, description = ?, dueDate = ?, priority = ?, status = ?, updatedAt = ?, notificationId = ?
     WHERE id = ?;`
  );

  try {
    stmt.executeSync([
      updates.title.trim(),
      (updates.description ?? "").trim(),
      updates.dueDate ?? null,
      updates.priority,
      updates.status,
      nowISO(),
      updates.notificationId ?? null,
      id,
    ]);
  } finally {
    stmt.finalizeSync();
  }
}

export async function deleteTask(id: number) {
  const stmt = db.prepareSync(`DELETE FROM tasks WHERE id = ?;`);
  try {
    stmt.executeSync([id]);
  } finally {
    stmt.finalizeSync();
  }
}

export async function deleteAllTasks() {
  db.execSync(`DELETE FROM tasks;`);
}

export async function getStats() {
  const total = db.getFirstSync<{ c: number }>(`SELECT COUNT(*) as c FROM tasks;`)?.c ?? 0;
  const completed =
    db.getFirstSync<{ c: number }>(`SELECT COUNT(*) as c FROM tasks WHERE status='completed';`)?.c ?? 0;
  const pending =
    db.getFirstSync<{ c: number }>(`SELECT COUNT(*) as c FROM tasks WHERE status!='completed';`)?.c ?? 0;

  return { total, completed, pending };
}

// ✅ Optional: export default object to avoid Metro named export weirdness
const DB = {
  initDb,
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  deleteAllTasks,
  getStats,
};

export default DB;
