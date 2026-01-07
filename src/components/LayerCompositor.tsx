import React, { useEffect, useRef, useState } from 'react';
import { GeneratedLayers } from '../types';

interface LayerCompositorProps {
  layers: GeneratedLayers;
}

const LayerCompositor: React.FC<LayerCompositorProps> = ({ layers }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [opacities, setOpacities] = useState({ ui: 1, char: 1, bg: 1 });
  const [activeTab, setActiveTab] = useState<'merged' | 'ui' | 'char' | 'bg'>('merged');

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (blob: Blob) => {
      return new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = URL.createObjectURL(blob);
      });
    };

    Promise.all([
      loadImg(layers.backgroundBlob),
      loadImg(layers.characterBlob),
      loadImg(layers.uiBlob)
    ]).then(([bgImg, charImg, uiImg]) => {
      // Use the largest dimensions among the layers to ensure high resolution
      const width = Math.max(bgImg.width, charImg.width, uiImg.width);
      const height = Math.max(bgImg.height, charImg.height, uiImg.height);

      canvas.width = width;
      canvas.height = height;

      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Helper to draw image scaled to canvas size
      // This is crucial because AI might return slightly different resolutions for different layers
      const drawScaled = (img: HTMLImageElement, opacity: number) => {
        ctx.globalAlpha = opacity;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };

      if (activeTab === 'merged') {
        // Draw Stack
        drawScaled(bgImg, opacities.bg);
        drawScaled(charImg, opacities.char);
        drawScaled(uiImg, opacities.ui);
      } else if (activeTab === 'bg') {
        drawScaled(bgImg, 1);
      } else if (activeTab === 'char') {
        drawScaled(charImg, 1);
      } else if (activeTab === 'ui') {
        drawScaled(uiImg, 1);
      }
    });

  }, [layers, opacities, activeTab]);

  const download = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `cardshift_export_${activeTab}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const TabBtn = ({ id, label }: { id: typeof activeTab, label: string }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${
        activeTab === id ? 'bg-op-blue text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center gap-2 mb-2 shrink-0">
        <TabBtn id="merged" label="Stacked" />
        <TabBtn id="ui" label="UI Layer" />
        <TabBtn id="char" label="Character" />
        <TabBtn id="bg" label="Background" />
      </div>

      <div className="relative border border-gray-700 rounded-lg overflow-hidden bg-[url('https://www.transparenttextures.com/patterns/black-linen.png')] bg-gray-900 shadow-2xl flex-1 flex items-center justify-center min-h-[500px]">
         <canvas 
            ref={canvasRef} 
            className="max-w-full max-h-full w-auto h-auto object-contain block mx-auto" 
         />
      </div>

      {activeTab === 'merged' && (
        <div className="grid grid-cols-3 gap-4 p-4 bg-gray-800 rounded-lg shrink-0">
          {['ui', 'char', 'bg'].map((layer) => (
             <div key={layer} className="flex flex-col gap-1">
               <label className="text-xs uppercase text-gray-500 font-bold">{layer}</label>
               <input 
                 type="range" 
                 min="0" max="1" step="0.1"
                 value={opacities[layer as keyof typeof opacities]}
                 onChange={(e) => setOpacities({...opacities, [layer]: parseFloat(e.target.value)})}
                 className="accent-op-blue w-full"
               />
             </div>
          ))}
        </div>
      )}

      <button onClick={download} className="w-full bg-op-gold text-op-dark font-black py-3 rounded uppercase tracking-wider hover:bg-yellow-400 transition-colors shrink-0">
        Download {activeTab === 'merged' ? 'Merged' : 'Layer'} PNG
      </button>
    </div>
  );
};

export default LayerCompositor;
