import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { Layers, Disc, Box } from 'lucide-react';

interface SetItemProps {
  set: any;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const SetItem: React.FC<SetItemProps> = ({ set, isSelected, onSelect }) => (
  <button
    onClick={() => onSelect(set.id)}
    className={`w-full text-left px-4 py-2 text-sm rounded-md transition-colors flex items-center gap-2
      ${isSelected 
        ? 'bg-op-red text-white font-bold shadow-md' 
        : 'text-gray-400 hover:bg-op-panel hover:text-gray-200'
      }`}
  >
    <span className="opacity-70 text-xs font-mono w-10">{set.id}</span>
    <span className="truncate">{set.name}</span>
  </button>
);

const Sidebar: React.FC = () => {
  const { sets, selectedSetId, setSelectedSetId } = useAppStore();

  const boosters = sets.filter(s => s.type === 'BOOSTER');
  const starters = sets.filter(s => s.type === 'STARTER');

  return (
    <aside className="w-64 bg-op-dark border-r border-gray-800 flex flex-col h-screen overflow-y-auto shrink-0">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-xl font-black text-op-gold tracking-tighter flex items-center gap-2">
          <Layers className="w-6 h-6" />
          CARD<span className="text-white">SHIFT</span>
        </h1>
      </div>

      <div className="p-4 space-y-6">
        <div>
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Box className="w-3 h-3" /> Boosters
          </h3>
          <div className="space-y-1">
            {boosters.map(s => (
              <SetItem 
                key={s.id} 
                set={s} 
                isSelected={selectedSetId === s.id} 
                onSelect={setSelectedSetId} 
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Disc className="w-3 h-3" /> Starters
          </h3>
          <div className="space-y-1">
            {starters.map(s => (
              <SetItem 
                key={s.id} 
                set={s} 
                isSelected={selectedSetId === s.id} 
                onSelect={setSelectedSetId} 
              />
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;