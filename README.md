# VideoTyping 🎬⌨️

YouTube 동영상의 자막을 추출하여 영상 재생과 함께 실시간으로 타이핑 및 섀도잉(Shadowing) 연습을 할 수 있는 풀스택 웹 애플리케이션입니다.

---

## ⚡ 빠른 시작: 한 번에 실행하기 (Simultaneous Run)

백엔드와 프론트엔드를 한 번에 실행하는 두 가지 방법을 지원합니다.

### 방법 1. 루트에서 npm 명령어로 실행 (단일 터미널 통합 실행 - 권장)

VS Code 터미널 또는 명령 프롬프트에서 `videoTyping` 루트 경로로 이동한 뒤 아래 명령어를 실행합니다.

```bash
# 프로젝트 루트 (C:\web_study\vscode_workspace\videoTyping)
npm run dev
```

- `concurrently`를 통해 **하나의 터미널**에서 백엔드(`[backend]`)와 프론트엔드(`[frontend]`) 로그를 색상별로 동시에 확인할 수 있습니다.
- 종료 시 터미널에서 `Ctrl + C`를 누르고 `Y`를 입력하면 두 서버가 모두 종료됩니다.

---

### 방법 2. 배치 파일로 실행 (개별 창 실행)

- **더블 클릭**: 파일 탐색기에서 `videoTyping` 폴더 안의 **`start-dev.bat`** 파일을 더블 클릭합니다.
- **터미널 실행**:
  ```cmd
  .\start-dev.bat
  ```
- 백엔드(FastAPI)와 프론트엔드(Next.js)가 **각각 별도의 명령 프롬프트 창**으로 동시에 실행됩니다.

---

## 🌐 접속 정보 (URLs)

