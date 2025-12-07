import React, { useState, useRef, useEffect } from 'react';
import { PhotoCard, LayerAction } from './components/PhotoCard';
import { DraggableItem } from './components/DraggableItem';
import { PixelHouse } from './components/PixelHouse';
import { generatePixelArt } from './services/geminiService';
import { AppState, HistoryItem } from './types';

// Simple helper for SVG icons
const CameraIcon = () => (
  <svg className="w-8 h-8 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="square" strokeLinejoin="miter" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="square" strokeLinejoin="miter" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const TrashIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="square" strokeLinejoin="miter" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const AlbumIcon = () => (
  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 16H4V5h12v14zM9 8a2 2 0 11-4 0 2 2 0 014 0zm6 6L11 9l-4 5h8z" clipRule="evenodd" />
    <rect x="19" y="5" width="2" height="14" rx="1" className="opacity-50" />
    <rect x="22" y="7" width="2" height="10" rx="1" className="opacity-30" />
  </svg>
);

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [pixelImage, setPixelImage] = useState<string | null>(null); // Current processing image
  const [history, setHistory] = useState<HistoryItem[]>([]); // Preserved items
  const [queue, setQueue] = useState<string[]>([]); // Queue for batch processing
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("INSERT CARD");
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Check for first visit
  useEffect(() => {
    const hasVisited = localStorage.getItem('pixelmate_visited');
    if (!hasVisited) {
      setShowOnboarding(true);
    }
  }, []);

  // Clears the desk (history)
  const handleClearDesk = () => {
    setHistory([]);
  };

  const deleteItem = (id: number) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const updateItem = (id: number, changes: Partial<HistoryItem>) => {
      setHistory(prev => prev.map(item => 
        item.id === id ? { ...item, ...changes } : item
      ));
  };

  const handleLayerChange = (id: number, action: LayerAction) => {
    setHistory(prev => {
      const item = prev.find(i => i.id === id);
      if (!item) return prev;
      
      const allZ = prev.map(i => i.zIndex);
      const minZ = allZ.length > 0 ? Math.min(...allZ) : 10;
      const maxZ = allZ.length > 0 ? Math.max(...allZ) : 10;
      let newZ = item.zIndex;

      switch (action) {
        case 'front':
          newZ = maxZ + 1;
          break;
        case 'back':
          newZ = minZ - 1;
          break;
        case 'forward':
          newZ = item.zIndex + 1;
          break;
        case 'backward':
          newZ = item.zIndex - 1;
          break;
      }

      return prev.map(i => i.id === id ? { ...i, zIndex: newZ } : i);
    });
  };

  const duplicateItem = (id: number) => {
    const itemToCopy = history.find(item => item.id === id);
    if (itemToCopy) {
      const maxZ = history.length > 0 ? Math.max(...history.map(h => h.zIndex)) : 10;
      setHistory(prev => [
        ...prev,
        {
          ...itemToCopy,
          id: Date.now(), // New timestamp ID
          x: itemToCopy.x + 30, // Offset slightly
          y: itemToCopy.y + 30,
          zIndex: maxZ + 1
        }
      ]);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const files = Array.from(event.target.files) as File[];
      
      // Temporarily set uploading state
      setAppState(AppState.UPLOADING);
      setMessage("READING...");

      try {
        const promises = files.map(file => {
          return new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target?.result as string);
            reader.readAsDataURL(file);
          });
        });

        const images = await Promise.all(promises);
        setQueue(prev => [...prev, ...images]);
      } catch (error) {
        console.error("Error reading files:", error);
        setMessage("READ ERROR");
      } finally {
        // IMPORTANT: Reset to IDLE so the useEffect processing loop can pick up the new queue items
        setAppState(AppState.IDLE);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  // Queue Processing Effect
  // This watches for the IDLE state and a non-empty queue to trigger the next job
  useEffect(() => {
    if (appState === AppState.IDLE && queue.length > 0) {
      const nextImage = queue[0];
      const remainingInQueue = queue.length - 1; // Count waiting items
      
      setQueue(prev => prev.slice(1)); // Remove current from queue state
      setOriginalImage(nextImage); // Show in screen
      
      // Pass the count of items waiting *after* this one starts
      processImage(nextImage, remainingInQueue);
    }
  }, [appState, queue]);

  const processImage = async (imgSrc: string, remainingCount: number) => {
    setAppState(AppState.PROCESSING);
    
    // Display total remaining tasks (current + queued)
    const totalRemaining = remainingCount + 1;
    setMessage(totalRemaining > 1 ? `BATCH (${totalRemaining} LEFT)` : "SCANNING...");

    try {
      // Logic handled in geminiService to potentially return multiple sprites
      const result = await generatePixelArt(imgSrc); 
      
      // Safety check: ensure we have an array, if for some reason we get a string, wrap it
      const pixelArts = Array.isArray(result) ? result : [result];
      
      // We process each returned sprite sequentially for the "ejection" animation
      for (let i = 0; i < pixelArts.length; i++) {
        const art = pixelArts[i];
        
        // Safety check to prevent iterating over string characters if type is somehow wrong
        if (typeof art !== 'string' || art.length < 50) continue; 

        setPixelImage(art);
        setAppState(AppState.PRINTING);
        setMessage(pixelArts.length > 1 ? `EJECT ${i+1}/${pixelArts.length}` : "EJECTING...");

        // Wait for animation to finish before adding to history and starting next
        await new Promise<void>(resolve => {
            setTimeout(() => {
                setHistory(prev => {
                    const maxZ = prev.length > 0 ? Math.max(...prev.map(p => p.zIndex)) : 10;
                    return [
                    ...prev,
                    {
                        id: Date.now() + i,
                        imageSrc: art,
                        x: -50 + (Math.random() * 100 - 50), 
                        y: 150 + (Math.random() * 50), // Drop lower into the house floor area
                        scale: 1,
                        rotation: 0,
                        zIndex: maxZ + 1
                    }
                ]});
                resolve();
            }, 1200); // 1.2s ejection time
        });
      }
      
      // Reset machine for next photo in queue
      setPixelImage(null);
      setOriginalImage(null);
      setAppState(AppState.IDLE); // Trigger next in queue
      setMessage("READY");

    } catch (error) {
      console.error(error);
      setAppState(AppState.ERROR);
      setMessage("ERROR!");
      setTimeout(() => {
        setAppState(AppState.IDLE);
        setMessage("READY");
        setOriginalImage(null);
      }, 2000);
    }
  };

  const triggerUpload = () => {
    if (showOnboarding) {
      setShowOnboarding(false);
      localStorage.setItem('pixelmate_visited', 'true');
    }
    fileInputRef.current?.click();
  };

  const isProcessing = appState === AppState.PROCESSING;
  const isPrinting = appState === AppState.PRINTING;
  const isBusy = isProcessing || isPrinting || appState === AppState.UPLOADING;
  const hasImage = !!originalImage;

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#2d3748]">
      
      {/* 1. Background Environment (The House) */}
      <PixelHouse />

      {/* 2. Main Machine UI (Floating centered) */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 z-30 w-full max-w-sm flex flex-col items-center">
        
        {/* Output Slot Top Decoration */}
        <div className="w-48 h-4 bg-black/40 rounded-t-lg border-x-4 border-t-4 border-black relative z-10"></div>

        {/* Machine Body */}
        <div className="relative bg-teal-600 rounded-2xl p-4 border-4 border-black pixel-shadow z-20 w-full shadow-2xl">
          
          {/* Brand Stripe */}
          <div className="absolute top-4 left-0 right-0 h-10 bg-teal-800 border-y-4 border-black/20 flex items-center px-4 justify-between">
             <div className="flex gap-1">
               <div className="w-8 h-1 bg-black/30 rounded-full"></div>
               <div className="w-2 h-1 bg-black/30 rounded-full"></div>
             </div>
            <div className="text-white/60 text-[10px] tracking-widest font-bold font-sans">CUT-O-MATIC</div>
          </div>

          <div className="mt-12 mb-2 space-y-4">
            
            {/* Screen */}
            <div className="bg-gray-800 rounded-lg p-3 border-4 border-black pixel-shadow-inset">
              <div className="bg-black w-full aspect-[4/3] rounded border-2 border-gray-700 overflow-hidden relative flex flex-col items-center justify-center">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 pointer-events-none bg-[length:100%_4px,3px_100%]"></div>

                {hasImage ? (
                   <img 
                    src={originalImage} 
                    alt="Preview" 
                    className={`w-full h-full object-contain ${isProcessing ? 'animate-pulse sepia brightness-50' : ''}`} 
                  />
                ) : (
                  <div className="text-green-500 text-center animate-pulse opacity-50">
                    <CameraIcon />
                  </div>
                )}

                <div className="absolute top-2 right-2 text-green-400 text-[8px] z-20 bg-black/70 px-1 font-mono">
                  {message}
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="bg-gray-900/20 rounded-lg p-2 flex items-center justify-between gap-2">
               
               <div className="flex-1 flex justify-center relative">
                 <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  accept="image/*" 
                  multiple 
                  className="hidden" 
                />
                
                {showOnboarding && !isBusy && (
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center pointer-events-none">
                    <div className="bg-yellow-300 text-black text-[8px] px-2 py-1 border-2 border-black pixel-shadow animate-bounce mb-1">
                      UPLOAD
                    </div>
                    <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-black"></div>
                  </div>
                )}

                <button 
                  onClick={triggerUpload}
                  disabled={isBusy}
                  className={`
                    group relative
                    bg-yellow-400 hover:bg-yellow-300 active:bg-yellow-500
                    text-black border-4 border-black
                    p-3
                    pixel-shadow active:translate-x-1 active:translate-y-1 active:shadow-none
                    transition-all duration-75
                    flex items-center justify-center gap-2
                    disabled:opacity-50 disabled:cursor-not-allowed
                  `}
                  title="Upload Images"
                >
                  <AlbumIcon />
                  <span className="text-xs font-bold tracking-wider hidden sm:inline">ALBUM</span>
                  
                  {showOnboarding && (
                    <span className="absolute -inset-2 rounded-lg border-2 border-yellow-300 animate-ping pointer-events-none"></span>
                  )}
                </button>
               </div>

                <div className="flex flex-col items-center gap-1 px-2">
                    <div className={`w-3 h-3 rounded-full border-2 border-black ${isProcessing ? 'bg-red-500 animate-ping' : 'bg-green-500'}`}></div>
                </div>
            </div>
          </div>
        </div>

        {/* Clear Desk Button - Located at bottom right of the machine */}
        {history.length > 0 && (
          <div className="absolute -right-16 bottom-0 z-30">
             <button 
              onClick={handleClearDesk}
              className="flex flex-col items-center gap-1 bg-red-100 border-2 border-black px-2 py-1 rounded-lg hover:bg-red-200 pixel-shadow-sm transition-transform hover:-translate-y-1"
              title="Clear Room"
             >
               <TrashIcon />
               <span className="text-[8px] text-red-900 font-bold">CLEAR</span>
             </button>
          </div>
        )}
      </div>

      {/* 3. Items Layer (Interactive Playground) */}
      <div className="absolute inset-0 pointer-events-none"> 
         <div className="relative w-full h-full max-w-4xl mx-auto pointer-events-auto">
             
            {/* Ejection Animation Element */}
            {isPrinting && pixelImage && (
               <div 
                 className="absolute left-1/2 top-40 w-max transition-transform duration-[1200ms] ease-out z-40 pointer-events-none"
                 style={{ transform: 'translate(-50%, 0)' }} 
               >
                 <div style={{ transform: 'translateY(-100px) scale(0.5)' }} className="transition-all duration-[1200ms] ease-out translate-y-[200px] scale-100 opacity-100">
                    <PhotoCard imageSrc={pixelImage} isPixelated={true} label="PROCESSING" variant="cutout" />
                 </div>
               </div>
            )}

            {/* Persistent History Items */}
            {history.map((item) => (
                <DraggableItem 
                    key={item.id} 
                    initialX={item.x} 
                    initialY={item.y} 
                    zIndex={item.zIndex}
                    className="z-40"
                >
                  <div title="Drag, Zoom, or Rotate">
                    <PhotoCard 
                      imageSrc={item.imageSrc} 
                      isPixelated={true} 
                      variant="cutout" 
                      scale={item.scale}
                      rotation={item.rotation}
                      onDelete={() => deleteItem(item.id)}
                      onDuplicate={() => duplicateItem(item.id)}
                      onUpdate={(changes) => updateItem(item.id, changes)}
                      onLayerChange={(action) => handleLayerChange(item.id, action)}
                    />
                  </div>
                </DraggableItem>
             ))}
         </div>
      </div>
      
    </div>
  );
};

export default App;
