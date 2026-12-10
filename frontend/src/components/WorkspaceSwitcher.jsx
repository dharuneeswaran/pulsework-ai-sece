import { useState } from "react";
import { useWorkspace } from "../context/useWorkspace.jsx";
import {
  addWorkspaceMember,
  registerWorkspaceAccount,
} from "../services/workspaceService.js";
import "./WorkspaceSwitcher.css";

function getWorkspaceId(workspace) {
  return workspace?._id ?? workspace?.id ?? "";
}

export default function WorkspaceSwitcher() {
  const {
    workspaces,
    activeWorkspace,
    loading,
    error,
    switchWorkspace,
    createWorkspace,
  } = useWorkspace();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberPassword, setMemberPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingWorkspace, setPendingWorkspace] = useState(null);
  const [registeredMemberEmail, setRegisteredMemberEmail] = useState("");

  async function handleWorkspaceChange(event) {
    try {
      await switchWorkspace(event.target.value);
    } catch {
      // The context exposes the request error to the user.
    }
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      const workspace = pendingWorkspace ?? await createWorkspace(workspaceName);
      if (!pendingWorkspace) {
        setPendingWorkspace(workspace);
      }

      const normalizedEmail = memberEmail.trim().toLowerCase();
      if (registeredMemberEmail !== normalizedEmail) {
        await registerWorkspaceAccount({
          name: memberName,
          email: normalizedEmail,
          password: memberPassword,
        });
        setRegisteredMemberEmail(normalizedEmail);
      }
      await addWorkspaceMember(getWorkspaceId(workspace), normalizedEmail);

      setWorkspaceName("");
      setMemberName("");
      setMemberEmail("");
      setMemberPassword("");
      setPendingWorkspace(null);
      setRegisteredMemberEmail("");
      setIsCreateOpen(false);
    } catch (submitError) {
      setFormError(submitError.message || "Unable to create the workspace.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="workspace-switcher" aria-label="Workspace selection">
      <label className="workspace-switcher__label" htmlFor="workspace-select">
        Workspace
      </label>
      <div className="workspace-switcher__controls">
        <select
          id="workspace-select"
          className="workspace-switcher__select"
          value={getWorkspaceId(activeWorkspace)}
          onChange={handleWorkspaceChange}
          disabled={loading || workspaces.length === 0}
          aria-label="Select workspace"
        >
          {workspaces.length === 0 ? (
            <option value="">{loading ? "Loading workspaces..." : "No workspaces yet"}</option>
          ) : (
            workspaces.map((workspace) => (
              <option key={getWorkspaceId(workspace)} value={getWorkspaceId(workspace)}>
                {workspace.name}
              </option>
            ))
          )}
        </select>
        <button
          className="workspace-switcher__create-button"
          type="button"
          onClick={() => {
            setFormError("");
            setIsCreateOpen(true);
          }}
        >
          Create workspace
        </button>
      </div>

      {error && <p className="workspace-switcher__error" role="alert">{error}</p>}

      {isCreateOpen && (
        <div
          className="workspace-switcher__backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSubmitting) {
              setIsCreateOpen(false);
            }
          }}
        >
          <section
            className="workspace-switcher__dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-workspace-title"
          >
            <div className="workspace-switcher__dialog-header">
              <h2 id="create-workspace-title">Create a workspace</h2>
              <button
                className="workspace-switcher__close"
                type="button"
                aria-label="Close dialog"
                onClick={() => setIsCreateOpen(false)}
                disabled={isSubmitting}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <label className="workspace-switcher__label" htmlFor="new-workspace-name">
                Workspace name
              </label>
              <input
                id="new-workspace-name"
                className="workspace-switcher__input"
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                maxLength={100}
                autoFocus
                required
                disabled={Boolean(pendingWorkspace)}
              />
              <label className="workspace-switcher__label" htmlFor="new-member-name">
                New member name
              </label>
              <input
                id="new-member-name"
                className="workspace-switcher__input"
                value={memberName}
                onChange={(event) => setMemberName(event.target.value)}
                autoComplete="name"
                required
              />
              <label className="workspace-switcher__label" htmlFor="new-member-email">
                New member email
              </label>
              <input
                id="new-member-email"
                className="workspace-switcher__input"
                type="email"
                value={memberEmail}
                onChange={(event) => {
                  setMemberEmail(event.target.value);
                  setRegisteredMemberEmail("");
                }}
                autoComplete="email"
                required
              />
              <label className="workspace-switcher__label" htmlFor="new-member-password">
                New member password
              </label>
              <input
                id="new-member-password"
                className="workspace-switcher__input"
                type="password"
                value={memberPassword}
                onChange={(event) => setMemberPassword(event.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />
              <p className="workspace-switcher__hint">
                The password is securely hashed by the server. The new member will sign in with these credentials.
              </p>
              {formError && <p className="workspace-switcher__error" role="alert">{formError}</p>}
              <div className="workspace-switcher__dialog-actions">
                <button
                  className="workspace-switcher__cancel-button"
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  className="workspace-switcher__create-button"
                  type="submit"
                  disabled={
                    isSubmitting ||
                    (!pendingWorkspace && !workspaceName.trim()) ||
                    !memberName.trim() ||
                    !memberEmail.trim() ||
                    memberPassword.length < 8
                  }
                >
                  {isSubmitting ? "Setting up..." : pendingWorkspace ? "Add member" : "Create and add member"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
