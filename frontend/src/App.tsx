import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Dashboard from "./pages/Dashboard";
import Deviations from "./pages/Deviations";
import WarehouseDetail from "./pages/WarehouseDetail";
import TransportRequests from "./pages/TransportRequests";
import RequestCard from "./pages/RequestCard";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/deviations" element={<Deviations />} />
          <Route path="/warehouses/:id" element={<WarehouseDetail />} />
          <Route path="/requests" element={<TransportRequests />} />
          <Route path="/requests/:id" element={<RequestCard />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
