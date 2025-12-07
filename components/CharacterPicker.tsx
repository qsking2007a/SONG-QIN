import React, { useState, useEffect } from 'react';
import { X, Users } from 'lucide-react';
import { Persona, Gender } from '../types';

interface CharacterPickerProps {
  isOpen: boolean;
  onClose: () => void;
  savedPersonas: Persona[];
  currentGender: Gender;
  onSelectPersona: (persona: Persona | null) => void; // null means auto-generate/random
  onGenerateNew: () => void; // Explicitly request a new generation
}

const CharacterPicker: React.FC<CharacterPickerProps> = ({
  isOpen,
  onClose,
  savedPersonas,
  currentGender,
  onSelectPersona,
  onGenerateNew
}) => {
  const [activeGender, setActiveGender] = useState<Gender>(currentGender);

  useEffect(() => {
    if (isOpen) {
      setActiveGender(currentGender);
    }
  }, [isOpen, currentGender]);

  if (!isOpen) return null;

  // Filter by active gender tab
  const validPersonas = savedPersonas.filter(p => p.gender === activeGender);

  return (
    <div 
      className="fixed inset-0 z-[60] flex items-start justify-end pt-16 pr-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl w-64 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 border border-slate-100 flex flex-col max-h-[60vh]"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex justify-between items-center p-3 border-b border-slate-50 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-700 uppercase">选择对话角色</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-200 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Gender Tabs */}
        <div className="flex p-1 bg-slate-100/50 mx-2 mt-2 rounded-lg shrink-0">
            <button 
                onClick={() => setActiveGender('FEMALE')}
                className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all ${activeGender === 'FEMALE' ? 'bg-white text-pink-500 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
                女性 (Wanita)
            </button>
            <button 
                onClick={() => setActiveGender('MALE')}
                className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all ${activeGender === 'MALE' ? 'bg-white text-blue-500 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
                男性 (Pria)
            </button>
        </div>

        {/* List */}
        <div className="overflow-y-auto custom-scrollbar p-2 space-y-2 flex-1">
           
           {/* Saved Personas */}
           {validPersonas.length === 0 ? (
             <div className="text-center py-4 text-slate-400 text-xs italic">
                没有保存的 {activeGender === 'MALE' ? '男性' : '女性'} 角色
                <br/>
                <span className="text-[10px] opacity-70">请在设置中创建</span>
             </div>
           ) : (
             validPersonas.map(p => (
               <button 
                  key={p.id}
                  onClick={() => { onSelectPersona(p); onClose(); }}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group text-left relative"
               >
                  <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-100">
                      {p.avatarUrl ? (
                          <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">?</div>
                      )}
                  </div>
                  <div className="min-w-0">
                      <div className="font-bold text-slate-800 text-sm truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{p.job}</div>
                  </div>
               </button>
             ))
           )}
        </div>
      </div>
    </div>
  );
};

export default CharacterPicker;