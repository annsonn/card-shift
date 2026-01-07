import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { Search, RotateCcw } from 'lucide-react';
import { clearCache } from '../services/db';

const Header: React.FC = () => {
  const { searchQuery, setSearchQuery } = useAppStore();

  const handleClearCache = async () => {
    if (confirm('Clear all cached generated images?')) {
      await clearCache();
      alert('Cache cleared.');
      window.location.reload();
    }
  };

  return (
    <header className="h-16 bg-op-panel border-b border-gray-800 flex items-center justify-between px-6 shrink-0">
      <div className="flex-1 max-w-xl relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search characters, sets..."
          className="w-full bg-op-dark border border-gray-700 rounded-full py-2 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-op-blue transition-all"
        />
      </div>
      
      <div className="flex items-center gap-4">
        <button 
          onClick={handleClearCache}
          className="text-xs text-gray-500 hover:text-red-400 flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" /> Clear Cache
        </button>
      </div>
    </header>
  );
};

export default Header;
