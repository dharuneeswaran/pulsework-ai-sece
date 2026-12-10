import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWorkspace } from "./context/useWorkspace.jsx";
import { addWorkspaceMember, getWorkspace } from "./services/workspaceService.js";

const getWorkspaceId = (workspace) => workspace?._id ?? workspace?.id ?? "";

function emitWorkspaceEvent(socket, eventName, payload) {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) {
      reject(new Error("Live connection is unavailable. Reconnect and try again."));
      return;
    }

    socket.timeout(5000).emit(eventName, payload, (timeoutError, response) => {
      if (timeoutError) {
        reject(new Error("Workspace request timed out."));
      } else if (response?.error) {
        reject(new Error(response.error));
      } else {
        resolve(response);
      }
    });
  });
}

const App = () => {
  const {
    workspaces,
    activeWorkspace,
    loading,
    error,
    socket,
    socketStatus,
    switchWorkspace,
    createWorkspace,
    refreshWorkspaces,
  } = useWorkspace();
  const activeWorkspaceId = getWorkspaceId(activeWorkspace);
  const [workspaceDetails, setWorkspaceDetails] = useState(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [pageError, setPageError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [isEditingWorkspace, setIsEditingWorkspace] = useState(false);
  const [editedWorkspaceName, setEditedWorkspaceName] = useState("");
  const [isSavingWorkspace, setIsSavingWorkspace] = useState(false);
  const [isDeletingWorkspace, setIsDeletingWorkspace] = useState(false);

  useEffect(() => {
    if (!activeWorkspaceId) {
      return undefined;
    }

    let isCurrent = true;
    getWorkspace(activeWorkspaceId)
      .then((details) => {
        if (isCurrent) setWorkspaceDetails(details);
      })
      .catch((requestError) => {
        if (isCurrent) setPageError(requestError.message);
      });
    return () => {
      isCurrent = false;
    };
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (!socket || !activeWorkspaceId) return undefined;
    const refreshDetails = () => {
      getWorkspace(activeWorkspaceId).then(setWorkspaceDetails).catch(() => {});
    };
    socket.on("workspace:updated", refreshDetails);
    return () => socket.off("workspace:updated", refreshDetails);
  }, [socket, activeWorkspaceId]);

  async function handleCreateWorkspace(event) {
    event.preventDefault();
    setPageError("");
    setIsCreating(true);
    try {
      await createWorkspace(workspaceName);
      setWorkspaceName("");
    } catch (requestError) {
      setPageError(requestError.message || "Unable to create the workspace.");
    } finally {
      setIsCreating(false);
    }
  }

  async function handleInviteMember(event) {
    event.preventDefault();
    if (!activeWorkspaceId) return;

    setInviteMessage("");
    setIsInviting(true);
    try {
      await addWorkspaceMember(activeWorkspaceId, inviteEmail);
      const details = await getWorkspace(activeWorkspaceId);
      setWorkspaceDetails(details);
      setInviteEmail("");
      setInviteMessage("Member added to workspace.");
    } catch (requestError) {
      setInviteMessage(requestError.message || "Unable to add this member.");
    } finally {
      setIsInviting(false);
    }
  }

  const currentWorkspaceDetails = getWorkspaceId(workspaceDetails) === activeWorkspaceId
    ? workspaceDetails
    : null;
  const members = currentWorkspaceDetails?.members ?? [];
  const ownerId = currentWorkspaceDetails?.userId?._id ?? currentWorkspaceDetails?.userId;

  async function handleSaveWorkspaceName(event) {
    event.preventDefault();
    setPageError("");
    setIsSavingWorkspace(true);
    try {
      await emitWorkspaceEvent(socket, "workspace:edit", {
        workspaceId: activeWorkspaceId,
        name: editedWorkspaceName.trim(),
      });
      await refreshWorkspaces();
      setWorkspaceDetails(await getWorkspace(activeWorkspaceId));
      setIsEditingWorkspace(false);
    } catch (requestError) {
      setPageError(requestError.message || "Unable to rename the workspace.");
    } finally {
      setIsSavingWorkspace(false);
    }
  }

  async function handleDeleteWorkspace() {
    const confirmed = window.confirm(
      `Delete "${activeWorkspace.name}"? Existing tasks will not be deleted, but workspace sharing will end.`,
    );
    if (!confirmed) return;

    setPageError("");
    setIsDeletingWorkspace(true);
    try {
      await emitWorkspaceEvent(socket, "workspace:delete", { workspaceId: activeWorkspaceId });
      await refreshWorkspaces();
      setWorkspaceDetails(null);
      setIsEditingWorkspace(false);
    } catch (requestError) {
      setPageError(requestError.message || "Unable to delete the workspace.");
    } finally {
      setIsDeletingWorkspace(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-150px)] bg-[#f7f9fc] px-4 py-8 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-[1320px]">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-500">PulseWorks / Overview</p>
            <h1 className="text-3xl font-bold text-[#233f61]">Workspaces</h1>
            <p className="mt-2 text-sm text-slate-500">Share tasks with the people in each workspace.</p>
          </div>
          <Link to="/tasks" className="rounded-lg bg-[#233f61] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#172f4d]">
            View workspace tasks
          </Link>
        </header>

        {(error || pageError) && <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError || error}</p>}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(280px,0.82fr)_minmax(0,1.7fr)]">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#233f61]">Your workspaces</h2>
            {loading ? (
              <p className="py-4 text-sm text-slate-500">Loading workspaces...</p>
            ) : workspaces.length ? (
              <ul className="grid gap-2">
                {workspaces.map((workspace) => {
                  const workspaceId = getWorkspaceId(workspace);
                  const selected = workspaceId === activeWorkspaceId;
                  return (
                    <li key={workspaceId}>
                      <button
                        type="button"
                        onClick={() => switchWorkspace(workspaceId).catch(() => {})}
                        aria-current={selected ? "page" : undefined}
                        className={`w-full rounded-lg border px-4 py-3 text-left transition ${selected ? "border-[#607a99] bg-[#e8eef6]" : "border-slate-200 hover:border-slate-400 hover:bg-slate-50"}`}
                      >
                        <span className="block font-semibold text-[#233f61]">{workspace.name}</span>
                        <span className="mt-1 block text-sm text-slate-500">{selected ? "Selected workspace" : "Workspace"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mb-4 text-sm text-slate-500">Create a workspace to start sharing tasks.</p>
            )}

            <form onSubmit={handleCreateWorkspace} className="mt-6 border-t border-slate-200 pt-5">
              <label htmlFor="workspace-name" className="mb-2 block text-sm font-semibold text-slate-700">Create a workspace</label>
              <input
                id="workspace-name"
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                maxLength={100}
                required
                placeholder="Workspace name"
                className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm text-slate-800 outline-none focus:border-[#607a99] focus:ring-2 focus:ring-[#dce6f1]"
              />
              <button type="submit" disabled={isCreating || !workspaceName.trim()} className="w-full rounded-lg bg-[#233f61] px-4 py-3 text-sm font-semibold text-white hover:bg-[#172f4d] disabled:cursor-not-allowed disabled:opacity-60">
                {isCreating ? "Creating..." : "Create workspace"}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-live="polite">
            {activeWorkspace ? (
              <>
                <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-[#233f61]">{activeWorkspace.name}</h2>
                    <p className="mt-1 text-sm text-slate-500">{members.length} {members.length === 1 ? "member" : "members"}</p>
                  </div>
                  <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${socketStatus === "connected" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                    <span className={`h-2 w-2 rounded-full ${socketStatus === "connected" ? "bg-emerald-600" : "bg-slate-400"}`} />
                    Live updates {socketStatus === "connected" ? "on" : "off"}
                  </span>
                </div>
                {currentWorkspaceDetails?.canManageMembers && (
                  <div className="mb-6 flex flex-wrap items-start gap-3 border-b border-slate-200 pb-5">
                    {isEditingWorkspace ? (
                      <form onSubmit={handleSaveWorkspaceName} className="flex min-w-0 flex-1 flex-wrap gap-2">
                        <label className="sr-only" htmlFor="edit-workspace-name">Workspace name</label>
                        <input
                          id="edit-workspace-name"
                          value={editedWorkspaceName}
                          onChange={(event) => setEditedWorkspaceName(event.target.value)}
                          maxLength={100}
                          required
                          autoFocus
                          className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#607a99] focus:ring-2 focus:ring-[#dce6f1]"
                        />
                        <button
                          type="submit"
                          disabled={isSavingWorkspace || !editedWorkspaceName.trim()}
                          className="rounded-lg bg-[#233f61] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172f4d] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isSavingWorkspace ? "Saving..." : "Save name"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingWorkspace(false)}
                          disabled={isSavingWorkspace}
                          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditedWorkspaceName(activeWorkspace.name);
                          setIsEditingWorkspace(true);
                        }}
                        className="rounded-lg border border-[#8092a7] px-4 py-2 text-sm font-semibold text-[#233f61] transition hover:bg-[#f1f5f9]"
                      >
                        Edit name
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleDeleteWorkspace}
                      disabled={isDeletingWorkspace || isSavingWorkspace}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isDeletingWorkspace ? "Deleting..." : "Delete workspace"}
                    </button>
                  </div>
                )}
                <h3 className="mb-3 text-sm font-semibold text-slate-700">Members</h3>
                {members.length ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {members.map((member) => {
                      const memberId = member._id ?? member.id;
                      const memberName = member.name ?? "Workspace member";
                      return (
                        <li key={memberId} className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 px-3 py-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e8eef6] font-semibold text-[#385a7e]">{memberName.charAt(0).toUpperCase()}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-800">{memberName}</span>
                            <span className="block truncate text-xs text-slate-500">{member.email}</span>
                          </span>
                          <span className="text-xs text-slate-500">{String(memberId) === String(ownerId) ? "admin" : "member"}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500">Loading workspace members...</p>
                )}
                {currentWorkspaceDetails?.canManageMembers && (
                    <form onSubmit={handleInviteMember} className="mt-6 border-t border-slate-200 pt-5">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <label className="sr-only" htmlFor="workspace-invite-email">Invite by email address</label>
                        <input
                          id="workspace-invite-email"
                          type="email"
                          value={inviteEmail}
                          onChange={(event) => setInviteEmail(event.target.value)}
                          placeholder="Invite by email address"
                          autoComplete="email"
                          required
                          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-3 text-sm text-slate-800 outline-none focus:border-[#c9a83d] focus:ring-2 focus:ring-[#f5e8b8]"
                        />
                        <button
                          type="submit"
                          disabled={isInviting || !inviteEmail.trim()}
                          className="rounded-lg border border-[#8092a7] px-4 py-3 text-sm font-semibold text-[#233f61] transition hover:bg-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isInviting ? "Adding..." : "Add member"}
                        </button>
                      </div>
                    {inviteMessage && (
                        <p role={inviteMessage === "Member added to workspace." ? "status" : "alert"} className="mt-2 text-sm text-slate-600">
                        {inviteMessage}
                      </p>
                    )}
                  </form>
                )}
                <Link to="/tasks" className="mt-7 inline-flex rounded-lg border border-[#8092a7] px-4 py-3 text-sm font-semibold text-[#233f61] transition hover:bg-[#f1f5f9]">Open shared tasks</Link>
              </>
            ) : (
              <div className="py-12 text-center">
                <h2 className="text-xl font-semibold text-[#233f61]">No workspace selected</h2>
                <p className="mt-2 text-sm text-slate-500">Create a workspace or select one to see its members.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default App