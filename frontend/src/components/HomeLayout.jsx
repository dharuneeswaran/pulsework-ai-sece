import { NavLink, Outlet } from "react-router-dom";
import NavBar from "./Navbar";

const HomeLayout=()=>{
    return (
        <div className="min-h-screen bg-[#fffdf8]">
            <NavBar/>
            <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-[1600px]">
                <aside className="hidden w-56 shrink-0 border-r border-[#eadfc7] bg-[#fff8e9] p-5 md:block">
                    <p className="mb-4 px-3 text-xs font-bold uppercase tracking-[0.16em] text-[#927b54]">Workspace</p>
                    <nav className="flex flex-col gap-2" aria-label="Workspace navigation">
                        <NavLink to="/home" end className={({ isActive }) => `rounded-lg px-4 py-3 text-sm font-semibold transition ${isActive ? "bg-[#233f61] text-white" : "text-[#51463a] hover:bg-[#f5e8c9]"}`}>Workspaces</NavLink>
                        <NavLink to="/tasks" className={({ isActive }) => `rounded-lg px-4 py-3 text-sm font-semibold transition ${isActive ? "bg-[#8f252b] text-white" : "text-[#51463a] hover:bg-[#f5e8c9]"}`}>Tasks</NavLink>
                        <NavLink to="/user" className={({ isActive }) => `rounded-lg px-4 py-3 text-sm font-semibold transition ${isActive ? "bg-[#8f252b] text-white" : "text-[#51463a] hover:bg-[#f5e8c9]"}`}>Users</NavLink>
                    </nav>
                </aside>
                <div className="min-w-0 flex-1">
                    <Outlet />
                </div>
            </div>
        </div>
    ) 

}

export default HomeLayout;