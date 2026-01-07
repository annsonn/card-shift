import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { ArrowLeft, Wand2, AlertTriangle, ChevronDown, Search, Sparkles, ImageOff } from 'lucide-react';
import { StyleMode, GeneratedLayers } from '../types';
import { generateLayersAndSwap } from '../services/aiClient';
import { saveGeneratedLayers, getGeneratedLayers } from '../services/db';
import LayerCompositor from '../components/LayerCompositor';

interface CharacterOption {
  name: string;
  series: string;
}

const POPULAR_CHARACTERS: CharacterOption[] = [
  // --- My Hero Academia ---
  { name: "Izuku Midoriya", series: "My Hero Academia" },
  { name: "Katsuki Bakugo", series: "My Hero Academia" },
  { name: "Shoto Todoroki", series: "My Hero Academia" },
  { name: "All Might", series: "My Hero Academia" },
  { name: "Ochaco Uraraka", series: "My Hero Academia" },
  { name: "Tomura Shigaraki", series: "My Hero Academia" },
  { name: "Dabi", series: "My Hero Academia" },
  { name: "Himiko Toga", series: "My Hero Academia" },
  { name: "All For One", series: "My Hero Academia" },
  { name: "Endeavor", series: "My Hero Academia" },
  { name: "Hawks", series: "My Hero Academia" },

  // --- Bleach ---
  { name: "Ichigo Kurosaki", series: "Bleach" },
  { name: "Rukia Kuchiki", series: "Bleach" },
  { name: "Sosuke Aizen", series: "Bleach" },
  { name: "Kenpachi Zaraki", series: "Bleach" },
  { name: "Byakuya Kuchiki", series: "Bleach" },
  { name: "Ulquiorra Cifer", series: "Bleach" },
  { name: "Grimmjow Jaegerjaquez", series: "Bleach" },
  { name: "Toshiro Hitsugaya", series: "Bleach" },
  { name: "Renji Abarai", series: "Bleach" },

  // --- Demon Slayer ---
  { name: "Tanjiro Kamado", series: "Demon Slayer" },
  { name: "Nezuko Kamado", series: "Demon Slayer" },
  { name: "Zenitsu Agatsuma", series: "Demon Slayer" },
  { name: "Inosuke Hashibira", series: "Demon Slayer" },
  { name: "Kyojuro Rengoku", series: "Demon Slayer" },
  { name: "Muzan Kibutsuji", series: "Demon Slayer" },
  { name: "Giyu Tomioka", series: "Demon Slayer" },
  { name: "Shinobu Kocho", series: "Demon Slayer" },
  { name: "Tengen Uzui", series: "Demon Slayer" },

  // --- Naruto ---
  { name: "Naruto Uzumaki", series: "Naruto" },
  { name: "Sasuke Uchiha", series: "Naruto" },
  { name: "Kakashi Hatake", series: "Naruto" },
  { name: "Itachi Uchiha", series: "Naruto" },
  { name: "Madara Uchiha", series: "Naruto" },
  { name: "Sakura Haruno", series: "Naruto" },
  { name: "Gaara", series: "Naruto" },
  { name: "Jiraiya", series: "Naruto" },
  { name: "Minato Namikaze", series: "Naruto" },

  // --- Dragon Ball Z/Super ---
  { name: "Son Goku", series: "Dragon Ball" },
  { name: "Vegeta", series: "Dragon Ball" },
  { name: "Frieza", series: "Dragon Ball" },
  { name: "Cell", series: "Dragon Ball" },
  { name: "Majin Buu", series: "Dragon Ball" },
  { name: "Gohan", series: "Dragon Ball" },
  { name: "Piccolo", series: "Dragon Ball" },
  { name: "Broly", series: "Dragon Ball" },

  // --- Jujutsu Kaisen ---
  { name: "Satoru Gojo", series: "Jujutsu Kaisen" },
  { name: "Yuji Itadori", series: "Jujutsu Kaisen" },
  { name: "Megumi Fushiguro", series: "Jujutsu Kaisen" },
  { name: "Ryomen Sukuna", series: "Jujutsu Kaisen" },
  { name: "Nobara Kugisaki", series: "Jujutsu Kaisen" },
  { name: "Kento Nanami", series: "Jujutsu Kaisen" },

  // --- Hunter x Hunter ---
  { name: "Gon Freecss", series: "Hunter x Hunter" },
  { name: "Killua Zoldyck", series: "Hunter x Hunter" },
  { name: "Hisoka Morow", series: "Hunter x Hunter" },
  { name: "Chrollo Lucilfer", series: "Hunter x Hunter" },
  { name: "Meruem", series: "Hunter x Hunter" },

  // --- Attack on Titan ---
  { name: "Eren Yeager", series: "Attack on Titan" },
  { name: "Mikasa Ackerman", series: "Attack on Titan" },
  { name: "Levi Ackerman", series: "Attack on Titan" },
  { name: "Armin Arlert", series: "Attack on Titan" },

  // --- Fullmetal Alchemist ---
  { name: "Edward Elric", series: "Fullmetal Alchemist" },
  { name: "Alphonse Elric", series: "Fullmetal Alchemist" },
  { name: "Roy Mustang", series: "Fullmetal Alchemist" },
  { name: "King Bradley", series: "Fullmetal Alchemist" },

  // --- Other Classics ---
  { name: "Saitama", series: "One Punch Man" },
  { name: "Genos", series: "One Punch Man" },
  { name: "Light Yagami", series: "Death Note" },
  { name: "L Lawliet", series: "Death Note" },
  { name: "Spike Spiegel", series: "Cowboy Bebop" },
  { name: "Yusuke Urameshi", series: "Yu Yu Hakusho" },
  { name: "Asta", series: "Black Clover" },
  { name: "Natsu Dragneel", series: "Fairy Tail" },
  { name: "Jotaro Kujo", series: "JoJo's Bizarre Adventure" },
  { name: "Dio Brando", series: "JoJo's Bizarre Adventure" }
];

const CardDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const card = useAppStore(state => state.getCardById(id || ''));

  const [targetChar, setTargetChar] = useState('');
  const [targetSeries, setTargetSeries] = useState('');
  const [styleMode, setStyleMode] = useState<StyleMode>('original');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<GeneratedLayers | null>(null);
  const [imgError, setImgError] = useState(false);

  // Autocomplete state
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Compute unique suggestions
  const suggestions: CharacterOption[] = React.useMemo(() => {
    return POPULAR_CHARACTERS
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const filteredSuggestions = suggestions.filter(s => 
    s.name.toLowerCase().includes(targetChar.toLowerCase())
  );

  // Click outside handler for autocomplete
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load cache on mount
  useEffect(() => {
    if (card && targetChar) {
       const key = `${card.id}-${targetChar}-${styleMode}`;
       getGeneratedLayers(key).then(res => {
         if (res) setGeneratedResult(res);
       });
    }
  }, [card, targetChar, styleMode]);

  // Reset img error on card change
  useEffect(() => {
    setImgError(false);
  }, [card?.id]);

  if (!card) return <div className="p-10 text-center">Card not found</div>;

  const handleGenerate = async () => {
    if (!targetChar) return alert("Please enter a target character");
    
    setIsGenerating(true);
    setGeneratedResult(null);

    try {
      let inputBlob: Blob | null = null;
      
      try {
        const response = await fetch(card.imageUrl, { mode: 'cors' });
        if (response.ok) {
            inputBlob = await response.blob();
        }
      } catch (err) {
         // Silently fail fetch, proceed to generation
      }

      const result = await generateLayersAndSwap({
        inputCardImage: inputBlob,
        cardMeta: card,
        targetCharacter: targetChar,
        targetSeries: targetSeries,
        styleMode: styleMode
      });

      const layers: GeneratedLayers = {
        uiBlob: result.uiPng,
        characterBlob: result.characterPng,
        backgroundBlob: result.backgroundPng,
        previewUrl: '', // Computed by compositor
        timestamp: Date.now()
      };

      // Cache it
      const key = `${card.id}-${targetChar}-${styleMode}`;
      await saveGeneratedLayers(key, layers);
      
      setGeneratedResult(layers);

    } catch (e: any) {
      alert(`Generation failed: ${e.message}`);
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const selectSuggestion = (option: CharacterOption) => {
    setTargetChar(option.name);
    setTargetSeries(option.series);
    setShowSuggestions(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (showSuggestions && filteredSuggestions.length > 0) {
        selectSuggestion(filteredSuggestions[0]);
      } else {
        setShowSuggestions(false);
      }
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 bg-op-dark">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Set
      </button>

      <div className="flex flex-col lg:flex-row gap-8 max-w-7xl mx-auto h-full min-h-0">
        {/* Left: Input */}
        <div className="flex-1 flex flex-col gap-6 max-w-md mx-auto w-full">
          <div className="bg-op-panel p-6 rounded-xl border border-gray-700 shadow-xl relative overflow-hidden">
             {/* Background decoration */}
             <div className="absolute top-0 right-0 p-32 bg-op-blue/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

             <div className="flex justify-center mb-6 relative z-10 min-h-[400px]">
               {!imgError ? (
                 <img 
                   src={card.imageUrl} 
                   alt={card.name} 
                   className="max-h-[500px] w-auto rounded-lg shadow-2xl border-4 border-gray-900 object-contain"
                   onError={() => setImgError(true)}
                 />
               ) : (
                 <div className="w-[350px] h-[500px] bg-gray-900 rounded-lg border-2 border-dashed border-gray-700 flex flex-col items-center justify-center text-gray-500 gap-4 p-8 text-center">
                    <ImageOff className="w-16 h-16 opacity-30" />
                    <div>
                      <h4 className="font-bold text-white mb-1">Preview Unavailable</h4>
                      <p className="text-xs">Official card image could not be loaded (likely due to site protection).</p>
                      <p className="text-xs mt-2 text-op-gold">AI generation will still work based on text description!</p>
                    </div>
                 </div>
               )}
             </div>
             
             <div className="grid grid-cols-2 gap-4 text-sm text-gray-300 relative z-10">
               <div>
                 <span className="block text-gray-500 text-xs uppercase font-bold tracking-wider">Card ID</span>
                 {card.id}
               </div>
               <div>
                 <span className="block text-gray-500 text-xs uppercase font-bold tracking-wider">Set</span>
                 {card.setName}
               </div>
               <div>
                 <span className="block text-gray-500 text-xs uppercase font-bold tracking-wider">Rarity</span>
                 {card.rarity}
               </div>
               <div>
                 <span className="block text-gray-500 text-xs uppercase font-bold tracking-wider">Colors</span>
                 <div className="flex gap-1 mt-1">
                   {card.colors.map(c => (
                     <span key={c} className="px-2 py-0.5 bg-gray-800 rounded text-xs border border-gray-600">{c}</span>
                   ))}
                 </div>
               </div>
             </div>
          </div>
        </div>

        {/* Center: Controls */}
        <div className="w-full lg:w-80 flex flex-col gap-6 shrink-0">
          <div className="bg-gray-800 p-5 rounded-xl border border-gray-700 shadow-lg">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2 border-b border-gray-700 pb-3">
              <Wand2 className="w-4 h-4 text-op-blue" /> Generation Config
            </h3>
            
            <div className="space-y-5">
              <div className="relative" ref={suggestionsRef}>
                <label className="text-xs text-gray-400 font-bold uppercase mb-1 block">Target Character</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={targetChar}
                    onChange={e => {
                      setTargetChar(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onKeyDown={handleKeyDown}
                    className="w-full bg-gray-900 border border-gray-600 rounded p-2 pl-9 text-white focus:border-op-blue outline-none pr-8 transition-colors shadow-inner"
                    placeholder="e.g. Naruto Uzumaki"
                    autoComplete="off"
                  />
                  <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-500" />
                  <ChevronDown className="absolute right-2 top-2.5 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
                
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <ul className="absolute z-50 w-full bg-gray-900 border border-gray-600 mt-1 max-h-60 overflow-y-auto rounded-lg shadow-2xl">
                    {filteredSuggestions.map((s, idx) => (
                      <li 
                        key={`${s.name}-${idx}`}
                        onClick={() => selectSuggestion(s)}
                        className="px-3 py-2 text-sm text-gray-300 hover:bg-op-blue hover:text-white cursor-pointer border-b border-gray-800 last:border-0 flex justify-between items-center group"
                      >
                        <span className="font-medium group-hover:translate-x-1 transition-transform">{s.name}</span>
                        <span className="text-xs opacity-50 italic">{s.series}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label className="text-xs text-gray-400 font-bold uppercase mb-1 block">Source Series (Auto-filled)</label>
                <div className="relative">
                    <input 
                      type="text" 
                      value={targetSeries}
                      onChange={e => setTargetSeries(e.target.value)}
                      className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white focus:border-op-blue outline-none transition-colors"
                      placeholder="e.g. Naruto Shippuden"
                    />
                    {targetSeries && <Sparkles className="absolute right-2 top-2.5 w-4 h-4 text-op-gold animate-pulse" />}
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-400 font-bold uppercase mb-1 block">Style Mode</label>
                <select 
                  value={styleMode}
                  onChange={e => setStyleMode(e.target.value as StyleMode)}
                  className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white focus:border-op-blue outline-none cursor-pointer"
                >
                  <option value="original">Original Art Style</option>
                  <option value="manga_ink_anime_color">Manga Ink + Anime Color</option>
                  <option value="monochrome_manga">Monochrome Manga</option>
                </select>
              </div>
              
              <div className="p-3 bg-yellow-900/30 border border-yellow-700/50 rounded text-xs text-yellow-200 flex gap-2 items-start">
                 <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                 <span>AI generation may take up to 20s. Ensure accurate spelling for best results.</span>
              </div>

              <button 
                onClick={handleGenerate}
                disabled={isGenerating || !targetChar}
                className={`w-full py-3 rounded font-bold uppercase tracking-wide transition-all transform active:scale-95
                  ${isGenerating 
                    ? 'bg-gray-700 cursor-wait text-gray-400' 
                    : 'bg-op-blue hover:bg-blue-600 text-white shadow-lg shadow-blue-900/50 hover:shadow-blue-900/70'
                  }`}
              >
                {isGenerating ? (
                    <span className="flex items-center justify-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        Processing...
                    </span>
                ) : 'Generate Layers'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Output */}
        <div className="flex-1 min-w-0">
          {generatedResult ? (
            <LayerCompositor layers={generatedResult} />
          ) : (
            <div className="h-full min-h-[400px] border-2 border-dashed border-gray-700 rounded-xl flex flex-col items-center justify-center text-gray-500 gap-4 bg-gray-800/30">
               <LayersIconPlaceholder />
               <p className="font-medium">Configure and Generate to see results</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

const LayersIconPlaceholder = () => (
    <svg className="w-16 h-16 opacity-20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
    </svg>
);

export default CardDetail;
