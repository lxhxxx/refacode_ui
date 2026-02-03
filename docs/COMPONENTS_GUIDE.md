# 前端元件功能文件 (Frontend Components Guide)

本文件詳細說明 `frontend/src/components` 目錄下各個功能元件的用途、Props 介面與功能細節。

## 目錄結構Overview
這些元件主要負責 Refacode UI 的核心業務邏輯顯示，如分析進度、迭代時間軸、數據圖表等。基礎通用的 UI 元件（如 Button, Input）則位於 `ui/` 子目錄中。

## 元件詳解

### 1. `AnalysisProgress.tsx`
**功能**：顯示專案初始分析階段的步驟進度條。
- **用途**：在 "Analyzing Repository..." 畫面中，列出 Clone -> Analyze -> Report 過程的狀態。
- **Props**:
  - `steps`: `AnalysisStep[]` (步驟清單，包含 id, label, status, message)。
- **視覺效果**：根據狀態顯示不同圖示（Loader, CheckCircle, XCircle）與背景色。

### 2. `FileTree.tsx`
**功能**：以樹狀結構顯示專案的檔案系統。
- **用途**：在分析完成後，讓使用者預覽被分析的專案結構。
- **Props**:
  - `tree`: `FileNode` (根節點資料)。
- **特點**：遞迴渲染，支援資料夾展開/折疊（目前實作可能較簡化，主要展示結構）。

### 3. `Guidelines.tsx`
**功能**：提供使用者的提示與指引文字元件集合。
- **包含元件**:
  - `InitPromptGuidelines`: 顯示在初始 Prompt 輸入框旁的提示（如告訴使用者可以輸入什麼需求）。
  - `StartPromptGuidelines`: 顯示在開始重構 Prompt 輸入框旁的提示。
- **用途**：透過 Tooltip 或 Popover 形式幫助使用者撰寫更好的 Prompt。

### 4. `IterationDetails.tsx`
**功能**：顯示特定一次重構迭代 (Iteration) 的詳細資訊。
- **用途**：當使用者在時間軸點選某個 Iteration 時，右側顯示該 Iteration 的內容。
- **包含分頁 (Tabs)**:
  - **Goals**: 該次迭代的具體目標清單與完成狀態。
  - **Tests**: 單元測試結果統計（通過率、失敗案例）。
  - **Evaluation**: AI 對程式碼修改的評估報告 (Markdown)。
  - **Next Plan**: 下一步的規劃建議 (Markdown)。
- **Props**:
  - `iteration`: `Iteration` (完整的迭代資料物件)。

### 5. `IterationTimeline.tsx`
**功能**：左側側邊欄的迭代歷史列表。
- **用途**：讓使用者瀏覽所有執行過的迭代，並切換查看不同迭代的詳細資訊。
- **Props**:
  - `iterations`: `Iteration[]` (所有迭代資料)。
  - `currentIteration`: `number` (目前正在執行的迭代)。
  - `selectedIteration`: `number` (目前使用者選中查看的迭代)。
  - `onSelect`: `(num: number) => void` (切換選取的回呼函式)。
- **視覺效果**：顯示迭代狀態（進行中、完成、停止）、Pass Rate 和執行 Phase。

### 6. `MetricsChart.tsx`
**功能**：視覺化顯示重構過程中的數據變化趨勢。
- **包含圖表**:
  - **MetricsChart**: 使用 Recharts 繪製折線圖，顯示「測試通過率 (Test Pass Rate)」、「程式碼覆蓋率 (Coverage)」與「Token 使用量」。
  - **MetricsSummary**: 顯示最新狀態的卡片摘要（總 Iterations、總 Token、程式碼行數增減）。
- **Props**:
  - `metricsHistory`: `IterationMetrics[]` (歷史數據陣列)。

### 7. `PhaseProgress.tsx`
**功能**：顯示當前 Iteration 內部的細部階段進度。
- **用途**：在頂部顯示 Analyze -> Plan -> Refactor -> Test -> Evaluate -> Next 的流水線狀態。
- **Props**:
  - `currentPhase`: `string` (目前的階段 ID)。
  - `phases`: `Phase[]` (可選，自定義階段清單)。

### 8. `StopConditions.tsx`
**功能**：顯示自動停止條件的達成狀況面板。
- **用途**：讓使用者知道為什麼重構還沒停，或是為什麼停了（如「達到測試通過率目標」或「超過 Token 限制」）。
- **Props**:
  - `conditions`: `StopConditions` (設定的停止條件)。
  - `currentMetrics`: `IterationMetrics` (當前數據)。
  - `totalIterations`: `number` (目前迭代數)。
  - `totalTokens`: `number` (總消耗 Token)。
- **特點**：根據條件是否達成顯示綠色（成功停止）或紅色（強制停止/未達成）狀態。

## UI 元件 (`src/components/ui/`)
此目錄存放基於 shadcn/ui 設計系統的通用原子元件，如 Button, Input, Card 等，不涉及特定業務邏輯。
