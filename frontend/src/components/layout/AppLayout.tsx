// frontend/src/components/layout/AppLayout.tsx
import { Outlet, useSearchParams } from "react-router-dom";
import Sidebar from "./Sidebar";
import RequestOverlay from "../overlay/RequestOverlay";

export default function AppLayout() {
  const [params, setParams] = useSearchParams();
  const overlayId = params.get("request");

  function closeOverlay() {
    const next = new URLSearchParams(params);
    next.delete("request");
    setParams(next, { replace: true });
  }

  return (
    <div className="flex h-screen bg-surface">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
      {overlayId && <RequestOverlay id={overlayId} onClose={closeOverlay} />}
    </div>
  );
}
