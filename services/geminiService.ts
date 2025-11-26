
import { GoogleGenAI } from "@google/genai";
import { Character, SongConfig, StoryboardData, StoryboardSchema } from "../types";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const parseTime = (mm_ss: string): number => {
  const [m, s] = mm_ss.split(':').map(Number);
  return (m * 60) + s;
};

export const generateStoryboardPlan = async (
  allCharacters: Character[],
  songConfig: SongConfig
): Promise<StoryboardData> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Filter only selected characters
  const activeCharacters = allCharacters.filter(c => songConfig.selectedCharacterIds.includes(c.id));
  
  const characterDescriptions = activeCharacters
    .map(c => `- ${c.name}: ${c.description}`)
    .join("\n");

  const allowedDurationsString = songConfig.allowedSceneDurations.join(", ");
  
  const styleDescription = Object.entries(songConfig.styles)
    .map(([style, percent]) => `${style} (${percent}%)`)
    .join(", ");

  const { city, cityCustom, year, weather, weatherIntensity, mood, moodCustom } = songConfig.worldSettings;
  const location = city === "선택 안함" ? "" : (cityCustom || city);
  const timePeriod = year ? `Year: ${year}` : "";
  const weatherDesc = weather === "선택 안함" ? "" : `${weather} (${weatherIntensity})`;
  const moodDesc = mood === "선택 안함" ? "" : (moodCustom || mood);

  const worldContext = `
    도시/장소: ${location || "자유롭게 설정"}
    시대 배경: ${timePeriod || "현대"}
    날씨: ${weatherDesc || "자유롭게 설정"}
    분위기: ${moodDesc || "자유롭게 설정"}
  `;

  const prompt = `
    당신은 세계적인 뮤직비디오 감독입니다.
    
    프로젝트 정보:
    제목: ${songConfig.title}
    총 길이: ${songConfig.durationSeconds} 초.
    
    스타일 믹스:
    ${styleDescription || "기본 스타일"}
    
    월드 세팅:
    ${worldContext}
    
    출연진:
    ${characterDescriptions}
    
    가사:
    "${songConfig.lyrics}"
    
    지시사항:
    1. 가사와 스타일, 월드 세팅을 분석하여 전체적인 Vibe를 정의하세요.
    2. 노래를 장면(Scene)으로 나누세요. 각 장면의 길이는 반드시 [${allowedDurationsString}] 초 중 하나여야 합니다.
    3. 총 길이가 ${songConfig.durationSeconds}초와 일치하도록 구성하세요.
    4. 각 장면에 대해:
       - visualDescription: 이미지 생성용 상세 묘사 (한국어). 월드 세팅 반영 필수.
       - videoPrompt: 비디오 생성 AI용 상세 프롬프트 (한국어). 
         * 가사가 있는 경우: "캐릭터가 가사를 부르며 립싱크한다"는 내용 필수.
         * 가사가 없는 경우: 행동이나 분위기 묘사.
         * 카메라 워크, 조명, 앵글 명시.
       - transition: 전환 효과 (한국어).
       - lyricsSnippet: 해당 가사 (원문 유지). 없으면 'Instrumental'.
       - charactersInvolved: 등장 캐릭터 이름.
    
    출력은 JSON 포맷을 엄격히 준수하세요.
  `;

  const callApi = async (retryCount = 0): Promise<StoryboardData> => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: StoryboardSchema,
          systemInstruction: "당신은 뮤직비디오 디렉터입니다. JSON 형식으로 응답하세요.",
        },
      });

      const text = response.text;
      if (!text) throw new Error("No response from Gemini");
      
      const parsed = JSON.parse(text);
      
      // Post-process to add seconds for syncing
      parsed.scenes = parsed.scenes.map((s: any) => ({
        ...s,
        startTimeSeconds: parseTime(s.startTime),
        endTimeSeconds: parseTime(s.endTime)
      }));

      return parsed as StoryboardData;
    } catch (error: any) {
       if (retryCount < 1 && (error.status === 429 || error.message?.includes("RESOURCE_EXHAUSTED"))) {
           await delay(2000);
           return callApi(retryCount + 1);
       }
       throw error;
    }
  };

  return await callApi();
};

export const generateSceneImage = async (
  fullPrompt: string, 
  modelName: string, // 'gemini-2.5-flash-image' or 'gemini-3-pro-image-preview'
  style: 'photorealistic' | 'sketch',
  referenceImages: string[] = [],
  aspectRatio: string = "16:9",
  isStoryboardMode: boolean = false
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const buildParts = (prompt: string) => {
    const p: any[] = [];
    for (const imgDataUrl of referenceImages) {
        const matches = imgDataUrl.match(/^data:(.+);base64,(.+)$/);
        if (matches) {
            p.push({
                inlineData: {
                    mimeType: matches[1],
                    data: matches[2]
                }
            });
        }
    }
    p.push({ text: prompt });
    return p;
  };

  let stylePrompt = "";
  if (style === 'sketch') {
      stylePrompt = "Black and white pencil sketch style, rough lines, artistic, monochrome, high contrast, hand-drawn look.";
  } else {
      stylePrompt = "Photorealistic, cinematic lighting, highly detailed, 8k resolution, realistic textures, photograph quality.";
  }

  let promptText = "";
  
  if (isStoryboardMode) {
      promptText = `
        Create a detailed 4-panel storyboard.
        Style: ${stylePrompt}
        Split image into 4 panels: Wide, Medium, Close-up, Conclusion.
        Show camera movement.
        Aspect Ratio: ${aspectRatio}.
        
        Scene: ${fullPrompt}
        ${referenceImages.length > 0 ? "Use attached character references." : ""}
      `;
  } else {
      promptText = `
        Cinematic shot, high quality.
        Style: ${stylePrompt}
        Aspect Ratio: ${aspectRatio}.
        
        Scene: ${fullPrompt}
        ${referenceImages.length > 0 ? "Use attached character references." : ""}
      `;
  }

  const parts = buildParts(promptText);

  try {
    const config: any = {
       aspectRatio: aspectRatio === '4:3' ? '4:3' : (aspectRatio === '16:9' ? '16:9' : (aspectRatio === '9:16' ? '9:16' : '1:1'))
    };
    
    // Only Pro model supports imageSize
    if (modelName === 'gemini-3-pro-image-preview') {
        config.imageSize = '1K'; 
    }

    const response = await ai.models.generateContent({
      model: modelName, 
      contents: { parts },
      config: { imageConfig: config }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
        }
    }
    throw new Error("No image generated");
  } catch (error: any) {
    console.error("Image gen error:", JSON.stringify(error));
    
    if (error.status === 403 || error.code === 403 || error.message?.includes("PERMISSION_DENIED")) {
        throw new Error("API Key Permission Denied. Please check if your Google Cloud Project has billing enabled and the Generative AI API is turned on.");
    }
    
    throw error;
  }
};