| 서비스 | 주소 | 비고 |
| :--- | :--- | :--- |
| **프론트엔드 웹 UI** | [http://localhost:3000](http://localhost:3000) | Next.js 대시보드 및 학습 화면 |
| **백엔드 API 서버** | [http://localhost:8000](http://localhost:8000) | FastAPI 백엔드 엔드포인트 |
| **Swagger API 문서** | [http://localhost:8000/docs](http://localhost:8000/docs) | 대화형 API 테스트 및 명세 |
| **백엔드 상태 점검** | [http://localhost:8000/health](http://localhost:8000/health) | 헬스 체크 엔드포인트 |

---

## 🛠️ 개별 수동 실행 방법 (Manual Run)

터미널을 2개 열어 각각 실행하고 싶은 경우 아래 명령어를 순서대로 사용합니다.

### 1. 백엔드 (FastAPI) 실행
```bash
# 1) backend 디렉터리로 이동
cd backend

# 2) 가상환경 활성화 (Windows PowerShell 기준)
.venv\Scripts\Activate.ps1
# (CMD 콘솔인 경우: .venv\Scripts\activate.bat)

# 3) FastAPI 개발 서버 구동 (자동 리로드 포함)
uvicorn app.main:app --reload --port 8000
```

### 2. 프론트엔드 (Next.js) 실행
```bash
# 1) frontend 디렉터리로 이동
cd frontend

# 2) Next.js 개발 서버 구동
npm run dev
```

---

## 📁 프로젝트 구조 (Project Structure)

```text
videoTyping/
├── package.json              # 루트 스크립트 (concurrently 기반 동시 실행)
├── start-dev.bat             # 윈도우 원클릭 동시 실행 스크립트
├── .gitignore                # Git 제외 파일 목록
├── README.md                 # 프로젝트 통합 설명서
│
├── backend/                  # FastAPI 백엔드 서버
│   ├── app/
│   │   ├── services/         # YouTube 자막 추출 비즈니스 로직
│   │   ├── config.py         # 환경 설정 (포트, CORS Origins 등)
│   │   ├── main.py           # FastAPI 애플리케이션 진입점 및 라우트
│   │   └── schemas.py        # 요청/응답 Pydantic 데이터 모델
│   ├── .env                  # 환경 변수 (PORT=8000, ALLOWED_ORIGINS 등)
│   ├── requirements.txt      # Python 의존성 목록
│   └── .venv/                # Python 가상환경
│
└── frontend/                 # Next.js 프론트엔드 클라이언트
    ├── app/                  # App Router 페이지 (/ 및 /watch)
    ├── components/           # UI 컴포넌트
    ├── lib/                  # 백엔드 API 통신 및 유틸리티
    ├── types/                # TypeScript 타입 정의
    └── package.json          # 프론트엔드 의존성 및 Next.js 스크립트
```

---

## ⚙️ 최초 환경 설정 가이드 (Setup)

새로운 환경에 프로젝트를 처음 세팅하거나 패키지를 재설치해야 하는 경우 진행합니다.

### 1. 루트 패키지 설치
```bash
cd videoTyping
npm install
```

### 2. 백엔드 환경 설정
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 3. 프론트엔드 패키지 설치
```bash
cd frontend
npm install
```

---

## ⌨️ 타이핑 학습 단축키 및 편의 기능

문장 타이핑 및 섀도잉 학습 중 마우스 조작 없이 키보드만으로 빠르게 연습할 수 있습니다.

| 키 (Shortcut) | 동작 설명 |
| :--- | :--- |
| <kbd>Ctrl</kbd> | **현재 문장 다시 듣기**: 입력 중 언제든지 현재 문장 구간을 처음부터 다시 재생합니다. |
| <kbd>Enter</kbd> | **정답 확인**: 입력한 단어들을 검사합니다. 정답일 경우 다음 문장으로 자동 이동합니다. |
| **단어 완성 시 자동 이동** | 빈칸 채우기 모드에서 정답 단어를 올바르게 입력하면 **다음 빈칸 칸으로 즉시 자동 이동**합니다. |
| <kbd>Space</kbd> / <kbd>Tab</kbd> | 다음 빈칸 입력창으로 수동 포커스 이동 |
| <kbd>Backspace</kbd> | 빈칸이 비어있는 상태에서 누르면 이전 빈칸 입력창으로 포커스 이동 |

---

## 📖 모르는 단어 저장 & CSV 단어장 추출

타이핑 연습 중 모르는 단어를 북마크하고 단어장 관리 및 CSV 파일로 다운로드할 수 있습니다.

- **단어 북마크 (수집)**:
  - **문장 내 단어 직접 클릭**: 문장 영역에 보이는 단어를 클릭하면 즉시 단어장에 저장/삭제됩니다.
  - **빈칸/입력 단어 저장**: 빈칸 입력창에 단어가 채워졌을 때(또는 정답 보기 후) 단어를 더블클릭하거나 단어 옆 북마크 아이콘(🔖)을 클릭하여 단어장에 추가할 수 있습니다. (통받아쓰기 모드는 단어 더블클릭 시 저장)
  - 문제 풀이 전 정답 노출을 방지하기 위해 별도의 단어 칩 목록 없이 입력 영역에서 직접 클릭하여 수집합니다.
- **내 단어장 확인 (`Navbar > 단어장`)**:
  - 각 단어의 **넘버링(번호)**, 단어, 해당 단어가 쓰인 **예문 문장**, 발음 듣기(TTS), 저장 일시를 한눈에 볼 수 있습니다.
  - 불필요한 리소스 낭비와 외부 이탈을 방지하기 위해 단어장 내 영상 재생 링크는 제거하여 가볍고 깔끔한 학습 환경을 제공합니다.
  - 검색창을 통해 수집한 단어 및 예문을 검색할 수 있습니다.
- **CSV 내보내기**:
  - `CSV 내보내기` 버튼을 누르면 번호, 단어, 예문 문장, 저장 일시가 정리된 UTF-8 BOM 인코딩의 `.csv` 파일로 바로 다운로드됩니다. (엑셀 및 Anki 등 플래시카드 앱 호환)

---

## 🔌 주요 API 명세

- **`GET /health`**
  - 서버 정상 동작 여부 확인
- **`POST /api/transcript`**
  - YouTube 동영상 URL 또는 Video ID를 전달받아 영어 자막(수동/자동 생성) 목록을 세그먼트 단위로 반환
  - 요청 예시:
    ```json
    {
      "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "target_language": "ko"
    }
    ```
