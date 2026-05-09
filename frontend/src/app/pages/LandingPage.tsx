import { Link } from "react-router";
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
  ArrowRight,
  Shield,
  Zap,
  Cloud,
  Image
} from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";

const features = [
  { icon: FilePlus, name: "Create PDF", description: "Create PDFs from scratch", color: "from-blue-500 to-cyan-500", path: "/tools/create" },
  { icon: Image, name: "Image to PDF", description: "Convert images to PDF", color: "from-green-500 to-teal-500", path: "/tools/image-to-pdf" },
  { icon: Combine, name: "Merge PDF", description: "Combine multiple PDFs", color: "from-purple-500 to-pink-500", path: "/tools/merge" },
  { icon: Scissors, name: "Split PDF", description: "Extract pages from PDF", color: "from-green-500 to-emerald-500", path: "/tools/split" },
  { icon: Archive, name: "Compress PDF", description: "Reduce file size", color: "from-orange-500 to-red-500", path: "/tools/compress" },
  { icon: RefreshCw, name: "Convert PDF", description: "Convert to/from PDF", color: "from-indigo-500 to-blue-500", path: "/tools/convert" },
  { icon: Lock, name: "Lock PDF", description: "Add password protection", color: "from-red-500 to-pink-500", path: "/tools/lock" },
  { icon: Unlock, name: "Unlock PDF", description: "Remove password", color: "from-yellow-500 to-orange-500", path: "/tools/unlock" },
  { icon: Move, name: "Rearrange", description: "Reorder PDF pages", color: "from-teal-500 to-cyan-500", path: "/tools/rearrange" },
  { icon: RotateCw, name: "Rotate PDF", description: "Rotate pages", color: "from-violet-500 to-purple-500", path: "/tools/rotate" },
  { icon: Droplet, name: "Watermark", description: "Add watermarks", color: "from-cyan-500 to-blue-500", path: "/tools/watermark" },
];

const benefits = [
  { icon: Shield, title: "Secure & Private", description: "Your files are processed securely and deleted after processing" },
  { icon: Zap, title: "Fast Processing", description: "Lightning-fast PDF operations with optimized algorithms" },
  { icon: Cloud, title: "Cloud Based", description: "Access your tools from anywhere, no installation required" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <nav className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-gray-200 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold">PM</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">PDF Master</span>
          </div>
          <Link to="/dashboard">
            <Button variant="primary">Get Started</Button>
          </Link>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-6xl font-bold text-gray-900 mb-6">
            All-in-One PDF Tools
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Merge, split, compress, convert, and edit your PDF files with ease.
            Professional tools, simple interface.
          </p>
          <Link to="/dashboard">
            <Button variant="primary" size="lg">
              Start for Free
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      <section className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-12">
            Powerful PDF Tools
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link key={feature.name} to={feature.path}>
                  <Card hover>
                    <div className="flex flex-col items-center text-center gap-3">
                      <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center`}>
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-gray-900">{feature.name}</h3>
                      <p className="text-sm text-gray-600">{feature.description}</p>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-12">
            Why Choose PDF Master?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <Card key={benefit.title}>
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">{benefit.title}</h3>
                    <p className="text-gray-600">{benefit.description}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="bg-white border-t border-gray-200 py-12 px-6">
        <div className="max-w-7xl mx-auto text-center text-gray-600">
          <p>© 2026 PDF Master. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
