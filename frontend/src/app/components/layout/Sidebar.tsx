import { Link, useLocation } from "react-router";
import {
  LayoutDashboard,
  FilePlus,
  Combine,
  Scissors,
  Archive,
  RefreshCw,
  Lock,
  Unlock,
  Move,
  RotateCw,
  Droplet,
  X,
  Image,
} from "lucide-react";

const tools = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Create PDF", path: "/tools/create", icon: FilePlus },
  { name: "Image to PDF", path: "/tools/image-to-pdf", icon: Image },
  { name: "Merge PDF", path: "/tools/merge", icon: Combine },
  { name: "Split PDF", path: "/tools/split", icon: Scissors },
  { name: "Compress PDF", path: "/tools/compress", icon: Archive },
  { name: "Convert PDF", path: "/tools/convert", icon: RefreshCw },
  { name: "Lock PDF", path: "/tools/lock", icon: Lock },
  { name: "Unlock PDF", path: "/tools/unlock", icon: Unlock },
  { name: "Rearrange Pages", path: "/tools/rearrange", icon: Move },
  { name: "Rotate PDF", path: "/tools/rotate", icon: RotateCw },
  { name: "Add Watermark", path: "/tools/watermark", icon: Droplet },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-16 bottom-0 w-64 bg-white border-r border-gray-200 overflow-y-auto z-30
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0`}
      >
        {/* Mobile close button */}
        <div className="flex items-center justify-end p-3 lg:hidden">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="p-4 pt-0 lg:pt-4">
          <nav className="space-y-1">
            {tools.map((tool) => {
              const Icon = tool.icon;
              const isActive = location.pathname === tool.path;

              return (
                <Link
                  key={tool.path}
                  to={tool.path}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md"
                      : "text-gray-700 hover:bg-gray-100"
                    }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{tool.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
