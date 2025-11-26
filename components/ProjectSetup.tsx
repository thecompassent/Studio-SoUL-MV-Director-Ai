
import React, { useRef } from 'react';
import { Character, SongConfig, AspectRatio } from '../types';

interface Props {
  config: SongConfig;
  setConfig: (c: SongConfig) => void;
  characters: Character[];
  onGenerate: () => void;
  isGenerating: boolean;
  onSave: () => void;
}

const CITIES = ['선택 안함', 'Seoul', 'Tokyo', 'Hong Kong', 'Taipei', 'Bangkok', 'London', 'New York', 'Las Vegas', 'Paris', 'Dubai'];
const WEATHERS = ['선택 안함', 'Sunny', 'Cloudy', 'Rainy', 'Stormy', 'Snowy', 'Foggy', 'Cyberpunk Rain', 'Golden Hour', 'Blue Hour', 'Aurora', 'Sandstorm', 'Misty', 'Overcast', 'Heatwave'];
const MOODS = ['선택 안함', 'Dreamy', 'Dark', 'Energetic', 'Melancholic', 'Romantic', 'Psychedelic', 'Minimalist', 'Vintage', 'Futuristic', 'Horror'];
const STYLES = ['Action', 'Romance', 'Comic', 'Noir', 'Sci-Fi', 'Fantasy', 'Documentary', 'Musical', 'Horror', 'Cyberpunk', 'Animation'];
const DURATION_PRESETS = [
  { label: 'Fast (5s, 10s)', values: [5, 10] },
  { label: 'Standard (8s, 12s)', values: [8, 12] },
  { label: 'Cinematic (10s, 15s)', values: [10, 15] },
  { label: 'Short (6s)', values: [6] }
];

const AspectRatioIcon = ({ ratio }: { ratio: string }) => {
  let w = 16, h = 9;
  if (ratio === '4:3') { w = 12; h = 9; }
  if (ratio === '9:16') { w = 9; h = 16; }
  
  return (
    <div className="border border-current bg-white/10 rounded-sm" style={{ width: `${w * 1.5}px`, height: `${h * 1.5}px` }}></div>
  );
}

