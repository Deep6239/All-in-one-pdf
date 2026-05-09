import { useNavigate } from "react-router";
import {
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
  TrendingUp,
  FileText,
  Clock,
  Image,
} from "lucide-react";
import Card from "../components/ui/Card";

const tools = [
  { id: "create", icon: FilePlus, name: "Create PDF", description: "Create PDFs from scratch", color: "from-blue-500 to-cyan-500" },
  { id: "image-to-pdf", icon: Image, name: "Image to PDF", description: "Convert images to PDF", color: "from-green-500 to-teal-500" },
  { id: "merge", icon: Combine, name: "Merge PDF", description: "Combine multiple PDFs into one", color: "from-purple-500 to-pink-500" },
  { id: "split", icon: Scissors, name: "Split PDF", description: "Extract pages from your PDF", color: "from-green-500 to-emerald-500" },
  { id: "compress", icon: Archive, name: "Compress PDF", description: "Reduce PDF file size", color: "from-orange-500 to-red-500" },
  { id: "convert", icon: RefreshCw, name: "Convert PDF", description: "PDF to Word, Excel, JPG & more", color: "from-indigo-500 to-blue-500" },
  { id: "lock", icon: Lock, name: "Lock PDF", description: "Add password protection", color: "from-red-500 to-pink-500" },
  { id: "unlock", icon: Unlock, name: "Unlock PDF", description: "Remove password from PDF", color: "from-yellow-500 to-orange-500" },
  { id: "rearrange", icon: Move, name: "Rearrange Pages", description: "Reorder PDF pages easily", color: "from-teal-500 to-cyan-500" },
  { id: "rotate", icon: RotateCw, name: "Rotate PDF", description: "Rotate pages in your PDF", color: "from-violet-500 to-purple-500" },
  { id: "watermark", icon: Droplet, name: "Add Watermark", description: "Add text or image watermarks", color: "from-cyan-500 to-blue-500" },
];

const stats = [
  { icon: FileText, label: "Files Processed", value: "248", color: "from-blue-500 to-cyan-500" },
  { icon: TrendingUp, label: "Success Rate", value: "99.8%", color: "from-green-500 to-emerald-500" },
  { icon: Clock, label: "Avg. Processing", value: "2.3s", color: "from-purple-500 to-pink-500" },
];

export default function Dashboard() {
  const navigate = useNavigate();

  const handleToolClick = (toolId: string) => {
    navigate(`/tools/${toolId}`);
  };

  return (
    <div className="min-h-screen pt-20 px-6 pb-12">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Choose a tool to get started with your PDF</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-lg flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{stat.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="mb-4">
          <h2 className="text-2xl font-bold text-gray-900">All Tools</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Card key={tool.id} hover onClick={() => handleToolClick(tool.id)}>
                <div className="flex flex-col gap-4">
                  <div className={`w-14 h-14 bg-gradient-to-br ${tool.color} rounded-xl flex items-center justify-center`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1">{tool.name}</h3>
                    <p className="text-sm text-gray-600">{tool.description}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
