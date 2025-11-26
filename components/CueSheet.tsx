
import React, { useState, useRef, useEffect } from 'react';
import { Scene, StoryboardData, Character, SongConfig } from '../types';
import { generateSceneImage } from '../services/geminiService';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface Props {
  data: StoryboardData;
  characters: Character[];
  songConfig: SongConfig;
  onReset: () => void;
  onSave: (scenes: Scene[], silent?: boolean) => void;
}

const CueSheet: React.FC<Props> = ({ data, characters, songConfig, onReset, onSave }) => {
  const [scenes, setScenes] = useState<Scene[]>(data.scenes);
  const [activeSceneId, setActiveSceneId] = useState<number | null>(null);
  const [selectedModel, setSelectedModel] = useState<'nano' | 'pro'>('nano');
  const [imageStyle, setImageStyle] = useState<'photorealistic' | 'sketch'>('photorealistic');
  const audioRef = useRef<HTMLAudioElement>(null);

  // Sync Audio with Scenes
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const currentTime = audioRef.current.currentTime;
      const currentScene = scenes.find(s => currentTime >= s.startTimeSeconds && currentTime < s.endTimeSeconds);
      if (currentScene && currentScene.id !== activeSceneId) {
        setActiveSceneId(currentScene.id);
        // Auto scroll to active scene? optional
      }
    }
  };

  const handleGenerateImage = async (sceneId: number, type: 'concept' | 'storyboard') => {
    const sceneIndex = scenes.findIndex(s => s.id === sceneId);
    if (sceneIndex === -1) return;

    const updatedScenes = [...scenes];
    if (type === 'concept') updatedScenes[sceneIndex].isGeneratingImage = true;
    else updatedScenes[sceneIndex].isGeneratingStoryboard = true;
    setScenes(updatedScenes);

    const scene = scenes[sceneIndex];
    // Find involved characters references
    const charRefs = characters
      .filter(c => scene.charactersInvolved.includes(c.name) && c.imageUrl)
      .map(c => c.imageUrl!);

    const modelName = selectedModel === 'nano' ? 'gemini-2.5-flash-image' : 'gemini-3-pro-image-preview';
    
    try {
      const imageUrl = await generateSceneImage(
        scene.visualDescription,
        modelName,
        imageStyle,
        charRefs,
        songConfig.aspectRatio,
        type === 'storyboard'
      );

      const finalScenes = [...scenes];
      if (type === 'concept') {
          finalScenes[sceneIndex].generatedImageUrl = imageUrl;
          finalScenes[sceneIndex].isGeneratingImage = false;
      } else {
          finalScenes[sceneIndex].storyboardImageUrl = imageUrl;
          finalScenes[sceneIndex].isGeneratingStoryboard = false;
      }
      setScenes(finalScenes);
      onSave(finalScenes, true); // Auto-save silently
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Failed to generate image.");
      
      const finalScenes = [...scenes];
      if (type === 'concept') finalScenes[sceneIndex].isGeneratingImage = false;
      else finalScenes[sceneIndex].isGeneratingStoryboard = false;
      setScenes(finalScenes);
    }
  };

  const handleDownloadImage = (e: React.MouseEvent, url: string, name: string) => {
    e.stopPropagation(); // Prevent triggering parent clicks
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
        alert("텍스트가 복사되었습니다.");
    });
  };

  const downloadPDF = async () => {
    const element = document.getElementById('cuesheet-content');
    if (!element) return;
    
    // Temporarily expand height for capture
    const originalStyle = element.style.cssText;
    element.style.height = 'auto';
    element.style.overflow = 'visible';

    const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#0f172a' });
    const imgData = canvas.toDataURL('image/png');
    
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`${songConfig.title}_cuesheet.pdf`);

    element.style.cssText = originalStyle;
  };

  return (
    <div className="pb-20">
      {/* Top Bar */}
      <div className="sticky top-16 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-700 p-4 flex flex-col md:flex-row items-center justify-between gap-4">
         <div>
            <h2 className="font-bold text-xl">{songConfig.title}</h2>
            <p className="text-xs text-slate-400">Overall Vibe: {data.overallVibe}</p>
         </div>
         
         <div className="flex flex-wrap items-center gap-4">
             {/* Style Selector */}
             <select 
               value={imageStyle} 
               onChange={(e) => setImageStyle(e.target.value as 'photorealistic' | 'sketch')}
               className="bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
             >
                <option value="photorealistic">Photorealistic</option>
                <option value="sketch">B&W Sketch</option>
             </select>

             {/* Model Selector */}
             <div className="flex flex-col">
                <select 
                  value={selectedModel} 
                  onChange={(e) => setSelectedModel(e.target.value as 'nano' | 'pro')}
                  className="bg-slate-800 border border-slate-700 rounded p-2 text-sm text-white"
                >
                    <option value="nano">Nano Banana (Fast)</option>
                    <option value="pro">Gemini 3.0 Pro (High Quality, Paid)</option>
                </select>
             </div>

             {songConfig.audioFileUrl && (
               <audio 
                 ref={audioRef}
                 controls 
                 src={songConfig.audioFileUrl} 
                 onTimeUpdate={handleTimeUpdate}
                 className="h-8 w-64"
               />
             )}
         </div>
      </div>

      <div id="cuesheet-content" className="p-4 space-y-6">
         {scenes.map((scene) => (
           <div 
             key={scene.id} 
             className={`grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-900 border rounded-xl p-4 transition-all ${activeSceneId === scene.id ? 'border-cyan-500 shadow-lg shadow-cyan-900/50' : 'border-slate-800'}`}
           >
             {/* Left: Concept Image */}
             <div className="lg:col-span-3 flex flex-col gap-2">
                <div className="aspect-video bg-black rounded-lg overflow-hidden relative border border-slate-700 group">
                   {scene.generatedImageUrl ? (
                     <>
                        <img src={scene.generatedImageUrl} className="w-full h-full object-cover" alt="Concept" />
                        <div className="absolute top-2 right-2 flex gap-1 z-10">
                           <button 
                             onClick={(e) => handleDownloadImage(e, scene.generatedImageUrl!, `${songConfig.title}_scene${scene.id}_concept.png`)}
                             className="bg-cyan-600 text-white p-1.5 rounded-md shadow-lg hover:bg-cyan-500 transition-colors border border-cyan-400/50"
                             title="Download Image"
                           >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M12 9.75v10.5m0 0L7.5 15.75M12 20.25l4.5-4.5M3 16.5V2.25" />
                              </svg>
                           </button>
                        </div>
                     </>
                   ) : (
                     <div className="w-full h-full flex flex-col items-center justify-center text-slate-600">
                        <span>No Concept Image</span>
                     </div>
                   )}
                   <button 
                     onClick={() => handleGenerateImage(scene.id, 'concept')}
                     disabled={scene.isGeneratingImage}
                     className={`absolute inset-0 flex items-center justify-center transition-opacity text-white font-bold ${scene.generatedImageUrl ? 'bg-black/60 opacity-0 group-hover:opacity-100' : 'bg-transparent'}`}
                   >
                     {scene.isGeneratingImage ? "Generating..." : (scene.generatedImageUrl ? "Regenerate" : "Generate Concept")}
                   </button>
                </div>
                <div className="text-center">
                    <span className="text-xs font-mono text-cyan-400 bg-cyan-950 px-2 py-1 rounded">{scene.startTime} - {scene.endTime} ({scene.duration}s)</span>
                </div>
             </div>

             {/* Middle: Info */}
             <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 text-center">
                   <p className="text-sm text-slate-400 mb-1">Lyrics</p>
                   <p className="text-lg font-serif italic text-white">"{scene.lyricsSnippet}"</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                   <div className="text-sm">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-slate-500 block">Visual Description</span>
                        <button onClick={() => copyToClipboard(scene.visualDescription)} className="text-xs flex items-center gap-1 text-cyan-400 hover:text-cyan-300 bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-900">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
                          </svg>
                          Copy
                        </button>
                      </div>
                      <p className="text-slate-300 bg-slate-800/50 p-2 rounded h-24 overflow-y-auto text-xs">{scene.visualDescription}</p>
                   </div>
                   <div className="text-sm">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-slate-500 block">Video Prompt</span>
                        <button onClick={() => copyToClipboard(scene.videoPrompt)} className="text-xs flex items-center gap-1 text-cyan-400 hover:text-cyan-300 bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-900">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
                          </svg>
                          Copy
                        </button>
                      </div>
                      <textarea 
                        className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-xs text-cyan-300 h-24"
                        value={scene.videoPrompt}
                        onChange={(e) => {
                           const updated = scenes.map(s => s.id === scene.id ? { ...s, videoPrompt: e.target.value } : s);
                           setScenes(updated);
                        }}
                      />
                   </div>
                </div>
             </div>

             {/* Right/Bottom: Storyboard */}
             <div className="lg:col-span-3 flex flex-col gap-2">
                <div className={`aspect-[${songConfig.aspectRatio.replace(':','/')}] bg-black rounded-lg overflow-hidden relative border border-slate-700 group`}>
                   {scene.storyboardImageUrl ? (
                     <>
                        <img src={scene.storyboardImageUrl} className="w-full h-full object-contain" alt="Storyboard" />
                         <div className="absolute top-2 right-2 flex gap-1 z-10">
                           <button 
                             onClick={(e) => handleDownloadImage(e, scene.storyboardImageUrl!, `${songConfig.title}_scene${scene.id}_storyboard.png`)}
                             className="bg-pink-600 text-white p-1.5 rounded-md shadow-lg hover:bg-pink-500 transition-colors border border-pink-400/50"
                             title="Download Image"
                           >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M12 9.75v10.5m0 0L7.5 15.75M12 20.25l4.5-4.5M3 16.5V2.25" />
                              </svg>
                           </button>
                        </div>
                     </>
                   ) : (
                     <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs text-center p-2">
                        4-Panel Storyboard<br/>(Not Generated)
                     </div>
                   )}
                </div>
                <button 
                  onClick={() => handleGenerateImage(scene.id, 'storyboard')}
                  disabled={scene.isGeneratingStoryboard}
                  className="w-full bg-pink-600 hover:bg-pink-500 disabled:bg-slate-700 text-white py-2 rounded-lg text-sm font-bold shadow-lg shadow-pink-500/20"
                >
                   {scene.isGeneratingStoryboard ? "Generating Storyboard..." : (scene.storyboardImageUrl ? "Regenerate Storyboard" : "제작 (Create Storyboard)")}
                </button>
             </div>
           </div>
         ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 p-4 flex justify-between items-center px-8 z-50">
         <button onClick={onReset} className="text-slate-400 hover:text-white">Exit</button>
         <div className="flex gap-4">
             <button onClick={() => onSave(scenes)} className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg">프로젝트 저장</button>
             <button onClick={downloadPDF} className="bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-2 rounded-lg font-bold">PDF 다운로드</button>
         </div>
      </div>
    </div>
  );
};

export default CueSheet;
