# 系統架構 (System Architecture)

## 概觀 (Overview)
Refacode UI 是一個由 AI 驅動的代碼重構平台，旨在迭代地現代化舊有的程式碼庫。它採用 **Human-in-the-Loop (人機協作)** 的方法，由 AI 分析代碼、提出變更建議，並在使用者監督下執行重構循環。

## 系統架構圖 (System Diagram)

```mermaid
graph TD
    User[使用者] -->|互動| Frontend[React 前端]
    Frontend -->|HTTP API| Backend[FastAPI 後端]
    Frontend <--|SSE 事件| Backend
    
    subgraph BackendServices ["後端服務 (Backend Services)"]
        Backend -->|編排| Engine[重構引擎 (Refactor Engine)]
        Backend -->|分析| GitHub[GitHub 服務]
        Engine -->|調用| AI[AI 服務 / OpenAI]
        Engine -->|執行| Tests[測試執行器]
    end
    
    subgraph External ["外部服務 (External)"]
        GitHub -->|Clone| RemoteRepo[遠端 Repository]
        AI -->|LLM API| OpenAI[OpenAI API]
    end
```

## 後端架構 (Backend Architecture - Python/FastAPI)

### 核心組件 (Core Components)
1.  **FastAPI 應用程式 (`main.py`)**
    -   **API Endpoints**: 處理專案建立、分析與控制的 HTTP 請求。
    -   **SSE (Server-Sent Events)**: 將即時更新 (日誌、進度、指標) 推送到前端。
    -   **狀態管理**: 在記憶體中儲存活躍的專案與重構引擎實例。

2.  **重構引擎 (`refactor_engine.py`)**
    -   **迭代迴圈 (Iteration Loop)**: 管理重構任務的生命週期 (規劃 -> 編輯 -> 測試 -> 評估)。
    -   **停止條件 (Stop Conditions)**: 監控指標 (如通過率、Token 使用量) 以決定何時停止。
    -   **階段管理**: 執行不同的階段，如 `PLANNING` (規劃), `EDITING` (編輯), `VERIFYING` (驗證)。

3.  **服務 (Services)**
    -   **`ai_service.py`**: 封裝與 OpenAI API 的互動，用於代碼分析與生成。
    -   **`github_service.py`**: 處理 Git 操作 (Clone, 檔案系統映射)。

### 資料流 (Data Flow)
1.  **初始化**: 使用者提供 Repo URL -> 後端 Clone Repo -> AI 分析結構 -> 產生報告。
2.  **重構迴圈**:
    -   **目標選擇**: AI 識別下一個重構目標。
    -   **執行**: AI 生成代碼變更。
    -   **驗證**: 系統執行測試 (目前原型中為模擬測試)。
    -   **回饋**: 結果回饋給 AI 用於下一次迭代。

## 前端架構 (Frontend Architecture - React/TypeScript)

### 核心技術 (Core Technologies)
-   **Vite**: 建置工具與開發伺服器。
-   **React 19**: 使用現代 Hooks 與並發模式的 UI 庫。
-   **Tailwind CSS v4**: Utility-first 的樣式設計。
-   **Radix UI**: 無障礙的 Headless UI 基礎組件。

### 組件結構 (Component Structure)
-   **`App.tsx`**: 主要狀態容器，處理全域 SSE 連線與階段切換。
-   **`FileTree.tsx`**: 視覺化專案檔案結構。
-   **`IterationTimeline.tsx`**: 顯示重構循環的歷史記錄。
-   **`MetricsChart.tsx`**: 使用 Recharts 視覺化進度 (測試通過率、Token 使用量)。
-   **`IterationDetails.tsx`**: 顯示特定重構步驟的詳細資訊 (目標、變更、控制台輸出)。

### 狀態管理 (State Management)
-   使用 React 本地狀態 (`useState`) 並提升至 `App.tsx` 以供全域存取。
-   即時更新透過 `EventSource` (SSE) 到達並更新狀態以觸發重新渲染。

## 關鍵設計決策 (Key Design Decisions)
-   **串流優先 (Streaming First)**: 所有繁重的操作 (分析、重構) 都使用串流傳輸以提供即時回饋。
-   **無狀態邏輯 (Stateless logic)**: 後端將 *Engine* 邏輯與 *API* 層分離，允許未來擴展至背景工作者 (Background Workers)。
