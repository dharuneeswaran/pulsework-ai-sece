import { useEffect, useState } from "react";
import api from "../api";
import { Link } from "react-router-dom";
import TaskForm from "./TaskForm";
import { useWorkspace } from "../context/useWorkspace.jsx";

const API_URL = "/tasks";
const getTaskId = (task) => task?._id ?? task?.id;


const Tasks = () => {
  const { activeWorkspace, socket, switchWorkspace } = useWorkspace();
  const activeWorkspaceId = activeWorkspace?._id ?? activeWorkspace?.id ?? "";
  const [taskRequest, setTaskRequest] = useState({
    workspaceId: null,
    tasks: [],
    error: "",
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  useEffect(() => {
    let isCurrentRequest = true;
    api
      .get(API_URL, {
        ...(activeWorkspaceId ? { params: { workspaceId: activeWorkspaceId } } : {}),
      })
      .then(({ data }) => {
        if (isCurrentRequest) {
          setTaskRequest({ workspaceId: activeWorkspaceId, tasks: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setTaskRequest({
            workspaceId: activeWorkspaceId,
            tasks: [],
            error:
              requestError.response?.data?.message ??
              "Unable to load tasks. Check that the API server is running.",
          });
        }
      })
    return () => {
      isCurrentRequest = false;
    };
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (!socket || !activeWorkspaceId) return undefined;
    const refreshTasks = () => {
      api.get(API_URL, { params: { workspaceId: activeWorkspaceId } })
        .then(({ data }) => setTaskRequest({ workspaceId: activeWorkspaceId, tasks: data, error: "" }))
        .catch(() => {});
    };
    socket.on("workspace:task", refreshTasks);
    return () => socket.off("workspace:task", refreshTasks);
  }, [socket, activeWorkspaceId]);

  const hasCurrentRequest = taskRequest.workspaceId === activeWorkspaceId;
  const tasks = hasCurrentRequest ? taskRequest.tasks : [];
  const error = hasCurrentRequest ? taskRequest.error : "";
  const loading = !hasCurrentRequest;
  const updateTasks = (updater) => {
    setTaskRequest((currentRequest) =>
      currentRequest.workspaceId === activeWorkspaceId
        ? { ...currentRequest, tasks: updater(currentRequest.tasks) }
        : currentRequest,
    );
  };

  const closeForm = () => {
    setEditingTask(null);
    setIsFormOpen(false);
  };

  const handleSave = (formData) => {
    const { attachments, ...taskFields } = formData;
    const destinationWorkspaceId = taskFields.workspaceId;
    const payload = new FormData();
    Object.entries(taskFields).forEach(([key, value]) => {
      payload.append(key, value);
    });
    attachments.forEach((file) => payload.append("attachments", file));

    const saveRequest = editingTask
      ? api
          .put(
          `${API_URL}/${getTaskId(editingTask)}`,
          payload
          )
          .then(({ data }) => {
            const updatedTask = data.task;
            if (destinationWorkspaceId === activeWorkspaceId) {
              updateTasks((currentTasks) => currentTasks.map((task) =>
                getTaskId(task) === getTaskId(updatedTask) ? updatedTask : task
              ));
            } else {
              updateTasks((currentTasks) => currentTasks.filter((task) =>
                getTaskId(task) !== getTaskId(updatedTask)
              ));
            }
          })
      : api.post(API_URL, payload).then(({ data }) => {
          if (destinationWorkspaceId === activeWorkspaceId) {
            updateTasks((currentTasks) => [...currentTasks, data]);
          }
        });

    return saveRequest
      .then(async () => {
        closeForm();
        if (destinationWorkspaceId && destinationWorkspaceId !== activeWorkspaceId) {
          await switchWorkspace(destinationWorkspaceId);
        }
      })
      .catch((requestError) => {
        setTaskRequest((currentRequest) =>
          currentRequest.workspaceId === activeWorkspaceId
            ? {
                ...currentRequest,
                error: requestError.response?.data?.message ?? "Unable to save the task.",
              }
            : currentRequest,
        );
      });
  };

  const handleDelete = (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    return api
      .delete(`${API_URL}/${getTaskId(task)}`)
      .then(({ data }) => {
        updateTasks((currentTasks) =>
          currentTasks.filter(
            (currentTask) => getTaskId(currentTask) !== getTaskId(task)
          )
        );

        if (getTaskId(editingTask) === getTaskId(task)) {
          closeForm();
        }
        if (data.cleanupWarning) {
          setTaskRequest((currentRequest) =>
            currentRequest.workspaceId === activeWorkspaceId
              ? { ...currentRequest, error: data.cleanupWarning }
              : currentRequest,
          );
        }
      })
      .catch((requestError) => {
        setTaskRequest((currentRequest) =>
          currentRequest.workspaceId === activeWorkspaceId
            ? {
                ...currentRequest,
                error: requestError.response?.data?.message ?? "Unable to delete the task.",
              }
            : currentRequest,
        );
      });
  };

  const counts = {
    all: tasks.length,
    todo: tasks.filter((task) => task.status === "todo").length,
    "in-progress": tasks.filter((task) => task.status === "in-progress" || task.status === "Inprogress").length,
    done: tasks.filter((task) => task.status === "done").length,
  };

  const visibleTasks = tasks.filter((task) => {
    const matchesSearch = `${task.title} ${task.description ?? ""} ${task.owner ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
    const matchesStatus = activeFilter === "all" ||
      (activeFilter === "in-progress"
        ? task.status === "in-progress" || task.status === "Inprogress"
        : task.status === activeFilter);
    return matchesSearch && matchesStatus;
  });

  const statusStyles = {
    todo: "bg-[#9a6d19]",
    "in-progress": "bg-[#8f252b]",
    Inprogress: "bg-[#8f252b]",
    done: "bg-emerald-700",
  };

  return (
    <div className="grid min-h-full grid-cols-1 xl:grid-cols-[minmax(0,1fr)_260px]">
      <main className="min-w-0 px-4 py-6 sm:px-7 lg:px-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.15em] text-[#927b54]">Workspace / Overview</p>
            <h1 className="text-2xl font-bold text-[#812329]">Tasks</h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setIsFormOpen((isOpen) => !isOpen);
            }}
            className="rounded-lg bg-[#8f252b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
          >
            {isFormOpen ? "Close form" : "+ New task"}
          </button>
        </div>

        <div className="mb-5 flex flex-wrap gap-3">
          <label className="min-w-[220px] flex-1">
            <span className="sr-only">Search tasks</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tasks, owners..."
              className="w-full rounded-lg border border-[#dfd2ba] bg-white px-4 py-2.5 text-sm shadow-sm focus:border-[#a93438] focus:outline-none focus:ring-2 focus:ring-[#f0dfb8]"
            />
          </label>
        </div>

        <div className="mb-5 flex flex-wrap gap-2" aria-label="Filter tasks by status">
          {[
            ["all", "All"],
            ["todo", "To do"],
            ["in-progress", "Doing"],
            ["done", "Done"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setActiveFilter(value)}
              aria-pressed={activeFilter === value}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                activeFilter === value
                  ? "border-[#8f252b] bg-[#8f252b] text-white"
                  : "border-[#dfd2ba] bg-white text-slate-700 hover:border-[#c99a3b]"
              }`}
            >
              {label} <span className="ml-1 opacity-70">{counts[value]}</span>
            </button>
          ))}
        </div>

        {error && <p role="alert" className="mb-4 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {isFormOpen && (
          <TaskForm
            key={editingTask?._id ?? editingTask?.id ?? "new"}
            task={editingTask}
            onSubmit={handleSave}
            onCancel={closeForm}
          />
        )}

        {loading ? (
          <p className="rounded-xl border border-[#eadfc7] bg-white p-8 text-center text-sm text-slate-600">Loading tasks...</p>
        ) : visibleTasks.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {visibleTasks.map((task) => (
              <article key={getTaskId(task)} className="rounded-xl border border-[#eadfc7] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#d8bd7a] hover:shadow-md">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <Link to={`/tasks/${getTaskId(task)}`} className="font-semibold leading-5 text-[#812329] hover:underline">
                    {task.title}
                  </Link>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize text-white ${statusStyles[task.status] ?? "bg-slate-600"}`}>
                    {(task.status ?? "todo").replace("-", " ")}
                  </span>
                </div>
                <p className="mb-5 min-h-10 text-sm leading-5 text-slate-600">
                  {task.description || "No description provided."}
                </p>
                {task.attachments?.length > 0 && (
                  <p className="mb-4 text-xs font-medium text-[#812329]">
                    {task.attachments.length} attachment{task.attachments.length === 1 ? "" : "s"}
                  </p>
                )}
                <div className="mb-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>{task.owner || "Unassigned"}</span>
                  <span className="rounded-full bg-[#fbf1d8] px-2.5 py-1 font-semibold text-[#846019]">Task</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/tasks/${getTaskId(task)}`}
                    className="rounded-lg bg-[#8f252b] px-3 py-2 text-sm font-medium text-white hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
                  >
                    View details
                  </Link>
                  <button type="button" onClick={() => { setEditingTask(task); setIsFormOpen(true); }} className="rounded-lg border border-[#dfd2ba] px-3 py-2 text-sm font-medium text-slate-700 hover:bg-[#fff8e9]">Edit</button>
                  <button type="button" onClick={() => handleDelete(task)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">Delete</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#dfd2ba] bg-white/70 px-6 py-12 text-center">
            <p className="font-semibold text-slate-700">{query || activeFilter !== "all" ? "No matching tasks" : "Your task board is ready"}</p>
            <p className="mt-1 text-sm text-slate-500">{query || activeFilter !== "all" ? "Try another search or status filter." : "Create a task to get started."}</p>
          </div>
        )}
      </main>

      <aside className="border-t border-[#eadfc7] bg-[#fffaf0] px-5 py-6 xl:border-l xl:border-t-0">
        <h2 className="mb-1 font-bold text-[#812329]">Activity feed</h2>
        <p className="mb-5 text-xs text-slate-500">Recent workspace tasks</p>
        <div className="space-y-4">
          {tasks.slice(0, 6).map((task) => (
            <div key={getTaskId(task)} className="flex gap-3">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-[#c99a3b] ring-4 ring-[#f7edd6]" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-700">{task.title}</p>
                <p className="mt-1 text-xs capitalize text-slate-500">{(task.status ?? "todo").replace("-", " ")}</p>
                <div className="mt-2 h-1.5 w-28 rounded-full bg-[#eadfc7]" />
              </div>
            </div>
          ))}
          {!loading && tasks.length === 0 && <p className="text-sm text-slate-500">No recent activity.</p>}
        </div>
      </aside>
    </div>
  );
};

export default Tasks;
