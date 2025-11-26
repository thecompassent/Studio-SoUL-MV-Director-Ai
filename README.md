# Studio SoUL MV Director AI

[![GitHub stars](https://img.shields.io/github/stars/thecompassent/Studio-SoUL-MV-Director-Ai?style=social)](https://github.com/thecompassent/Studio-SoUL-MV-Director-Ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
![Python](https://img.shields.io/badge/python-3.11%2B-blue)
![Streamlit](https://img.shields.io/badge/Built%20with-Streamlit-red)

> **“캐릭터 + 음원 + 가사만 넣으면 끝.”**  
> 당신이 상상한 그 뮤직비디오를 AI가 **5분 안에** 큐시트 + 스토리보드 + 영상 프롬프트까지 완성해주는  
> **올인원 MV 감독 전용 웹 앱**입니다.  
> 이제 누구나 길이가 긴 AI 뮤직비디오를 만들 수 있습니다.

### 데모 영상 (1분)
https://www.instagram.com/reel/DRdfvVyD_Ju/
https://www.threads.com/@mixbysoul/post/DRdct-Kks3o?xmt=AQF0c4hlS8E-jYcjFLLzL3xb0iAzNRniq4V2bPgb-Qa6HUdCXEL8qIDbHD1AkpCWoAuJYCc&slof=1

### 핵심 기능
- 캐릭터 라이브러리 무제한 저장 (프로필 이미지 참조 생성)  
- 음원 업로드 → 자동 가사 타임라인 동기화 (최대 360초)  
- 연출 스타일 최대 5개 혼합 (퍼센트 슬라이더 + 실시간 합계 표시)  
- 도시, 시대, 날씨, 분위기 풀 옵션 컨트롤  
- Gemini 3.0 Pro Image FX ↔ Nano Banana 실시간 모델 전환  
- 가사에 맞춘 립싱크/동작 자동 제안 프롬프트 생성  
- 4컷 상세 스토리보드 한 장 출력 (16:9 · 9:16 · 4:3 선택 가능)  
- 씬 길이 자유 선택 (5, 6, 8, 10, 12, 15초)  
- 프로젝트 저장/불러오기 + PDF 일체형 내보내기  

### 설치 방법 (로컬 실행)

```bash
git clone https://github.com/thecompassent/Studio-SoUL-MV-Director-Ai.git
cd Studio-SoUL-MV-Director-Ai

python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt

# API 키 설정
cp .env.example .env
# .env 파일에 아래 키 입력
GOOGLE_AI_API_KEY=your_gemini_key_here
NANOBANANA_API_KEY=your_nanobanana_key_here   # 선택사항

streamlit run 🏠_Home.py
사용법 (유저를 위한 30초 가이드)

처음 접속 → 회원가입 → 로그인
왼쪽 사이드바 → “캐릭터 생성” → 영상에 나올 캐릭터 만들어 라이브러리에 저장
“새 프로젝트” → 음원 업로드 (100MB 이하)
가사 텍스트박스에 붙여넣기 or 자동 추출
연출 스타일 슬라이더 조절 (예: Cyberpunk 70% + 로맨틱 20% + 액션 10%)
도시: 서울 / 시대: 2025 / 날씨: Neon Rain Medium / 분위기: Electric Dream
“큐시트 생성” 클릭 → 가사 타임라인에 맞춰 20~30개 씬 자동 생성
원하는 씬 클릭 → “스토리보드 제작” → 4컷 상세 보드 한 장 뚝딱!
우측 상단 “PDF 다운로드” 또는 “프로젝트 저장”
저장된 프로젝트는 다음 로그인 때 언제든 불러와서 이어서 작업 가능!

폴더 구조 (예정)
textStudio-SoUL-MV-Director-Ai/
├── 🏠_Home.py
├── pages/
│   ├── 1_캐릭터_라이브러리.py
│   ├── 2_새_프로젝트.py
│   ├── 3_마이_프로젝트.py
│   └── 4_설정.py
├── assets/          # 아이콘, 샘플 이미지
├── data/            # 사용자 데이터 (자동 생성)
├── utils/           # 프롬프트 엔진, 이미지 생성 래퍼 등
└── requirements.txt
라이선스

만든 사람
SoUL from Seoul
Instagram: @mixbysoul
threads.com : @mixbysoul
Contact : soulnation@gmail.com 

https://github.com/thecompassent/Studio-SoUL-MV-Director-Ai
