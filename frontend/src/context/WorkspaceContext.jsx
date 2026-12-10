import { useCallback, useEffect, useMemo, useState } from "react";
import { socket as sharedSocket } from "../socket.js";
import { createWorkspace as createWorkspaceRequest, getUserWorkspaces, getWorkspace } from "../services/workspaceService.js";
import { WorkspaceContext } from "./workspaceContextValue.js";

const ACTIVE_WORKSPACE_STORAGE_KEY = "activeWorkspaceId";

function getWorkspaceId(workspace) {
  return workspace?._id ?? workspace?.id ?? "";
}

export function WorkspaceProvider({ children }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const socket = sharedSocket;
  const [socketStatus, setSocketStatus] = useState("offline");

  useEffect(() => {
    const onConnect = () => setSocketStatus("connected");
    const onDisconnect = () => setSocketStatus("offline");
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onDisconnect);
    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [socket]);

  const applyWorkspaces = useCallback((nextWorkspaces) => {
    const storedWorkspaceId = window.localStorage.getItem(ACTIVE_WORKSPACE_STORAGE_KEY);
    const selectedWorkspace =
      nextWorkspaces.find((workspace) => getWorkspaceId(workspace) === storedWorkspaceId) ??
      nextWorkspaces[0] ??
      null;

    setWorkspaces(nextWorkspaces);
    setActiveWorkspace(selectedWorkspace);
    setError("");

    if (selectedWorkspace) {
      window.localStorage.setItem(ACTIVE_WORKSPACE_STORAGE_KEY, getWorkspaceId(selectedWorkspace));
    } else {
      window.localStorage.removeItem(ACTIVE_WORKSPACE_STORAGE_KEY);
    }
  }, []);

  const loadWorkspaces = useCallback(async () => {
    try {
      const nextWorkspaces = await getUserWorkspaces();
      applyWorkspaces(nextWorkspaces);
    } catch (requestError) {
      if (!window.localStorage.getItem("token")) {
        setWorkspaces([]);
        setActiveWorkspace(null);
        window.localStorage.removeItem(ACTIVE_WORKSPACE_STORAGE_KEY);
      }
      setError(requestError.message || "Unable to load workspaces.");
    } finally {
      setLoading(false);
    }
  }, [applyWorkspaces]);

  const refreshWorkspaces = useCallback(async () => {
    setLoading(true);
    await loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    let isCurrent = true;

    getUserWorkspaces()
      .then((nextWorkspaces) => {
        if (isCurrent) {
          applyWorkspaces(nextWorkspaces);
        }
      })
      .catch((requestError) => {
        if (!isCurrent) {
          return;
        }

        if (!window.localStorage.getItem("token")) {
          setWorkspaces([]);
          setActiveWorkspace(null);
          window.localStorage.removeItem(ACTIVE_WORKSPACE_STORAGE_KEY);
        }
        setError(requestError.message || "Unable to load workspaces.");
      })
      .finally(() => {
        if (isCurrent) {
          setLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [applyWorkspaces]);

  useEffect(() => {
    const workspaceId = getWorkspaceId(activeWorkspace);
    if (!socket || !workspaceId) return undefined;

    const joinWorkspace = () => socket.emit("workspace:join", { workspaceId });
    const leaveWorkspace = () => socket.emit("workspace:leave", { workspaceId });
    if (socket.connected) joinWorkspace();
    socket.on("connect", joinWorkspace);
    return () => {
      socket.off("connect", joinWorkspace);
      leaveWorkspace();
    };
  }, [socket, activeWorkspace]);

  const switchWorkspace = useCallback(
    async (workspaceId) => {
      setError("");
      try {
        let selectedWorkspace = workspaces.find(
          (workspace) => getWorkspaceId(workspace) === workspaceId,
        );

        if (!selectedWorkspace) {
          selectedWorkspace = await getWorkspace(workspaceId);
          setWorkspaces((currentWorkspaces) => [...currentWorkspaces, selectedWorkspace]);
        }

        setActiveWorkspace(selectedWorkspace);
        window.localStorage.setItem(
          ACTIVE_WORKSPACE_STORAGE_KEY,
          getWorkspaceId(selectedWorkspace),
        );
        return selectedWorkspace;
      } catch (requestError) {
        setError(requestError.message || "Unable to switch workspaces.");
        throw requestError;
      }
    },
    [workspaces],
  );

  const createWorkspace = useCallback(async (name) => {
    setError("");
    try {
      const workspace = await createWorkspaceRequest(name);
      setWorkspaces((currentWorkspaces) => [
        ...currentWorkspaces.filter(
          (currentWorkspace) => getWorkspaceId(currentWorkspace) !== getWorkspaceId(workspace),
        ),
        workspace,
      ]);
      setActiveWorkspace(workspace);
      window.localStorage.setItem(ACTIVE_WORKSPACE_STORAGE_KEY, getWorkspaceId(workspace));
      return workspace;
    } catch (requestError) {
      setError(requestError.message || "Unable to create the workspace.");
      throw requestError;
    }
  }, []);

  const value = useMemo(
    () => ({
      workspaces,
      activeWorkspace,
      loading,
      error,
      socket,
      socketStatus,
      refreshWorkspaces,
      switchWorkspace,
      createWorkspace,
    }),
    [workspaces, activeWorkspace, loading, error, socket, socketStatus, refreshWorkspaces, switchWorkspace, createWorkspace],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
