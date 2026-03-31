import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  ChartBar,
  ChartLineUp,
  Warehouse,
  Truck,
  GearSix,
  List,
  X,
} from "@phosphor-icons/react";

const NAV_ITEMS = [
  { to: "/", icon: ChartBar, label: "Дашборд" },
  { to: "/deviations", icon: ChartLineUp, label: "Отклонения" },
  { to: "/warehouses", icon: Warehouse, label: "Склады" },
  { to: "/requests", icon: Truck, label: "Заявки" },
];

export default function Sidebar() {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      className="h-screen flex flex-col flex-shrink-0 transition-all duration-250 ease-out overflow-hidden"
      style={{
        width: expanded ? 220 : 64,
        background: "linear-gradient(180deg, #6B3FA0 0%, #4A2B73 100%)",
      }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-3 px-4 py-4 text-white hover:bg-white/10 transition-colors"
      >
        {expanded ? <X size={22} weight="bold" /> : <List size={22} weight="bold" />}
        {expanded && (
          <span className="text-base font-bold tracking-tight whitespace-nowrap animate-fade-in">
            WildHack
          </span>
        )}
      </button>

      <nav className="flex-1 flex flex-col gap-1 px-2 mt-2">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[10px] transition-colors relative group ${
                expanded ? "px-3 py-2.5" : "px-0 py-2.5 justify-center"
              } ${isActive ? "bg-white/15 text-white" : "text-white/60 hover:text-white hover:bg-white/10"}`
            }
          >
            <item.icon size={22} weight="duotone" />
            {expanded && (
              <span className="text-[13px] font-medium whitespace-nowrap animate-fade-in">
                {item.label}
              </span>
            )}
            {!expanded && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                {item.label}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/15 mx-2 px-0 py-2">
        <button
          className={`flex items-center gap-3 rounded-[10px] text-white/60 hover:text-white hover:bg-white/10 transition-colors w-full ${
            expanded ? "px-3 py-2.5" : "py-2.5 justify-center"
          }`}
        >
          <GearSix size={22} weight="duotone" />
          {expanded && (
            <span className="text-[13px] font-medium whitespace-nowrap animate-fade-in">
              Настройки
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
