import React, { useState, useEffect, useRef } from 'react';

interface DraggableItemProps {
  children: React.ReactNode;
  initialX?: number;
  initialY?: number;
  enabled?: boolean;
  className?: string;
  zIndex?: number;
}

export const DraggableItem: React.FC<DraggableItemProps> = ({ 
  children, 
  initialX = 0, 
  initialY = 0, 
  enabled = true,
  className = '',
  zIndex = 10
}) => {
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const positionStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Sync initial position only on mount or reset
    setPosition({ x: initialX, y: initialY });
  }, [initialX, initialY]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      e.preventDefault();
      
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      
      setPosition({
        x: positionStartRef.current.x + dx,
        y: positionStartRef.current.y + dy
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!enabled) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    positionStartRef.current = { ...position };
  };

  return (
    <div 
      className={`absolute ${enabled ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      style={{ 
        transform: `translate(${position.x}px, ${position.y}px)`,
        zIndex: isDragging ? 99999 : zIndex,
        touchAction: 'none'
      }}
      onMouseDown={handleMouseDown}
    >
      {children}
    </div>
  );
};
