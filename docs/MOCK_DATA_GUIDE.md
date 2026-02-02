# 資料來源說明文件 (Mock vs Real Data)

本文檔詳細分析了 Refacode UI 系統中，哪些部分使用的是真實資料，哪些在特定情況下會退回到假資料 (Mock Data)。

## 🟢 真實資料 (Real Data)

以下功能的資料來源是完全真實的，依賴於您輸入的 Repository 與系統操作：

1.  **檔案結構 (File Structure)**
    -   **來源**: `github_service.py`
    -   **機制**: 系統會真正執行 `git clone` 下載您指定的 Repository，並遍歷本地檔案系統來生成檔案樹狀圖。前端顯示的 File Tree 是專案真實的樣貌。

2.  **語言統計 (Language Statistics)**
    -   **來源**: `github_service.py`
    -   **機制**: 系統會掃描 Clone 下來的檔案，根據副檔名 (.py, .js, .tsx 等) 計算真實的行數分佈。

3.  **依賴分析 (Dependencies)**
    -   **來源**: `github_service.py`
    -   **機制**: 系統會讀取真實的 `package.json`, `requirements.txt` 等檔案內容來辨識專案依賴。

4.  **OpenAI AI 分析 (當有 API Key 時)**
    -   **來源**: `ai_service.py` (`generate_analysis_report`, `generate_implementation_plan`)
    -   **機制**: 如果您在 `.env` 或環境變數中設定了有效的 `OPENAI_API_KEY`，系統會將上述的真實檔案結構與代碼片段發送給 GPT-4o，生成的報告與計畫就是**真實的 AI 分析結果**。

---

## 🟡 假資料 / 模擬資料 (Mock Data)

以下功能在**沒有設定 OpenAI API Key** 或 **發生 API 錯誤** 時，會退回到模擬模式，以確保系統仍可演示功能：

1.  **分析報告 (Analysis Report)**
    -   **觸發條件**: 未設定 API Key 或 API 呼叫失敗。
    -   **代碼位置**: `ai_service.py` -> `_generate_mock_analysis`
    -   **內容**: 會生成一份通用的報告範本，填入真實的專案名稱與語言統計，但報告中的「架構建議」、「風險評估」等文字是固定的假文 (Lorem Ipsum 風格的通用描述)。

2.  **重構計畫 (Implementation Plan)**
    -   **觸發條件**: 同上。
    -   **代碼位置**: `ai_service.py` -> `_generate_mock_plan`
    -   **內容**: 會生成一份標準的 「四階段重構計畫」，包含 Foundation, Core Refactoring 等標準步驟，並非針對該專案客製化。

3.  **迭代目標 (Iteration Goals)**
    -   **觸發條件**: 同上。
    -   **代碼位置**: `ai_service.py` -> `generate_iteration_goals`
    -   **內容**: 每次迭代會產生一組固定的目標 (如 "Update configuration files", "Add type annotations")，用於演示 UI 流程。

4.  **重構執行過程 (Refactoring Execution)**
    -   **觸發條件**: 目前原型階段 (Prototype)。
    -   **代碼位置**: `ai_service.py` -> `execute_refactoring`
    -   **內容**: 系統不會真的修改磁碟上的檔案。它會模擬 "Analyzing...", "Planning...", "Applying..." 的過程並回傳完成狀態，用於測試前端的 SSE 進度條顯示。

5.  **測試結果 (Test Results)**
    -   **觸發條件**: 目前原型階段 (Prototype)。
    -   **代碼位置**: `refactor_engine.py` -> `_run_tests`
    -   **內容**: 系統會模擬執行測試，並隨機生成通過/失敗的數量 (通常模擬高通過率)，以繪製圖表。**真正的測試執行器尚未整合 (Pending Implementation)**。

---

## 總結

| 功能模組 | 資料真實性 | 備註 |
| :--- | :--- | :--- |
| **Git Clone & 檔案讀取** | 🟢 **真實** | 完全操作真實檔案系統 |
| **AI 分析與規劃** | 🟢/🟡 **混合** | 有 API Key 時為真，否則為 Mock |
| **代碼修改 (Refactoring)** | 🔴 **模擬** | 目前僅演示流程，不寫入檔案變更 |
| **測試執行 (Running Tests)** | 🔴 **模擬** | 目前僅隨機生成結果數據 |

**開發建議**:
如果您希望系統執行真正的代碼修改與測試，需要實作 `RefactorEngine` 中真正的 `_apply_changes` 與 `_run_tests` 方法，並連接到真實的 Test Runner (如 `pytest` 或 `jest`)。