const ProjectSetup: React.FC<Props> = ({ config, setConfig, characters, onGenerate, isGenerating, onSave }) => {
  const audioInputRef = useRef<HTMLInputElement>(null);

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) {
        alert("File size exceeds 100MB");
        return;
      }
      const url = URL.createObjectURL(file);
      setConfig({ ...config, audioFileUrl: url, audioFileName: file.name });
    }
  };

  const toggleCharacter = (id: string) => {
    const current = config.selectedCharacterIds || [];
    const updated = current.includes(id) ? current.filter(cid => cid !== id) : [...current, id];
    setConfig({ ...config, selectedCharacterIds: updated });
  };

  const updateStyle = (style: string, val: number) => {
    const currentStyles = { ...config.styles };
    if (val === 0) {
      delete currentStyles[style];
    } else {
      if (Object.keys(currentStyles).length >= 5 && !currentStyles[style]) {
        alert("최대 5개의 스타일만 선택 가능합니다.");
        return;
      }
      currentStyles[style] = val;
    }
    setConfig({ ...config, styles: currentStyles });
  };

  const totalStylePercent = Object.values(config.styles).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-8 animate-fade-in p-6 bg-slate-900 rounded-2xl border border-slate-800">
      {/* 1. Casting */}
      <section>
        <h3 className="text-xl font-bold text-cyan-400 mb-4">1. 출연진 캐스팅</h3>
        {characters.length === 0 ? (
           <p className="text-slate-500">등록된 캐릭터가 없습니다. 캐릭터 라이브러리에서 캐릭터를 생성해주세요.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
            {characters.map(char => (
              <div 
                key={char.id} 
                onClick={() => toggleCharacter(char.id)}
                className={`cursor-pointer rounded-xl border-2 overflow-hidden relative transition-all ${config.selectedCharacterIds.includes(char.id) ? 'border-cyan-500 ring-2 ring-cyan-500/50' : 'border-slate-700 opacity-60 hover:opacity-100'}`}
              >
                <img src={char.imageUrl || ''} className="w-full h-32 object-cover" alt={char.name} />
                <div className="absolute bottom-0 w-full bg-black/70 p-1 text-center text-xs text-white">{char.name}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Track Info */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-xl font-bold text-cyan-400 mb-4">2. 트랙 정보</h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">노래 제목</label>
              <input type="text" className="w-full bg-slate-800 border border-slate-700 rounded p-2" 
                value={config.title} onChange={e => setConfig({...config, title: e.target.value})} />
            </div>
            <div>
              <label className="text-sm text-slate-400">총 길이 (초, Max 360)</label>
              <input type="number" max={360} className="w-full bg-slate-800 border border-slate-700 rounded p-2" 
                value={config.durationSeconds} onChange={e => setConfig({...config, durationSeconds: parseInt(e.target.value) || 0})} />
            </div>
            <div>
              <label className="text-sm text-slate-400">음원 파일 (Max 100MB)</label>
              <input type="file" ref={audioInputRef} accept="audio/*" onChange={handleAudioUpload} className="w-full text-slate-400" />
              {config.audioFileName && <p className="text-xs text-green-400 mt-1">Uploaded: {config.audioFileName}</p>}
            </div>
            <div>
              <label className="text-sm text-slate-400">가사 (Lyrics)</label>
              <textarea className="w-full h-32 bg-slate-800 border border-slate-700 rounded p-2"
                placeholder="가사를 입력하세요..." value={config.lyrics} onChange={e => setConfig({...config, lyrics: e.target.value})} />
            </div>
          </div>
        </div>

        {/* 3. Style & Format */}
        <div>
          <h3 className="text-xl font-bold text-cyan-400 mb-4">3. 스타일 및 포맷</h3>
          
          <div className="mb-6">
             <label className="text-sm text-slate-400 block mb-2">화면 비율 (Aspect Ratio)</label>
             <div className="flex gap-4">
               {['16:9', '4:3', '9:16'].map((ratio) => (
                 <button key={ratio} 
                   onClick={() => setConfig({...config, aspectRatio: ratio as AspectRatio})}
                   className={`flex items-center gap-2 px-4 py-3 rounded border transition-all ${config.aspectRatio === ratio ? 'bg-cyan-600 border-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
                 >
                   <AspectRatioIcon ratio={ratio} />
                   <span>{ratio}</span>
                 </button>
               ))}
             </div>
          </div>

          <div className="mb-6">
             <label className="text-sm text-slate-400 block mb-2">장면 길이 설정 (Scene Duration)</label>
             <select 
               className="w-full bg-slate-800 border border-slate-700 rounded p-2"
               onChange={(e) => {
                 const selected = DURATION_PRESETS.find(p => p.label === e.target.value);
                 if (selected) setConfig({...config, allowedSceneDurations: selected.values});
               }}
               value={DURATION_PRESETS.find(p => p.values[0] === config.allowedSceneDurations[0] && p.values.length === config.allowedSceneDurations.length)?.label}
             >
               {DURATION_PRESETS.map(p => <option key={p.label} value={p.label}>{p.label}</option>)}
             </select>
          </div>

          <div className="mb-6">
            <div className="flex justify-between mb-2">
               <label className="text-sm text-slate-400">연출 스타일 (Max 5, 합계: {totalStylePercent}%)</label>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto mb-4 border border-slate-800 p-2 rounded">
              {STYLES.map(style => (
                <label key={style} className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={!!config.styles[style]} 
                    onChange={e => updateStyle(style, e.target.checked ? 50 : 0)} 
                    className="accent-cyan-500"
                  />
                  {style}
                </label>
              ))}
            </div>
            {Object.entries(config.styles).map(([style, val]) => (
              <div key={style} className="flex items-center gap-2 mb-1">
                <span className="w-24 text-xs">{style}</span>
                <input type="range" min="0" max="100" value={val} onChange={e => updateStyle(style, parseInt(e.target.value))} className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500" />
                <span className="w-8 text-xs text-right">{val}%</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. World Settings */}
      <section>
        <h3 className="text-xl font-bold text-cyan-400 mb-4">4. 월드 세팅</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
           <div>
             <label className="text-xs text-slate-400">도시 (City)</label>
             <select className="w-full bg-slate-800 border border-slate-700 rounded p-2 mb-2"
               value={config.worldSettings.city} onChange={e => setConfig({...config, worldSettings: {...config.worldSettings, city: e.target.value}})}>
               {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
             </select>
             {config.worldSettings.city === '선택 안함' && 
               <input type="text" placeholder="직접 입력" className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm"
               value={config.worldSettings.cityCustom} onChange={e => setConfig({...config, worldSettings: {...config.worldSettings, cityCustom: e.target.value}})} />
             }
           </div>
           <div>
             <label className="text-xs text-slate-400">배경 연도 (Year)</label>
             <input type="text" placeholder="e.g. 2077, 1980s" className="w-full bg-slate-800 border border-slate-700 rounded p-2"
               value={config.worldSettings.year} onChange={e => setConfig({...config, worldSettings: {...config.worldSettings, year: e.target.value}})} />
           </div>
           <div>
             <label className="text-xs text-slate-400">날씨 (Weather)</label>
             <div className="flex gap-1 mb-2">
                <select className="w-2/3 bg-slate-800 border border-slate-700 rounded p-2"
                 value={config.worldSettings.weather} onChange={e => setConfig({...config, worldSettings: {...config.worldSettings, weather: e.target.value}})}>
                 {WEATHERS.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
                <select className="w-1/3 bg-slate-800 border border-slate-700 rounded p-2"
                 value={config.worldSettings.weatherIntensity} onChange={e => setConfig({...config, worldSettings: {...config.worldSettings, weatherIntensity: e.target.value as any}})}>
                 {['Light', 'Medium', 'Heavy'].map(i => <option key={i} value={i}>{i}</option>)}
                </select>
             </div>
           </div>
           <div>
             <label className="text-xs text-slate-400">분위기 (Mood)</label>
             <select className="w-full bg-slate-800 border border-slate-700 rounded p-2 mb-2"
               value={config.worldSettings.mood} onChange={e => setConfig({...config, worldSettings: {...config.worldSettings, mood: e.target.value}})}>
               {MOODS.map(m => <option key={m} value={m}>{m}</option>)}
             </select>
             {config.worldSettings.mood === '선택 안함' && 
               <input type="text" placeholder="직접 입력" className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-sm"
               value={config.worldSettings.moodCustom} onChange={e => setConfig({...config, worldSettings: {...config.worldSettings, moodCustom: e.target.value}})} />
             }
           </div>
        </div>
      </section>

      <div className="flex justify-end pt-8">
        <button 
          onClick={onGenerate} 
          disabled={isGenerating || !config.title || config.selectedCharacterIds.length === 0}
          className="bg-gradient-to-r from-pink-600 to-cyan-600 hover:from-pink-500 hover:to-cyan-500 text-white font-bold py-4 px-12 rounded-full shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 transition-all"
        >
          {isGenerating ? "AI 큐시트 생성 중..." : "큐시트 & 스토리보드 생성"}
        </button>
      </div>
    </div>
  );
};

export default ProjectSetup;
