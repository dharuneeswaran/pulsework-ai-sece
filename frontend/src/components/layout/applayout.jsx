import { NavLink, Outlet } from "react-router";
import Navbar from "../components/Navbar.jsx";

const AppLayout = () => {
  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
      isActive
        ? "bg-[#8f252b] text-white"
        : "text-[#51463a] hover:bg-[#f5e8c9]"
    }`;

  return (
    <div className="min-h-[100dvh] bg-[#fffdf8]">
      <Navbar />
      <div className="flex min-h-[calc(100dvh-84px)] max-md:flex-col">
        <aside className="w-[220px] shrink-0 border-r border-[#eadfc7] bg-[#fff8e9] p-5 max-md:w-full max-md:border-b max-md:border-r-0 max-md:p-3">
          <nav aria-label="Main navigation" className="flex flex-col gap-3 max-md:flex-row">
            <NavLink to="/tasks" className={navLinkClass}>
              Tasks
            </NavLink>
            <NavLink to="/user" className={navLinkClass}>
              Users
            </NavLink>
          </nav>
        </aside>
        <div className="min-w-0 flex-1 overflow-x-hidden">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AppLayout;