import React, { useEffect, useState, useRef } from 'react';
import { Power, GripVertical } from 'lucide-react';
import { getApiStatus, toggleApiAccess, subscribeToApiStatus } from '../services/geminiService';

const ApiControl: React.FC = () => {
  const [status, setStatus] = useState(getApiStatus());
  
  // Position State
  const [position, setPosition] = useState({ x: window.innerWidth - 140, y: window.innerHeight - 150 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const hasMoved = useRef(false);

  useEffect(() => {
    const unsubscribe = subscribeToApiStatus(() => {
        setStatus(getApiStatus());
    });
    return unsubscribe;
  }, []);

  // --- Drag Logic ---

  const handleStart = (clientX: number, clientY: number) => {
    setIsDragging(true);
    hasMoved.current = false;
    dragStartPos.current = {
      x: clientX - position.x,
      y: clientY - position.y
    };
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDragging) return;
    hasMoved.current = true;
    
    // Calculate new position
    let newX = clientX - dragStartPos.current.x;
    let newY = clientY - dragStartPos.current.y;

    // Simple boundary check (keep somewhat on screen)
    const maxX = window.innerWidth - 50;
    const maxY = window.innerHeight - 50;
    
    newX = Math.min(Math.max(0, newX), maxX);
    newY = Math.min(Math.max(0, newY), maxY);

    setPosition({ x: newX, y: newY });
  };

  const handleEnd = () => {
    setIsDragging(false);
  };

  // Mouse Events
  const onMouseDown = (e: React.MouseEvent) => {
    handleStart(e.clientX, e.clientY);
  };
  
  // Touch Events
  const onTouchStart = (e: React.TouchEvent) => {
    handleStart(e.touches[0].clientX, e.touches[0].clientY);
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onMouseUp = () => handleEnd();
    const onTouchMove = (e: TouchEvent) => {
        // Prevent scrolling while dragging
        if(isDragging) e.preventDefault(); 
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchEnd = () => handleEnd();

    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd);
    }

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [isDragging]);

  const handleClick = () => {
    if (!hasMoved.current) {
      toggleApiAccess();
    }
  };

  const remaining = Math.max(0, status.limit - status.usage);
  const isLow = remaining < 10;

  return (
    <div 
      style={{ 
        left: `${position.x}px`, 
        top: `${position.y}px`,
        touchAction: 'none' 
      }}
      className="fixed z-[100] select-none"
    >
      <div 
        onMouseDown={onMouseDown}
        onTouchStart={onTouchStart}
        onClick={handleClick}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-full shadow-xl cursor-move transition-colors
          border border-white/20 backdrop-blur-sm active:scale-95
          ${status.enabled 
            ? 'bg-emerald-600/90 text-white shadow-emerald-900/20' 
            : 'bg-slate-800/90 text-slate-400 shadow-slate-900/20'}
        `}
      >
        {/* Drag Handle Icon */}
        <GripVertical size={14} className="opacity-50" />

        {/* Status Icon */}
        <Power size={14} className={status.enabled ? 'text-white' : 'text-slate-500'} />
        
        {/* Compact Stats: Used / Limit */}
        <div className="flex flex-col leading-none ml-1">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                API {status.enabled ? 'ON' : 'OFF'}
            </span>
            <div className="flex items-center gap-1 text-xs font-mono font-bold">
                <span className={status.enabled ? (isLow ? 'text-red-300' : 'text-emerald-200') : 'text-slate-500'}>
                    {status.usage}
                </span>
                <span className="opacity-40">/</span>
                <span className="opacity-60">{status.limit}</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ApiControl;