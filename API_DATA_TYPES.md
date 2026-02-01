# API 資料型態對照表 (API Data Types)

本文件列出了前後端串接時使用的所有核心資料型態，方便前後端開發人員對照。

**對照說明**：
*   **Backend (Python)**: 使用 `Pydantic` 定義資料模型 (位於 `backend/models.py`)。
*   **Frontend (TypeScript)**: 使用 `interface` 定義型別 (位於 `frontend/src/lib/types.ts`)。

---

## 1. 核心專案 (Project)

這是整個系統最上層的資料結構，包含專案的所有資訊。

| 欄位名稱 (Field) | Backend Type (Pydantic) | Frontend Type (TypeScript) | 說明 |
| :--- | :--- | :--- | :--- |
| `id` | `str` (UUID) | `string` | 專案唯一識別碼 |
| `status` | `ProjectStatus` (Enum) | `string` | 專案狀態 (init, analyzing, running...) |
| `repo_url` | `str` | `string` | Git Repository 網址 |
| `file_tree` | `Optional[FileNode]` | `FileNode` (Optional) | 檔案結構樹 |
| `analysis_report` | `AnalysisReport` | `AnalysisReport` | 程式碼分析報告 |
| `implementation_plan` | `ImplementationPlan` | `ImplementationPlan` | 重構實作計畫 |
| `iterations` | `List[Iteration]` | `Iteration[]` | 執行的所有迭代紀錄 |
| `metrics_history` | `List[IterationMetrics]` | `IterationMetrics[]` | 效能指標歷史紀錄 |
| `stop_conditions` | `StopConditions` | `StopConditions` | 停止條件設定 |

---

## 2. 檔案結構 (File Structure)

用於顯示專案的檔案樹狀圖。

| 欄位名稱 | Backend Type | Frontend Type | 說明 |
| :--- | :--- | :--- | :--- |
| `name` | `str` | `string` | 檔案/資料夾名稱 |
| `path` | `str` | `string` | 相對路徑 |
| `type` | `str` ("file", "directory") | `'file' \| 'directory'` | 類型 |
| `children` | `List[FileNode]` | `FileNode[]` | 子節點 (如果是資料夾) |

---

## 3. 分析與計畫 (Analysis & Plan)

### 分析報告 (AnalysisReport)
| 欄位名稱 | Backend Type | Frontend Type | 說明 |
| :--- | :--- | :--- | :--- |
| `content` | `str` | `string` | Markdown 格式的報告內容 |
| `language_stats` | `Dict[str, int]` | `Record<string, number>` | 語言統計 (行數或佔比) |
| `frameworks_detected` | `List[str]` | `string[]` | 偵測到的框架列表 |

### 實作計畫 (ImplementationPlan)
| 欄位名稱 | Backend Type | Frontend Type | 說明 |
| :--- | :--- | :--- | :--- |
| `content` | `str` | `string` | Markdown 格式的計畫內容 |
| `estimated_iterations` | `int` | `number` | 預估需要的迭代次數 |

---

## 4. 迭代執行 (Iteration)

每次 AI 進行重構的一個週期。

| 欄位名稱 | Backend Type | Frontend Type | 說明 |
| :--- | :--- | :--- | :--- |
| `number` | `int` | `number` | 第幾次迭代 (例如 #1) |
| `phase` | `IterationPhase` (Enum) | `string` | 迭代階段 (plan, refactor, test...) |
| `goals` | `List[GoalItem]` | `GoalItem[]` | 該次迭代的目標清單 |
| `test_results` | `TestSuiteResult` | `TestSuiteResult` | 測試結果 |
| `evaluation_report` | `str` | `string` | 自我評估報告 (Markdown) |
| `next_plan` | `str` | `string` | 下一步計畫 (Markdown) |
| `metrics` | `IterationMetrics` | `IterationMetrics` | 該次迭代的效能指標 |

---

## 5. 測試結果 (Test Results)

| 欄位名稱 | Backend Type | Frontend Type | 說明 |
| :--- | :--- | :--- | :--- |
| `suite_name` | `str` | `string` | 測試套件名稱 |
| `total_tests` | `int` | `number` | 總測試數 |
| `passed` | `int` | `number` | 通過數 |
| `failed` | `int` | `number` | 失敗數 |
| `pass_rate` | `float` | `number` | 通過率 (%) |
| `file_results` | `List[TestResult]` | `TestResult[]` | 個別檔案的測試結果 |

---

## 6. 停止條件 (Stop Conditions)

使用者設定的自動停止門檻。

| 欄位名稱 | Backend Type | Frontend Type | 說明 |
| :--- | :--- | :--- | :--- |
| `max_iterations` | `int` | `number` | 最大迭代次數 |
| `target_test_pass_rate` | `float` | `number` | 目標測試通過率 (%) |
| `max_tokens` | `int` | `number` | Token 使用上限 |
| `max_consecutive_no_improvement`| `int` | `number` | 連續無改善次數上限 |

---

## 常見型別轉換注意事項

1.  **時間格式 (Datetime)**:
    *   Backend (`datetime`) 通常會轉成 ISO 8601 字串 (例如 `"2023-10-27T10:00:00Z"`)。
    *   Frontend 接收時是 `string`，顯示時建議用 `new Date(string).toLocaleString()` 格式化。

2.  **列舉 (Enums)**:
    *   Backend 使用 Python `Enum` (例如 `ProjectStatus.INIT`)。
    *   API JSON 回傳的是字串值 (例如 `"init"`)。
    *   Frontend 定義型別時通常用 String Literal Types (例如 `'init' | 'analyzing'`)。

3.  **Optional 欄位**:
    *   Backend `Optional[Type]` = `None`。
    *   Frontend `Type | undefined` 或 `null`。
