import React from 'react';

export const PixelHouse: React.FC = () => {
  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex flex-col">
      {/* Wall Area */}
      <div className="flex-1 bg-[#FDF6E3] relative">
        {/* Striped Wallpaper Pattern */}
        <div 
            className="absolute inset-0 opacity-10" 
            style={{ 
                backgroundImage: 'linear-gradient(90deg, #000000 1px, transparent 1px)', 
                backgroundSize: '40px 100%' 
            }} 
        />
        
        {/* Pixel Art Window */}
        <div className="absolute top-10 left-10 w-32 h-32 bg-[#87CEEB] border-4 border-[#8B4513] shadow-lg">
           {/* Window Cross */}
           <div className="absolute top-1/2 left-0 w-full h-1 bg-[#8B4513] -translate-y-1/2"></div>
           <div className="absolute left-1/2 top-0 h-full w-1 bg-[#8B4513] -translate-x-1/2"></div>
           {/* Clouds */}
           <div className="absolute top-4 left-4 w-8 h-4 bg-white opacity-80 rounded-full"></div>
           <div className="absolute bottom-8 right-6 w-10 h-4 bg-white opacity-80 rounded-full"></div>
        </div>

        {/* Hanging Picture Frame */}
        <div className="absolute top-10 right-20 w-24 h-32 bg-[#FF6B6B] border-4 border-[#2D3748] shadow-md flex items-center justify-center">
            <div className="text-[8px] text-[#2D3748] text-center font-bold opacity-50">HOME<br/>SWEET<br/>HOME</div>
        </div>
      </div>

      {/* Baseboard */}
      <div className="h-4 bg-[#D4C4A8] border-t-4 border-b-4 border-black/10"></div>

      {/* Floor Area */}
      <div className="h-1/3 bg-[#8B5A2B] relative">
         {/* Wooden Floor Pattern */}
         <div 
            className="absolute inset-0 opacity-20" 
            style={{ 
                backgroundImage: `
                    linear-gradient(0deg, rgba(0,0,0,0.2) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(0,0,0,0.2) 1px, transparent 1px)
                `,
                backgroundSize: '100% 20px' // Horizontal planks
            }} 
         />
         
         {/* Rug */}
         <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-64 h-32 bg-[#2D3748] border-4 border-dashed border-[#4FD1C5] opacity-80 rounded"></div>
      </div>
    </div>
  );
};