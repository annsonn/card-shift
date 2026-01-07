import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { useNavigate } from 'react-router-dom';

const SetBrowser: React.FC = () => {
  const { selectedSetId, getCardsBySet, sets } = useAppStore();
  const navigate = useNavigate();
  
  const cards = getCardsBySet(selectedSetId);
  const currentSet = sets.find(s => s.id === selectedSetId);

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-1">{currentSet?.name || selectedSetId}</h2>
        <p className="text-gray-400 text-sm">
          {cards.length} Cards • {currentSet?.type}
        </p>
      </div>

      {cards.length === 0 ? (
         <div className="text-gray-500 text-center py-20">No cards found. Try clearing search.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {cards.map(card => (
            <div 
              key={card.id} 
              onClick={() => navigate(`/cards/${card.id}`)}
              className="group relative aspect-[0.714] cursor-pointer rounded-lg overflow-hidden bg-gray-800 border border-gray-700 hover:border-op-blue transition-all hover:scale-105 hover:shadow-xl hover:shadow-op-blue/20"
            >
              <img 
                src={card.imageUrl} 
                alt={card.name} 
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                <div>
                  <div className="text-xs font-mono text-op-gold">{card.id}</div>
                  <div className="text-sm font-bold text-white leading-tight">{card.name}</div>
                </div>
              </div>
              <div className="absolute top-2 right-2 bg-black/60 px-2 py-0.5 rounded text-[10px] font-bold border border-white/20">
                {card.rarity}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SetBrowser;
