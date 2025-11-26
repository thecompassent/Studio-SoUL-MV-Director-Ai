import React, { useState, useEffect } from 'react';
import { AppStep, Character, SavedProject, Scene, SongConfig, StoryboardData, User, ViewMode, AspectRatio } from './types';
import CharacterLibrary from './components/CharacterLibrary';
import ProjectSetup from './components/ProjectSetup';
import CueSheet from './components/CueSheet';
import AuthScreen from './components/AuthScreen';
import Dashboard from './components/Dashboard';
import StoryboardLibrary from './components/StoryboardLibrary';
import ApiKeySetup from './components/ApiKeySetup';
import { generateStoryboardPlan } from './services/geminiService';
import { storageService } from './services/storage';

const DEFAULT_DURATION = 180;

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState<AppStep>(AppStep.SETUP_CHARACTERS);
  const [viewMode, setViewMode] = useState<ViewMode>('wizard');
  
  // Global State
  const [characters, setCharacters] = useState<Character[]>([]); 
  const [projects, setProjects] = useState<SavedProject[]>([]);

  // Current Project State
  const [songConfig, setSongConfig] = useState<SongConfig>({
    title: '',
    durationSeconds: DEFAULT_DURATION,
    lyrics: '',
    styles: {},
    allowedSceneDurations: [8, 12],
    aspectRatio: '16:9',
    worldSettings: {
        city: '선택 안함', cityCustom: '',
        year: '',
        weather: '선택 안함', weatherIntensity: 'Medium',
        mood: '선택 안함', moodCustom: ''
    },
    selectedCharacterIds: []
  });
  const [storyboardData, setStoryboardData] = useState<StoryboardData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);

  // Check for API Key presence helper
  const checkApiKey = async () => {
    if ((window as any).aistudio) {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      setHasApiKey(hasKey);
      return hasKey;
    }
    // Fallback for dev environments without the wrapper, assume true or handle differently
    // For this implementation, we default to false to force the check if wrapper exists
    return false;
  };

  // Initial Load
  useEffect(() => {
    const initApp = async () => {
      try {
        const currentUser = await storageService.getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
          await checkApiKey();
          
          const savedChars = await storageService.getCharacters();
          setCharacters(savedChars);
          const savedProjects = await storageService.getProjects();
          setProjects(savedProjects);
        }
      } finally {
        setIsLoading(false);
      }
    };
    initApp();
  }, []);

  // Persist characters whenever they change
  useEffect(() => {
    if (user) storageService.saveCharacters(characters);
  }, [characters, user]);

  const handleLogin = async (loggedInUser: User) => {
    setUser(loggedInUser);
    const hasKey = await checkApiKey();
    if (hasKey) {
        // Only load data if we might bypass key check (though UI blocks it)
        // logic below ensures data loading is fine
    }
    const savedChars = await storageService.getCharacters();
    setCharacters(savedChars);
    const savedProjects = await storageService.getProjects();
    setProjects(savedProjects);
    setViewMode('wizard');
  };

  const handleLogout = () => {
    storageService.logout();
    setUser(null);
    setHasApiKey(false);
    handleReset();
  };

  const handleApiKeySelected = () => {
    setHasApiKey(true);
  };

  const saveProject = async (currentScenes?: Scene[], silent: boolean = false, dataOverride?: StoryboardData) => {
      let projectId = currentProjectId;
      if (!projectId) {
          projectId = Date.now().toString();
          setCurrentProjectId(projectId);
      }

      // Use override if provided (for initial generation auto-save), otherwise use state
      let updatedStoryboardData = dataOverride || storyboardData;
      
      // If we have scenes (from CueSheet), update the storyboard data.
      if (currentScenes && updatedStoryboardData) {
          updatedStoryboardData = { ...updatedStoryboardData, scenes: currentScenes };
          // Only update state if we are not using an override (to avoid race conditions during initial set)
          if (!dataOverride) {
              setStoryboardData(updatedStoryboardData);
          }
      }

      // Snapshot current characters state into the project
      const projectChars = characters.filter(c => songConfig.selectedCharacterIds.includes(c.id));

      const projectToSave: SavedProject = {
          id: projectId,
          name: songConfig.title || 'Untitled Project',
          updatedAt: new Date().toISOString(),
          characters: projectChars, 
          songConfig,
          storyboardData: updatedStoryboardData,
          step: updatedStoryboardData ? AppStep.STORYBOARD : AppStep.SETUP_SONG
      };
      
      try {
          await storageService.saveProject(projectToSave);
          
          // VERIFICATION
          const updatedProjects = await storageService.getProjects();
          setProjects(updatedProjects);

          const isSaved = updatedProjects.some(p => p.id === projectId && p.updatedAt === projectToSave.updatedAt);

          if (isSaved) {
            if (!silent) alert('저장했습니다.');
          } else {
            if (!silent) alert('저장 확인에 실패했습니다. 다시 시도해주세요.');
          }
      } catch (e: any) {
          if (!silent) alert(`저장 실패: ${e.message}`);
      }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const data = await generateStoryboardPlan(characters, songConfig);
      setStoryboardData(data);
      setCurrentStep(AppStep.STORYBOARD);
      
      // Automatically save the project after generation
      await saveProject(undefined, true, data);
      
    } catch (error) {
      console.error(error);
      alert("스토리보드 생성 실패. API Key 혹은 입력을 확인하세요.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    setCurrentStep(AppStep.SETUP_CHARACTERS);
    setStoryboardData(null);
    setSongConfig({
      title: '',
      durationSeconds: DEFAULT_DURATION,
      lyrics: '',
      styles: {},
      allowedSceneDurations: [8, 12],
      aspectRatio: '16:9',
      worldSettings: {
        city: '선택 안함', cityCustom: '',
        year: '',
        weather: '선택 안함', weatherIntensity: 'Medium',
        mood: '선택 안함', moodCustom: ''
      },
      selectedCharacterIds: []
    });
    setCurrentProjectId(null);
    setViewMode('wizard');
  };

  const startNewProject = () => {
    handleReset();
    setCurrentStep(AppStep.SETUP_SONG);
    setCurrentProjectId(Date.now().toString());
  };

  const loadProject = (project: SavedProject) => {
    setCurrentProjectId(project.id);
    setSongConfig(project.songConfig);
    setStoryboardData(project.storyboardData);
    setCurrentStep(project.step);
    setViewMode('wizard');
  };

  if (isLoading) return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>;
  
  if (!user) return <AuthScreen onLogin={handleLogin} />;
  
  if (!hasApiKey) return <ApiKeySetup onKeySelected={handleApiKeySelected} />;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 shadow-md shadow-black/20">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={handleReset}>
                <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold shadow-lg shadow-cyan-500/20 group-hover:scale-110 transition-transform">S</div>
                <h1 className="font-bold hidden sm:block tracking-tight text-lg">Studio SoUL / MV Director AI</h1>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-4 text-sm font-medium">
               {viewMode === 'wizard' && (
                 <div className="flex gap-2 mr-4 border-r border-slate-700 pr-4 hidden lg:flex">
                   <span className={`px-3 py-1 rounded-full transition-colors ${currentStep === AppStep.SETUP_CHARACTERS ? 'bg-cyan-900/50 text-cyan-300 border border-cyan-500/30' : 'text-slate-500'}`}>1. Character Lib</span>
                   <span className={`px-3 py-1 rounded-full transition-colors ${currentStep === AppStep.SETUP_SONG ? 'bg-cyan-900/50 text-cyan-300 border border-cyan-500/30' : 'text-slate-500'}`}>2. Project Setup</span>
                   <span className={`px-3 py-1 rounded-full transition-colors ${currentStep === AppStep.STORYBOARD ? 'bg-cyan-900/50 text-cyan-300 border border-cyan-500/30' : 'text-slate-500'}`}>3. Cue Sheet</span>
                 </div>
               )}
               <button onClick={() => setViewMode('projects')} className={`px-2 py-1 hover:text-white transition-colors ${viewMode === 'projects' ? 'text-cyan-400' : 'text-slate-400'}`}>Projects</button>
               <button onClick={() => setViewMode('storyboards')} className={`px-2 py-1 hover:text-white transition-colors ${viewMode === 'storyboards' ? 'text-pink-400' : 'text-slate-400'}`}>Gallery</button>
               <button onClick={handleLogout} className="ml-2 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded transition-all">Logout</button>
            </div>
        </div>
      </header>

      <main className="w-full">
        {viewMode === 'projects' && (
            <div className="max-w-5xl mx-auto px-4 py-8 animate-fade-in">
                <Dashboard onNewProject={startNewProject} onLoadProject={loadProject} projects={projects} />
            </div>
        )}
        
        {viewMode === 'storyboards' && (
            <div className="w-full bg-slate-950 min-h-[calc(100vh-64px)] animate-fade-in">
                <StoryboardLibrary projects={projects} />
            </div>
        )}
        
        {viewMode === 'wizard' && (
            <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
                {currentStep === AppStep.SETUP_CHARACTERS && (
                   <div className="space-y-6">
                     <CharacterLibrary characters={characters} setCharacters={setCharacters} projects={projects} />
                     <div className="flex justify-end px-6 pt-4 border-t border-slate-800">
                       <button onClick={startNewProject} className="bg-cyan-600 hover:bg-cyan-500 text-white px-8 py-3 rounded-lg font-bold shadow-lg shadow-cyan-500/20 transform hover:translate-x-1 transition-all">프로젝트 시작하기 &rarr;</button>
                     </div>
                   </div>
                )}

                {currentStep === AppStep.SETUP_SONG && (
                  <ProjectSetup 
                    config={songConfig} 
                    setConfig={setSongConfig} 
                    characters={characters}
                    onGenerate={handleGenerate}
                    isGenerating={isGenerating}
                    onSave={() => saveProject()}
                  />
                )}

                {currentStep === AppStep.STORYBOARD && storyboardData && (
                  <CueSheet 
                    data={storyboardData} 
                    characters={characters}
                    songConfig={songConfig}
                    onReset={handleReset} 
                    onSave={(scenes) => saveProject(scenes)}
                  />
                )}
            </div>
        )}
      </main>
    </div>
  );
};

export default App;