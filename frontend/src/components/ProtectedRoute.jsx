import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

const ProtectedRoute = () => {
  const [hasToken, setHasToken] = useState(() =>
    Boolean(localStorage.getItem("token"))
  );

  useEffect(() => {
    const checkToken = () => setHasToken(Boolean(localStorage.getItem("token")));

    window.addEventListener("storage", checkToken);
    window.addEventListener("focus", checkToken);
    document.addEventListener("visibilitychange", checkToken);

    return () => {
      window.removeEventListener("storage", checkToken);
      window.removeEventListener("focus", checkToken);
      document.removeEventListener("visibilitychange", checkToken);
    };
  }, []);

  return hasToken ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;