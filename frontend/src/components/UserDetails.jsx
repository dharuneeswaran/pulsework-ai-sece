import { useEffect, useState } from "react";
import api from "../api";
import { Link, useParams } from "react-router-dom";

const API_URL = "/user";

const UserDetails = () => {
  const { userId } = useParams();
  const [request, setRequest] = useState({
    userId: null,
    user: null,
    error: "",
  });

  useEffect(() => {
    let isCurrentRequest = true;

    api
      .get(`${API_URL}/${userId}`)
      .then(({ data }) => {
        if (isCurrentRequest) {
          setRequest({ userId, user: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequest({
            userId,
            user: null,
            error:
              requestError.response?.data?.message ??
              "Unable to load user details.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [userId]);

  const isCurrentUser = request.userId === userId;
  const user = isCurrentUser ? request.user : null;
  const error = isCurrentUser ? request.error : "";
  const loading = !isCurrentUser;

  return (
    <main className="mx-auto max-w-4xl px-8 py-8 max-sm:px-4">
      <Link
        to="/user"
        className="mb-6 inline-flex rounded-md text-sm font-medium text-[#8f252b] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
      >
        Back to users
      </Link>

      {loading ? (
        <p className="mt-5 text-sm text-zinc-600">Loading user...</p>
      ) : error ? (
        <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : user ? (
        <article className="mt-5 rounded-[10px] border-2 border-[#e5d4ad] bg-white p-6 sm:p-8">
          <h1 className="mb-5 text-2xl font-semibold text-[#812329]">
            {user.username}
          </h1>
          <dl className="grid gap-5 border-t border-[#eadfc7] pt-5">
            <div>
              <dt className="mb-1 text-sm font-semibold text-[#812329]">User ID</dt>
              <dd className="text-sm text-[#51463a]">{user.id}</dd>
            </div>
            <div>
              <dt className="mb-1 text-sm font-semibold text-[#812329]">Email</dt>
              <dd className="text-sm text-[#51463a]">{user.email}</dd>
            </div>
            <div>
              <dt className="mb-1 text-sm font-semibold text-[#812329]">Phone number</dt>
              <dd className="text-sm text-[#51463a]">{user.phonenumber}</dd>
            </div>
          </dl>
        </article>
      ) : (
        <p className="mt-5 text-sm text-zinc-600">User not found.</p>
      )}
    </main>
  );
};

export default UserDetails;
