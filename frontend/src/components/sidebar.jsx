import { NavLink } from 'react-router-dom'

const Sidebar = () => {
  const links = [
    { name: 'My tasks', path: '/tasks', icon: '◫' },
    { name: 'Create task', path: '/tasks/new', icon: '+' },
    { name: 'Analytics', path: '/analytics', icon: '⌁' },
    { name: 'Settings', path: '/settings', icon: '⚙' },
    { name: 'Admin panel', path: '/admin', icon: '◆' }
  ]

  return (
    <aside className="hidden md:block w-[220px] shrink-0 border-r border-slate-200/70 bg-white/60 px-4 py-6 backdrop-blur-lg">
      <p className="px-3 mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</p>
      <div className="flex flex-col gap-1.5">
        {links.map(link => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === '/tasks'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${
                isActive
                  ? 'bg-[#8f252b] text-white shadow-md shadow-[#eadfc7]'
                  : 'text-slate-600 hover:bg-[#fff8e9] hover:text-[#812329]'
              }`
            }
          >
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#f5e8c9] text-base text-[#846019]">{link.icon}</span>
            {link.name}
          </NavLink>
        ))}
      </div>
    </aside>
  )
}

export default Sidebar