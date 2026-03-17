import { Routes, Route } from "react-router-dom";
import Home from "./Landing/Landing";
import LoginPage from "./Login/Login";
import AdminSidebar from "./admin/Admin-sb";
import AdminPage from "./admin/Admin-dashboard";
import ClientDashboard from "./client/client-dash";
import ManagerPage from "./manager/ManagerPage";
import { Toaster } from "@/components/ui/toaster";

export default function App() {
  // Mock data is no longer needed here for routing
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/admin"
          element={
            <div className="flex min-h-screen">
              <AdminSidebar />
              <main className="flex-1">
                <AdminPage />
              </main>
            </div>
          }
        />

        {/* 
          --- START OF FIX ---
          The path is changed from "/client/${user.id}" to "/client/:userId".
          The colon ':' tells the router that this part of the URL is a dynamic parameter.
        */}
        <Route path="/client/:userid" element={<ClientDashboard />} />
        <Route path="/manager/:userid" element={<ManagerPage />} />
        {/* --- END OF FIX --- */}

      </Routes>
      <Toaster />
    </>
  );
}