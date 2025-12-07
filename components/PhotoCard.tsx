import React from 'react';

export type LayerAction = 'front' | 'back' | 'forward' | 'backward';

interface PhotoCardProps {
  imageSrc: string;
  label?: string;
  isPixelated?: boolean;
  variant?: 'polaroid' | 'cutout';
  scale?: number;
  rotation?: number;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onUpdate?: (changes: { scale?: number; rotation?: number }) => void;
  onLayerChange?: (action: LayerAction) => void;
}

export const PhotoCard: React.FC<PhotoCardProps> = ({ 
  imageSrc, 
  label = "PIXELMATE", 
  isPixelated = false,
  variant = 'polaroid',
  scale = 1,
  rotation = 0,
  onDelete,
  onDuplicate,
  onUpdate,
  onLayerChange
}) => {
  
  const handleScale = (delta: number) => {
    if (onUpdate) {
      const newScale = Math.max(0.5, Math.min(3, scale + delta));
      onUpdate({ scale: newScale });
    }
  };

  const handleRotate = () => {
    if (onUpdate) {
      onUpdate({ rotation: (rotation + 45) % 360 });
    }
  };

  if (variant === 'cutout') {
    return (
      <div className="relative group w-40 h-auto inline-block">
         {/* Controls Overlay */}
         <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-50 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 p-1 rounded-lg border-2 border-black shadow-lg items-center">
            {/* Zoom Out */}
            {onUpdate && (
              <button 
                onClick={(e) => { e.stopPropagation(); handleScale(-0.1); }}
                className="w-5 h-5 bg-gray-200 hover:bg-gray-300 text-black font-bold flex items-center justify-center rounded text-[10px] border border-black"
                title="Zoom Out"
              >-</button>
            )}
            
             {/* Zoom In */}
            {onUpdate && (
              <button 
                onClick={(e) => { e.stopPropagation(); handleScale(0.1); }}
                className="w-5 h-5 bg-gray-200 hover:bg-gray-300 text-black font-bold flex items-center justify-center rounded text-[10px] border border-black mr-1"
                title="Zoom In"
              >+</button>
            )}

            {/* Rotate */}
            {onUpdate && (
              <button 
                onClick={(e) => { e.stopPropagation(); handleRotate(); }}
                className="w-5 h-5 bg-yellow-200 hover:bg-yellow-300 text-black font-bold flex items-center justify-center rounded text-[8px] border border-black mr-1"
                title="Rotate"
              >↻</button>
            )}

             {/* Layer Controls */}
             {onLayerChange && (
               <>
                 <button onClick={(e) => { e.stopPropagation(); onLayerChange('front'); }} className="w-5 h-5 bg-purple-200 hover:bg-purple-300 text-black font-bold flex items-center justify-center rounded text-[8px] border border-black" title="Bring to Front">⇈</button>
                 <button onClick={(e) => { e.stopPropagation(); onLayerChange('forward'); }} className="w-5 h-5 bg-purple-200 hover:bg-purple-300 text-black font-bold flex items-center justify-center rounded text-[8px] border border-black" title="Bring Forward">↑</button>
                 <button onClick={(e) => { e.stopPropagation(); onLayerChange('backward'); }} className="w-5 h-5 bg-purple-200 hover:bg-purple-300 text-black font-bold flex items-center justify-center rounded text-[8px] border border-black" title="Send Backward">↓</button>
                 <button onClick={(e) => { e.stopPropagation(); onLayerChange('back'); }} className="w-5 h-5 bg-purple-200 hover:bg-purple-300 text-black font-bold flex items-center justify-center rounded text-[8px] border border-black mr-1" title="Send to Back">⇊</button>
               </>
             )}

            {/* Duplicate Button */}
            {onDuplicate && (
              <button 
                onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
                className="w-5 h-5 bg-blue-400 hover:bg-blue-500 text-white font-bold flex items-center justify-center rounded text-[10px] border border-black"
                title="Duplicate"
              >C</button>
            )}

            {/* Delete Button */}
            {onDelete && (
              <button 
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="w-5 h-5 bg-red-400 hover:bg-red-500 text-white font-bold flex items-center justify-center rounded text-[10px] border border-black"
                title="Delete"
              >X</button>
            )}
         </div>
        
        <div 
            className="w-full flex items-center justify-center transition-transform"
            style={{ 
                transform: `scale(${scale}) rotate(${rotation}deg)`,
                transformOrigin: 'center bottom'
            }}
        >
          <img 
            src={imageSrc} 
            alt="Result" 
            className={`w-full h-auto object-contain max-h-40 ${isPixelated ? 'image-pixelated' : ''}`}
            style={{ imageRendering: 'pixelated' }}
            draggable={false}
          />
        </div>
      </div>
    );
  }

  // Polaroid variant (mostly unused for items now, but kept for consistency)
  return (
    <div className="bg-white p-3 pb-8 border-4 border-gray-200 shadow-md transform w-full max-w-[280px] mx-auto">
      <div className="bg-gray-900 w-full aspect-square border-2 border-gray-100 overflow-hidden flex items-center justify-center">
        <img 
          src={imageSrc} 
          alt="Result" 
          className={`w-full h-full object-cover ${isPixelated ? 'image-pixelated' : ''}`}
          style={{ imageRendering: 'pixelated' }}
          draggable={false}
        />
      </div>
    </div>
  );
};
