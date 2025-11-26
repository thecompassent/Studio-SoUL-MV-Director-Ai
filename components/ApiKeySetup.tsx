
import React from 'react';

interface Props {
  onKeySelected: () => void;
}

const ApiKeySetup: React.FC<Props> = ({ onKeySelected }) => {
  const handleSelectKey = async () => {
    try {
      if ((window as any).aistudio) {
        // Opens the system dialog to select the API key
        await (window as any).aistudio.openSelectKey();
        // As per instructions, assume success after the dialog closes (race condition mitigation)
        onKeySelected();
      } else {
        alert("API Key selection is not supported in this environment.");
        // For development fallback or if aistudio is missing, we might just proceed 
        // (though in production this relies on the injected object)
        onKeySelected();
      }
    } catch (e) {
      console.error(e);
      alert("Failed to open key selection dialog.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 rounded-2xl p-8 border border-slate-800 shadow-2xl text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-500 to-amber-600"></div>
        
        <div className="w-16 h-16 bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl mx-auto mb-6 flex items-center justify-center text-yellow-500 text-3xl font-bold shadow-lg border border-slate-700">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
            </svg>
        </div>
        
        <h2 className="text-2xl font-bold text-white mb-3">API Key Required</h2>
        <p className="text-slate-400 mb-8 text-sm leading-relaxed">
          Studio SoUL을 사용하기 위해서는 Google API Key가 필요합니다.<br/>
          본인의 API Key를 선택하여 연동해주세요.
        </p>

        <button 
          onClick={handleSelectKey}
          className="w-full bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white font-bold py-3.5 rounded-lg shadow-lg shadow-amber-900/20 transition-all transform hover:scale-[1.02] active:scale-[0.98] mb-6"
        >
          Google API Key 입력 / 선택하기
        </button>

        <div className="bg-slate-950/50 rounded-lg p-4 text-xs text-slate-500 border border-slate-800/50">
          <p className="mb-2 font-semibold text-slate-400">API Key가 없으신가요?</p>
          <div className="flex flex-col gap-2">
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 text-cyan-500 hover:underline hover:text-cyan-400 transition-colors">
              <span>Google AI Studio에서 키 발급받기</span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 text-slate-500 hover:text-slate-300 transition-colors">
              <span>Billing 및 요금제 안내</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiKeySetup;
