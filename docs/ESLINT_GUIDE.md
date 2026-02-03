# 前端程式碼品質指南 (ESLint)

## 簡介
本專案使用 **ESLint** 搭配 **Configuration Files (Legacy `.eslintrc` 或 New `eslint.config.js`)** 來進行程式碼品質檢查與風格統一。我們主要採用 React 與 TypeScript 的推薦規則，並針對專案需求進行了微調。

## 設定檔解析 (`frontend/eslint.config.js`)

我們的 ESLint 設定基於最新的 Flat Config 格式，包含以下主要部分：

*   **Files**: 針對所有 `.ts` 與 `.tsx` 檔案進行檢查。
*   **Ignored**: 忽略 `dist` 目錄（打包產物）。
*   **Extends (規則集)**:
    *   `js.configs.recommended`: 基礎 JavaScript 最佳實踐。
    *   `tseslint.configs.recommended`: TypeScript 強型別檢查規則（如避免 `any`）。
    *   `reactHooks.configs.flat.recommended`: React Hooks 使用規範（如 Dependency Array 檢查）。
    *   `reactRefresh.configs.vite`: 支援 Vite 的 Fast Refresh。

## 常用指令

在 `frontend` 目錄下執行：

*   **執行檢查**:
    ```bash
    npm run lint
    ```
    掃描專案中所有檔案並列出錯誤與警告。

*   **目前專案尚未設定自動修復指令** (`npm run lint:fix`)，但在 VS Code 中存檔時可觸發自動修復（需配合編輯器設定）。

## 常見錯誤與解法

### 1. `Unexpected any. Specify a different type` (@typescript-eslint/no-explicit-any)
**原因**：使用了 `any` 類型，導致 TypeScript 無法檢查該變數的正確性。
**解法**：請定義並使用具體的 `interface` 或 `type`。

**錯誤範例**:
```typescript
function handleData(data: any) { ... }
```

**正確範例**:
```typescript
interface UserData {
  id: string;
  name: string;
}

function handleData(data: UserData) { ... }
```
若暫時無法確定類型，可使用 `unknown`（需先進行類型限縮才能使用）取代 `any`，或在極特殊情況下使用 `// eslint-disable-next-line @typescript-eslint/no-explicit-any` 忽略（不建議）。

### 2. `React Hook "useEffect" is missing a dependency` (react-hooks/exhaustive-deps)
**原因**：`useEffect` 或 `useCallback` 內部使用了某些變數，但未將其加入依賴陣列（Dependency Array）。
**解法**：將所有用到的外部變數加入陣列中，或確認是否真的不需要（例如使用 Ref）。

## 編輯器整合 (VS Code)

建議安裝 **ESLint** 擴充套件（Microsoft 出品）。
並在 `.vscode/settings.json` 中加入（或確認）以下設定，以啟用存檔自動修復：

```json
{
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "typescript",
    "typescriptreact"
  ]
}
```
