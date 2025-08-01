import { ChevronDown, Settings } from "lucide-react";
import { Logo } from "./Logo";

interface SiteNavProps {
  showAdmin?: boolean;
}

export function SiteNav({ showAdmin = true }: SiteNavProps) {
  return (
    <div className="relative w-full bg-white border-b border-zinc-200">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Left Part */}
        <div className="flex items-center gap-6">
          <Logo />
          
          {/* Navigation Menu */}
          <div className="flex gap-1">
            <button className="flex items-center px-4 py-2 min-h-10 rounded-md hover:bg-gray-50 transition-colors">
              <div className="flex items-center px-1">
                <span className="text-sm font-medium text-zinc-950">Pathogens</span>
              </div>
              <ChevronDown className="w-3 h-3 ml-1" />
            </button>
            
            <button className="flex items-center px-4 py-2 min-h-10 rounded-md hover:bg-gray-50 transition-colors">
              <div className="flex items-center px-1">
                <span className="text-sm font-medium text-zinc-950">Projects</span>
              </div>
              <ChevronDown className="w-3 h-3 ml-1" />
            </button>
          </div>
        </div>

        {/* Right Part */}
        <div className="flex items-center gap-2">
          {showAdmin && (
            <button className="relative w-8 h-8 rounded-full bg-neutral-50 border border-zinc-200 flex items-center justify-center hover:bg-gray-100 transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          )}
          
          {/* Avatar */}
          <div className="relative w-8 h-8 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center">
            <span className="text-sm text-zinc-500">CN</span>
          </div>
        </div>
      </div>
    </div>
  );
}
