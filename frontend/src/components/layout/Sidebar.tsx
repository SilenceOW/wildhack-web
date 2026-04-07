// frontend/src/components/layout/Sidebar.tsx
import { NavLink } from "react-router-dom";
import { ChartBar, Truck, ClipboardText } from "@phosphor-icons/react";

const NAV = [
  { to: "/", icon: ChartBar, label: "Дашборд" },
  { to: "/requests", icon: Truck, label: "Заявки" },
];

export default function Sidebar() {
  return (
    <aside className="w-[104px] flex-shrink-0 p-3 flex flex-col gap-1.5">
      <div className="w-20 h-20 bg-surface-container rounded-2xl flex items-center justify-center">
        <span className="w-7 h-7 rounded-full bg-on-surface" aria-label="logo" />
      </div>

      <div className="w-20 h-56 bg-surface-container rounded-2xl flex flex-col items-center justify-center gap-5">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `transition-colors ${isActive ? "text-primary" : "text-on-surface-secondary hover:text-on-surface"}`
            }
            title={item.label}
          >
            <item.icon size={28} weight="duotone" />
          </NavLink>
        ))}
        {/* Третья иконка пока без действия — см. spec Open questions §1 */}
        <span className="text-on-surface-secondary opacity-40" title="(будущая страница)">
          <ClipboardText size={28} weight="duotone" />
        </span>
      </div>
    </aside>
  );
}
