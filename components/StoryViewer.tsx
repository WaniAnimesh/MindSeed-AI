import React, { useState, useEffect, useRef } from 'react';
import { StorySegment } from '../types';
import Button from './ui/Button';

interface StoryViewerProps {
  segments: StorySegment[];
  onComplete: () => void;
}

const StoryViewer: React.FC<StoryViewerProps> = ({ segments, onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const currentSegment = segments[currentIndex];

  useEffect(() => {
    // Auto-play audio when slide changes if already playing
    if (isPlaying) {
      playAudio(currentSegment.audioBase64);
    } else if (currentIndex === 0 && currentSegment.audioBase64) {
       // Optional: Auto-play first slide
       // playAudio(currentSegment.audioBase64);
       // setIsPlaying(true);
    }

    return () => stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch (e) {
        // ignore errors if already stopped
      }
      sourceNodeRef.current = null;
    }
  };

  const playAudio = async (base64Audio?: string) => {
    if (!base64Audio) return;

    stopAudio();

    if (!audioContextRef.current) {
      // Gemini TTS typically uses 24000Hz
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const ctx = audioContextRef.current;
    
    // Decode Base64
    const binaryString = window.atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    
    try {
      // Gemini TTS returns raw PCM data (16-bit little-endian, 24kHz, mono)
      // We cannot use ctx.decodeAudioData() because there is no file header (WAV/MP3).
      
      const pcmData = new Int16Array(bytes.buffer);
      const numChannels = 1;
      const sampleRate = 24000;
      
      const audioBuffer = ctx.createBuffer(numChannels, pcmData.length, sampleRate);
      const channelData = audioBuffer.getChannelData(0);
      
      // Convert Int16 to Float32 [-1.0, 1.0]
      for (let i = 0; i < pcmData.length; i++) {
          channelData[i] = pcmData[i] / 32768.0;
      }

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
         // Auto-advance logic could go here
         if (currentIndex < segments.length - 1) {
            // Optional: Auto advance
            // handleNext();
         } else {
             setIsPlaying(false);
         }
      };
      source.start(0);
      sourceNodeRef.current = source;
    } catch (e) {
      console.error("Error decoding audio", e);
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopAudio();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      playAudio(currentSegment.audioBase64);
    }
  };

  const handleNext = () => {
    if (currentIndex < segments.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  // --- DOWNLOAD LOGIC ---

  const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  const createWavHeader = (numSamples: number, sampleRate: number) => {
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = numSamples * numChannels * (bitsPerSample / 8);
    const chunkSize = 36 + dataSize;

    const buffer = new ArrayBuffer(44);
    const view = new DataView(buffer);

    // RIFF chunk descriptor
    writeString(view, 0, 'RIFF');
    view.setUint32(4, chunkSize, true);
    writeString(view, 8, 'WAVE');

    // fmt sub-chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, numChannels, true); // NumChannels
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, byteRate, true); // ByteRate
    view.setUint16(32, blockAlign, true); // BlockAlign
    view.setUint16(34, bitsPerSample, true); // BitsPerSample

    // data sub-chunk
    writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    return buffer;
  };

  const handleDownload = () => {
    // 1. Generate Text File
    const fullText = segments.map((s, i) => `Part ${i + 1}:\n${s.text}`).join('\n\n');
    const textBlob = new Blob([fullText], { type: 'text/plain' });
    const textUrl = URL.createObjectURL(textBlob);
    
    const textLink = document.createElement('a');
    textLink.href = textUrl;
    textLink.download = 'MindManifest_Script.txt';
    document.body.appendChild(textLink);
    textLink.click();
    document.body.removeChild(textLink);
    URL.revokeObjectURL(textUrl);

    // 2. Generate Audio File (WAV)
    // Collect all PCM data
    const allPcmChunks: Int16Array[] = [];
    let totalLength = 0;

    segments.forEach(seg => {
      if (seg.audioBase64) {
        const binaryString = window.atob(seg.audioBase64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        // Create view on the buffer
        const pcm16 = new Int16Array(bytes.buffer);
        allPcmChunks.push(pcm16);
        totalLength += pcm16.length;
      }
    });

    if (totalLength === 0) return;

    // Merge chunks
    const mergedBuffer = new Int16Array(totalLength);
    let offset = 0;
    allPcmChunks.forEach(chunk => {
      mergedBuffer.set(chunk, offset);
      offset += chunk.length;
    });

    // Create WAV Header (24kHz for Gemini TTS)
    const wavHeader = createWavHeader(mergedBuffer.length, 24000);
    
    // Combine Header + Data
    const wavBlob = new Blob([wavHeader, mergedBuffer], { type: 'audio/wav' });
    const wavUrl = URL.createObjectURL(wavBlob);
    
    const audioLink = document.createElement('a');
    audioLink.href = wavUrl;
    audioLink.download = 'MindManifest_Session.wav';
    document.body.appendChild(audioLink);
    audioLink.click();
    document.body.removeChild(audioLink);
    URL.revokeObjectURL(wavUrl);
  };

  return (
    <div className="w-full max-w-4xl mx-auto min-h-[80vh] flex flex-col items-center justify-center animate-fade-in pb-10">
      
      {/* Visual Container */}
      <div className="relative w-full aspect-square md:aspect-video rounded-2xl overflow-hidden shadow-2xl shadow-gold-500/10 border border-white/10 mb-8 group">
         {currentSegment.imageUrl ? (
            <img 
              src={currentSegment.imageUrl} 
              alt={currentSegment.imagePrompt}
              className="w-full h-full object-cover transition-transform duration-[20s] ease-linear transform scale-100 group-hover:scale-110" // Simple Ken Burns effect
            />
         ) : (
            <div className="w-full h-full bg-void-800 flex items-center justify-center">
              <span className="text-gray-600">Generating Reality...</span>
            </div>
         )}
         
         {/* Text Overlay */}
         <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void-900 via-void-900/80 to-transparent p-8 md:p-12">
            <p className="text-lg md:text-xl lg:text-2xl font-serif text-white leading-relaxed drop-shadow-md">
              {currentSegment.text}
            </p>
         </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-6">
        <Button variant="secondary" onClick={handlePrev} disabled={currentIndex === 0}>
          Previous
        </Button>

        <button 
          onClick={togglePlay}
          className="w-16 h-16 rounded-full bg-gold-500 text-void-900 flex items-center justify-center hover:scale-105 transition-transform shadow-[0_0_30px_rgba(212,175,55,0.4)]"
        >
          {isPlaying ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
              <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 01.75-.75H9a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H7.5a.75.75 0 01-.75-.75V5.25zm7.5 0A.75.75 0 0115 4.5h1.5a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H15a.75.75 0 01-.75-.75V5.25z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 ml-1">
              <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        <Button variant="secondary" onClick={handleNext}>
          {currentIndex === segments.length - 1 ? 'Complete' : 'Next'}
        </Button>
      </div>

      <div className="mt-4 flex gap-2 w-full max-w-lg justify-center">
        {segments.map((_, idx) => (
          <div 
            key={idx} 
            className={`h-1 rounded-full transition-all duration-300 ${idx === currentIndex ? 'w-8 bg-gold-500' : 'w-2 bg-gray-700'}`} 
          />
        ))}
      </div>

      {/* Download Action */}
      <div className="mt-10">
        <button 
          onClick={handleDownload}
          className="text-gold-500/70 hover:text-gold-500 text-sm font-display tracking-widest uppercase transition-colors border-b border-gold-500/20 hover:border-gold-500 pb-1"
        >
          Save for Daily Repetition (Text & Audio)
        </button>
      </div>
    </div>
  );
};

export default StoryViewer;