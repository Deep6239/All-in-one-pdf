import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

export default function Layout() {
  const location = useLocation();
  const isLandingPage = location.pathname === "/";
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Auto-close sidebar on route change (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleToggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const handleCloseSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {!isLandingPage && <Navbar onToggleSidebar={handleToggleSidebar} />}
      <div className="flex">
        {!isLandingPage && (
          <Sidebar isOpen={sidebarOpen} onClose={handleCloseSidebar} />
        )}
        <main className={`flex-1 ${!isLandingPage ? "lg:ml-64" : ""}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
