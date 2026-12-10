import axios from "axios";

const apiBaseUrl = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

const workspaceApi = axios.create({
  baseURL: `${apiBaseUrl}/workspace`,
});

workspaceApi.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("token");

  if (!token) {
    return Promise.reject(new Error("You must be signed in to access workspaces."));
  }

  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Workspace request failed.";
}

function normalizeWorkspace(data) {
  const workspace = data?.workspace ?? data;
  if (!workspace || typeof workspace !== "object" || !(workspace._id || workspace.id)) {
    throw new Error("The server returned an invalid workspace.");
  }
  return workspace;
}

export async function createWorkspace(name) {
  const trimmedName = typeof name === "string" ? name.trim() : "";
  if (!trimmedName) {
    throw new Error("Enter a workspace name.");
  }

  try {
    const { data } = await workspaceApi.post("/add", { name: trimmedName });
    return normalizeWorkspace(data);
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error });
  }
}

export async function registerWorkspaceAccount({ name, email, password }) {
  try {
    const { data } = await axios.post(`${apiBaseUrl}/auth/register`, {
      name: name.trim(),
      email: email.trim(),
      password,
    });
    return data.user;
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error });
  }
}

export async function addWorkspaceMember(workspaceId, email) {
  if (typeof workspaceId !== "string" || !workspaceId.trim()) {
    throw new Error("A workspace ID is required.");
  }

  try {
    const { data } = await workspaceApi.post(
      `/addUser/${encodeURIComponent(workspaceId)}`,
      { email: email.trim() },
    );
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error });
  }
}

export async function getUserWorkspaces() {
  try {
    const { data } = await workspaceApi.get("/");
    const workspaces = Array.isArray(data) ? data : data?.workspaces;

    if (!Array.isArray(workspaces)) {
      throw new Error("The server returned an invalid workspace list.");
    }

    return workspaces.map(normalizeWorkspace);
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error });
  }
}

export async function getWorkspace(workspaceId) {
  if (typeof workspaceId !== "string" || !workspaceId.trim()) {
    throw new Error("A workspace ID is required.");
  }

  try {
    const { data } = await workspaceApi.get(`/${encodeURIComponent(workspaceId)}`);
    return {
      ...normalizeWorkspace(data),
      members: Array.isArray(data?.members) ? data.members : [],
      canManageMembers: data?.canManageMembers === true,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error });
  }
}
