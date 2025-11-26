
import React from 'react';
import { SavedProject } from '../types';

interface Props {
  onNewProject: () => void;
  onLoadProject: (p: SavedProject) => void;
  projects: SavedProject[];
}

const Dashboard: React.FC<Props> = ({ onNewProject, onLoadProject, projects }) => {
  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
         <h2 className="text-2xl font-bold">프로젝트 라이브러리</h2>
         <button onClick={onNewProject} className="bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-2 rounded-lg shadow-lg shadow-cyan-500/20">
            + 새 프로젝트
         </button>
       </div>

       {projects.length === 0 ? (
         <div className="text-center py-20 bg-slate-900 rounded-xl border border-slate-800 text-slate-500">
            생성된 프로젝트가 없습니다.
         </div>
       ) : (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map(p => (
              <div key={p.id} className="bg-slate-800 p-6 rounded-xl border border-slate-700 hover:border-cyan-500 transition-all group">
                 <div className="flex justify-between mb-2">
                    <h3 className="font-bold text-lg text-white">{p.name}</h3>
                    <span className="text-xs text-slate-500">{new Date(p.updatedAt).toLocaleDateString()}</span>
                 </div>
                 <p className="text-sm text-slate-400 mb-4 line-clamp-2">
                    {p.songConfig.lyrics.substring(0, 100)}...
                 </p>
                 <div className="flex justify-between items-center">
                    <span className="text-xs bg-slate-700 px-2 py-1 rounded text-slate-300">{p.characters.length} Character(s)</span>
                    <button onClick={() => onLoadProject(p)} className="text-cyan-400 hover:text-white font-medium text-sm">
                       열기 &rarr;
                    </button>
                 </div>
              </div>
            ))}
         </div>
       )}
    </div>
  );
};

export default Dashboard;
