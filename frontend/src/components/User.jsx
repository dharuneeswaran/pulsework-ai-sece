import { useEffect, useState } from "react";
import api from "../api";
import { Link } from "react-router-dom";
import UserForm from "./UserForm";

const API_URL = "/user";

const User = () => {
  const [users, setUsers] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(API_URL)
      .then(({ data }) => setUsers(data))
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ??
            "Unable to load users. Check that the API server is running."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const closeForm = () => {
    setEditingUser(null);
    setIsFormOpen(false);
  };

  const handleSave = (formData) => {
    setError("");

    if (editingUser) {
      return api
        .put(`${API_URL}/${editingUser.id}`, formData)
        .then(({ data }) => {
          const updatedUser = data.Updateduser;

          setUsers((currentUsers) =>
            currentUsers.map((user) =>
              user.id === updatedUser.id ? updatedUser : user
            )
          );

          closeForm();
        })
        .catch((requestError) => {
          setError(
            requestError.response?.data?.message ?? "Unable to save the user."
          );
        });
    }

    return api
      .post(API_URL, formData)
      .then(({ data }) => {
        setUsers(data);
        closeForm();
      })
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ?? "Unable to save the user."
        );
      });
  };

  const handleDelete = (user) => {
    if (!window.confirm(`Delete "${user.username}"?`)) return;

    setError("");

    return api
      .delete(`${API_URL}/${user.id}`)
      .then(({ data }) => {
        setUsers(data.users);

        if (editingUser?.id === user.id) {
          closeForm();
        }
      })
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ?? "Unable to delete the user."
        );
      });
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-zinc-900">Users</h1>

        {!isFormOpen && (
          <button
            type="button"
            onClick={() => {
              setEditingUser(null);
              setIsFormOpen(true);
            }}
            className="rounded-lg bg-[#8f252b] px-4 py-2 text-sm font-medium text-white hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
          >
            Add user
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {isFormOpen && (
        <UserForm
          key={editingUser?.id ?? "new"}
          user={editingUser}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {loading ? (
        <p className="text-sm text-zinc-600">Loading users...</p>
      ) : users.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {users.map((user) => (
            <article
              key={user.id}
              className="rounded-xl border border-[#eadfc7] bg-white p-5 shadow-sm"
            >
              <h2 className="mb-3 text-lg font-semibold text-zinc-900">
                {user.username}
              </h2>

              <p className="mb-2 text-sm text-zinc-600">
                Email: {user.email}
              </p>

              <p className="mb-5 text-sm text-zinc-600">
                Phone: {user.phonenumber}
              </p>

              <div className="flex gap-2">
                <Link
                  to={`/user/${user.id}`}
                  className="rounded-lg bg-[#8f252b] px-3 py-2 text-sm font-medium text-white hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
                >
                  View details
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(user);
                    setIsFormOpen(true);
                  }}
                  className="rounded-lg border border-[#dfd2ba] px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-[#fff8e9]"
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(user)}
                  className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !error && <p className="text-sm text-zinc-600">No users yet.</p>
      )}
    </main>
  );
};

export default User;