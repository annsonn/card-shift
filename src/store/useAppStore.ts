import { create } from 'zustand';
import { Card, CardSet } from '../types';
import { sets } from '../data/sets.official';
import { cards } from '../data/cards.official';

interface AppState {
  sets: CardSet[];
  cards: Card[];
  selectedSetId: string;
  searchQuery: string;
  
  // Actions
  setSelectedSetId: (id: string) => void;
  setSearchQuery: (query: string) => void;
  getCardsBySet: (setId: string) => Card[];
  getCardById: (id: string) => Card | undefined;
}

export const useAppStore = create<AppState>((set, get) => ({
  sets: sets,
  cards: cards,
  selectedSetId: 'OP01',
  searchQuery: '',

  setSelectedSetId: (id) => set({ selectedSetId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  getCardsBySet: (setId) => {
    const { cards, searchQuery } = get();
    let filtered = cards.filter(c => c.setId === setId);
    
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(q) || 
        c.id.toLowerCase().includes(q)
      );
    }
    return filtered;
  },

  getCardById: (id) => get().cards.find(c => c.id === id)
}));