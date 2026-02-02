# 專案檔案詳解 (Project File Guide)

本文檔詳細解析了 Refacode UI 專案中每一個檔案的用途與功能，協助開發者快速理解代碼結構。

## 📁 專案根目錄 (Root)

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| `README.md` | 專案的主說明文件，包含安裝步驟、啟動指令與系統概觀。 |
| `docker-compose.yml` | Docker 編排檔，定義如何同時啟動後端 (Backend) 與前端 (Frontend) 容器及其網路連線。 |
| `.gitignore` | 定義 Git 版本控制應忽略的檔案 (如 `node_modules`, `.venv`, `.env`)。 |
| `.dockerignore` | 定義 Docker 建置時應忽略複製的檔案，優化映像檔大小與安全性。 |
| `pyproject.toml` | Python 專案配置檔 (針對根目錄)，目前主要用於定義 `uv` 需要的依賴環境。 |
| `uv.lock` | `uv` 套件管理器的鎖定檔，確保依賴版本的一致性。 |

---

## 📁 說明文件 (Docs) - `docs/`

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| `ARCHITECTURE.md` | 系統架構文件，包含資料流向圖與設計決策。 |
| `PROJECT_FILE_GUIDE.md` | 專案檔案詳解，包含專案中每一個檔案的用途與功能。 |
| `DEVELOPMENT_GUIDE.md` | 開發指南，包含開發環境設定與開發流程。 |
| `MOCK_DATA_GUIDE.md` | 模擬資料指南，包含模擬的專案資料與測試結果。 |
| `INTEGRATION_GUIDE.md` | 前後端串接指南，包含 .env 設定與完整資料流範例。 |
| `API_DATA_TYPES.md` | API 資料型態對照表，列出前後端溝通的所有資料模型 (Pydantic / TypeScript)。 |
| `SWAGGER_GUIDE_zh-TW.md` | Swagger UI 使用指南，說明如何查看與測試後端 API。 |

---

## 📁 後端 (Backend) - `backend/`

此目錄包含 FastAPI 應用程式的核心邏輯。

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| **`main.py`** | **[核心]** 應用程式入口點。定義了 FastAPI `app` 物件與所有 API 路由 (Routes)。處理 CORS 設定以及 SSE (Server-Sent Events) 的串流端點。 |
| **`refactor_engine.py`** | **[核心]** 重構引擎。管理整個重構循環 (Iteration Loop)，包含規劃 (Plan)、編輯 (Edit)、驗證 (Verify) 與評估 (Evaluate) 階段的邏輯控制。 |
| **`ai_service.py`** | **[服務]** AI 整合層。封裝了與 OpenAI API 的溝通邏輯 (Prompt Engineering)，負責產生代碼分析報告與重構建議。 |
| **`github_service.py`** | **[服務]** GitHub 操作層。使用 `gitpython` 處理 Repository 的 Clone 動作以及檔案系統的讀取與分析。 |
| **`models.py`** | **[資料]** Pydantic 資料模型定義。定義了前後端溝通的資料結構，如 `Project`, `Iteration`, `TestResult`, `StopConditions` 等。 |
| `requirements.txt` | Python 依賴列表 (舊式)，列出如 `fastapi`, `uvicorn`, `openai` 等套件。 |
| `Dockerfile` | 後端容器的建置腳本。基於 Python 3.12，安裝 `uv` 與 `git`，並設定啟動指令。 |

---

## 📁 前端 (Frontend) - `frontend/`

此目錄包含 React 前端應用程式。

### 核心配置

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| `package.json` | 定義 Node.js 專案資訊、腳本 (Scripts) 與依賴套件 (Dependencies)。 |
| `vite.config.ts` | Vite 建置工具設定。包含 Proxy 設定 (解決跨域問題) 與環境變數載入邏輯。 |
| `tailwind.config.js` | Tailwind CSS 樣式設定 (v3/v4 相容設定)。 |
| `tsconfig.json` | TypeScript 編譯器設定。 |
| `Dockerfile` | 前端容器的建置腳本。基於 Node.js 20，執行 `npm run dev`。 |

### 源碼目錄 - `frontend/src/`

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| **`App.tsx`** | **[主程式]** 應用程式的主要組件。管理全域狀態 (State)，處理 SSE 連線，並根據當前階段 (Init, Analysis, Refactoring) 切換顯示的畫面。 |
| `main.tsx` | React 的掛載點 (Mount Point)，將 `App` 渲染到 DOM 中。 |
| `index.css` | 全域樣式檔，引入了 Tailwind Directives。 |

### 組件庫 - `frontend/src/components/`

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| `FileTree.tsx` | 檔案樹狀圖組件。用於視覺化專案的資料夾結構。 |
| `AnalysisProgress.tsx` | 分析階段的進度顯示組件 (顯示 AI 分析中的 Loading 狀態)。 |
| `IterationTimeline.tsx` | 迭代時間軸組件。讓使用者可以點擊切換查看不同輪次 (Iteration) 的重構結果。 |
| `IterationDetails.tsx` | 迭代詳情組件。顯示單次迭代的目標清單 (Goals)、代碼變更 (Diff) 與測試結果。 |
| `MetricsChart.tsx` | 數據圖表組件。使用 Recharts 繪製測試通過率 (Pass Rate) 與 Token 使用量的折線圖。 |
| `PhaseProgress.tsx` | 階段進度條。顯示當前重構是在「規劃中」、「編輯中」還是「驗證中」。 |
| `StopConditions.tsx` | 停止條件控制面板。顯示並允許使用者編輯自動重構的停止條件 (如最大次數、目標通過率)。 |
| `Guidelines.tsx` | 指引組件。顯示重構的準則或 Prompt 提示。 |
| `ui/` | **[UI 庫]** 存放 Shadcn UI 的通用組件 (如 `Button`, `Input`, `Card`)，提供一致的設計風格。 |

### 工具庫 - `frontend/src/lib/`

| 檔案名稱 | 用途說明 |
| :--- | :--- |
| `api.ts` | API 客戶端。封裝了 `fetch` 請求，提供與後端溝通的方法 (如 `createProject`, `startRefactoring`)。 |
| `types.ts` | TypeScript 型別定義。對應後端 `models.py` 的資料結構，確保前後端型別一致。 |
| `utils.ts` | 通用工具函式庫 (如 CSS Class 合併工具 `cn`)。 |
