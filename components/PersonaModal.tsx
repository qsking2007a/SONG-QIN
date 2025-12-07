
import React, { useState, useEffect } from 'react';
import { User, Briefcase, Smile, ArrowLeft, ZoomIn, X, BookOpen, UserCircle, MessageSquare, Mic, Calendar, User2 } from 'lucide-react';
import { Persona } from '../types';

interface PersonaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: (starter: 'AI' | 'USER') => void;
  onRegenerate?: () => void;
  persona: Persona | null;
  isLoading?: boolean;
  onPrevious?: () => void; 
  canGoBack?: boolean;
  showActions?: boolean; // New prop to control button visibility
}

const PersonaModal: React.FC<PersonaModalProps> = ({ 
  isOpen, 
  onClose, 
  persona, 
  onConfirm,
  showActions = false // Default to false (read-only)
}) => {
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Bio Generation Logic
  const getBio = (p: Persona) => {
      if (!p) return "";
      
      // Special case for Honey
      if (p.id.includes('honey')) {
          return "来自比邻星的认知疗愈师，拥有9527年的智慧。她性格极其温和，擅长倾听与引导，致力于通过语言交流帮助人类拓展认知边界。她喜欢粉色，总是用温柔的语调说话，能治愈每一个学习者疲惫的心灵。";
      }

      // CHECK FOR CUSTOM BIO
      if (p.description && !p.description.startsWith('cute 3d claymorphism')) {
          return p.description;
      }

      const genderText = p.gender === 'MALE' ? '他' : '她';
      
      // Deterministic randomness based on ID
      const hash = p.id.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0);
      
      const intros = [
          `${p.name} 是一位生活在印尼的${p.job}。`,
          `遇见 ${p.name}，${genderText}是一名${p.age}岁的${p.job}。`,
          `这位是 ${p.name}，在${p.job}行业工作多年。`
      ];
      
      const personalities = [
          `${genderText}的性格${p.personality}，总是充满活力。`,
          `${genderText}为人${p.personality}，非常容易相处。`,
          `${genderText}有着${p.personality}的个性，深受周围朋友的喜爱。`
      ];
      
      const hobbies = [
          `平日里，${genderText}喜欢探索当地的地道美食和文化。`,
          `${genderText}热衷于结识新朋友，分享生活中的有趣故事。`,
          `工作之余，${genderText}喜欢在城市中漫步，寻找灵感。`
      ];
      
      const endings = [
          `期待与你聊聊${genderText}的见闻！`,
          `准备好与${genderText}开始一段愉快的对话了吗？`,
          `${genderText}有很多有趣的话题想和你分享。`
      ];

      const i1 = Math.abs(hash) % intros.length;
      const i2 = Math.abs(hash >> 2) % personalities.length;
      const i3 = Math.abs(hash >> 3) % hobbies.length;
      const i4 = Math.abs(hash >> 4) % endings.length;

      return `${intros[i1]} ${personalities[i2]} ${hobbies[i3]} ${endings[i4]}`;
  };

  const renderInfoItem = (label: string, value: string | number | undefined, icon: React.ReactNode, fullWidth = false) => (
      <div className={`bg-slate-50 p-3 rounded-2xl border border-slate-100 flex flex-col justify-center ${fullWidth ? 'col-span-2' : ''}`}>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              {icon}
              <span>{label}</span>
          </div>
          <div className="text-sm font-bold text-slate-800 truncate">
              {value || '-'}
          </div>
      </div>
  );

  return (
    <>
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
        <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 relative max-h-[90vh] flex flex-col">
          
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-start pointer-events-none">
             <button 
               onClick={onClose}
               className="p-2 bg-black/20 hover:bg-black/30 backdrop-blur-md rounded-full text-white transition-colors pointer-events-auto"
             >
               <ArrowLeft size={24} />
             </button>
          </div>

          {/* Body Content */}
          <div className="overflow-y-auto custom-scrollbar flex-1 bg-white relative pb-6">
             {/* Top Image Section (Half Height) */}
             <div className="relative w-full h-80 bg-slate-100">
                 {persona?.fullBodyUrl ? (
                     <div className="w-full h-full relative group cursor-pointer" onClick={() => setZoomedImage(persona.fullBodyUrl!)}>
                        <img 
                            src={persona.fullBodyUrl} 
                            alt="Full Body" 
                            className="w-full h-full object-contain object-center animate-in fade-in duration-700"
                        />
                        <div className="absolute bottom-2 right-2 p-1.5 bg-black/30 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
                            <ZoomIn size={16} />
                        </div>
                     </div>
                 ) : (
                     <div className="w-full h-full bg-indigo-50 flex items-center justify-center">
                        <User size={64} className="text-indigo-200" />
                     </div>
                 )}
                 
                 {/* Gradient Fade at bottom */}
                 <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent"></div>
                 
                 {/* Avatar Floating */}
                 <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 z-10">
                    <div 
                        className="w-24 h-24 rounded-full border-4 border-white shadow-lg bg-indigo-100 overflow-hidden cursor-pointer relative group"
                        onClick={() => persona?.avatarUrl && setZoomedImage(persona.avatarUrl)}
                    >
                        {persona?.avatarUrl ? (
                            <>
                            <img src={persona.avatarUrl} className="w-full h-full object-cover" alt="Avatar" />
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <ZoomIn size={20} className="text-white" />
                            </div>
                            </>
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-indigo-400 font-bold text-2xl">
                                {persona?.name?.[0]}
                            </div>
                        )}
                    </div>
                 </div>
             </div>

             {/* Info Section */}
             <div className="px-6 pt-12 flex flex-col items-center text-center">
                {/* Name */}
                <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2">
                    {persona?.name}
                </h2>

                {/* Structured Data Grid */}
                <div className="grid grid-cols-2 gap-3 w-full mb-6 text-left">
                    {renderInfoItem(
                        "性别 (Gender)", 
                        persona?.gender === 'MALE' ? '男 (Pria)' : '女 (Wanita)', 
                        <User2 size={12} className="text-indigo-500"/>
                    )}
                    {renderInfoItem(
                        "年龄 (Umur)", 
                        `${persona?.age} 岁`, 
                        <Calendar size={12} className="text-indigo-500"/>
                    )}
                    {renderInfoItem(
                        "职业 (Pekerjaan)", 
                        persona?.job, 
                        <Briefcase size={12} className="text-indigo-500"/>,
                        true
                    )}
                    {renderInfoItem(
                        "性格 (Sifat)", 
                        persona?.personality, 
                        <Smile size={12} className="text-indigo-500"/>,
                        true
                    )}
                </div>

                {/* Creative Bio Section */}
                <div className="w-full bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-left">
                    <div className="text-[10px] font-bold text-indigo-400 uppercase mb-3 flex items-center gap-1.5 border-b border-indigo-50 pb-2">
                        <BookOpen size={12} />
                        人物简介 (Profil Karakter)
                    </div>
                    
                    <p className="text-sm text-slate-600 leading-relaxed font-medium text-justify">
                        {persona && getBio(persona)}
                    </p>
                </div>
             </div>
          </div>

          {/* Bottom Action Buttons (Only shown if triggered from Chat) */}
          {showActions && onConfirm && (
            <div className="p-4 bg-white border-t border-slate-100 flex gap-3 shrink-0">
                 <button 
                    onClick={() => onConfirm('AI')}
                    className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-md hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                 >
                     <MessageSquare size={18} />
                     {persona?.name || '对方'}先说
                 </button>
                 <button 
                    onClick={() => onConfirm('USER')}
                    className="flex-1 py-3 bg-white text-indigo-600 border-2 border-indigo-100 rounded-xl font-bold hover:bg-indigo-50 transition-all flex items-center justify-center gap-2"
                 >
                     <Mic size={18} />
                     我先说
                 </button>
            </div>
          )}

        </div>
      </div>

      {/* Image Zoom Overlay */}
      {zoomedImage && (
          <div 
            className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-zoom-out"
            onClick={() => setZoomedImage(null)}
          >
              <button 
                onClick={() => setZoomedImage(null)}
                className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors"
              >
                  <X size={24} />
              </button>
              <img 
                src={zoomedImage} 
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" 
                alt="Zoomed Persona"
                onClick={(e) => e.stopPropagation()} // Prevent close when clicking image itself
              />
          </div>
      )}
    </>
  );
};

export default PersonaModal;
