import { createBrowserRouter } from "react-router";
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import ToolPage from "./pages/ToolPage";
import NotFound from "./pages/NotFound";
import Layout from "./components/layout/Layout";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: LandingPage },
      { path: "dashboard", Component: Dashboard },
      { path: "tools/:toolName", Component: ToolPage },
      { path: "*", Component: NotFound },
    ],
  },
]);
