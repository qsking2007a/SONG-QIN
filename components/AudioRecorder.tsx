
import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { Mic, Square } from 'lucide-react';

export interface AudioRecorderHandle {
    startRecording: () => void;
    stopRecording: () => void;
}

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  isProcessing: boolean;
  size?: 'default' | 'large';
  disabled?: boolean; // New prop to visually disable the button
}

const AudioRecorder = forwardRef<AudioRecorderHandle, AudioRecorderProps>(({ onRecordingComplete, isProcessing, size = 'default', disabled = false }, ref) => {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  // Expose methods to parent
  useImperativeHandle(ref, () => ({
    startRecording: () => {
        if (!isRecording && !isProcessing) {
            startRecording();
        }
    },
    stopRecording: () => {
        if (isRecording) {
            stopRecording();
        }
    }
  }));

  useEffect(() => {
    return () => {
      // Cleanup
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' }); // webm is standard for MediaRecorder
        onRecordingComplete(blob);
        stream.getTracks().forEach(track => track.stop()); // Stop mic usage
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("无法访问麦克风。请检查权限设置。");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const buttonSize = size === 'large' ? 'w-24 h-24' : 'w-16 h-16';
  const iconSize = size === 'large' ? 'w-10 h-10' : 'w-8 h-8';
  const textPosition = size === 'large' ? 'mt-28' : 'mt-20';

  return (
    <div className="flex justify-center items-center py-2 relative">
      <button
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isProcessing || disabled}
        className={`
          flex items-center justify-center ${buttonSize} rounded-full shadow-lg transition-all duration-200
          ${isProcessing || disabled ? 'bg-slate-300 cursor-not-allowed opacity-50' : 
            isRecording ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-emerald-600 hover:bg-emerald-700'}
        `}
      >
        {isRecording ? (
          <Square className={`${iconSize} text-white`} />
        ) : (
          <Mic className={`${iconSize} text-white`} />
        )}
      </button>
      {isRecording && <span className={`absolute ${textPosition} text-sm text-red-500 font-medium`}>录音中...</span>}
    </div>
  );
});

export default AudioRecorder;
