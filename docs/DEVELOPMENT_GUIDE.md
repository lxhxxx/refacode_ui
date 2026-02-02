# 開發與更新指南 (Development & Update Guide)

本文檔說明在開發過程中，當您修改程式碼或新增套件時，如何讓變更在「本地開發環境」或「Docker 環境」中生效。

## 🚀 快速參照表 (Cheat Sheet)

| 您修改了什麼？ | 本地開發 (npm / uv) | Docker Deployment |
| :--- | :--- | :--- |
| **前端程式碼** (`.tsx`, `.css`) | **無需動作** (Auto Reload) | **無需動作** (即時同步) |
| **後端程式碼** (`.py`) | **無需動作** (Auto Reload) | **無需動作** (即時同步) |
| **前端依賴** (`package.json`) | 需執行 `npm install` 並重啟 | 需執行 `docker-compose up --build` |
| **後端依賴** (`pyproject.toml`) | 需執行 `uv sync` 並重啟 | 需執行 `docker-compose up --build` |
| **環境變數** (`.env`, Dockerfile) | 需重啟 Terminal | 需執行 `docker-compose up --build` |

---

## 1. 本地開發模式 (Local Development)

如果您是透過 `npm run dev` (前端) 和 `uv run uvicorn ...` (後端) 分別啟動終端機：

### 修改程式碼 (Code Changes)
*   **前端**: Vite 支援 HMR (熱模組替換)。存檔後，瀏覽器會自動刷新。
*   **後端**: Uvicorn 以 `--reload` 模式啟動。偵測到 Python 檔案變更後，會自動重啟伺服器。

### 新增依賴 (New Dependencies)
*   **前端**:
    1.  停止前端終端機 (`Ctrl+C`)。
    2.  執行 `npm install <package_name>`。
    3.  重新執行 `npm run dev`。
*   **後端**:
    1.  執行 `uv add <package_name>`。
    2.  執行 `uv sync`。
    3.  如果 Uvicorn 沒有自動偵測到環境變數變更，請手動重啟。

---

## 2. Docker 部署模式 (Docker Deployment)

如果您是使用 `docker-compose up` 啟動：

### 修改程式碼 (Code Changes)
我們的 `docker-compose.yml` 使用了 **Volume Mapping (掛載)** 技術：
- 前端掛載: `./frontend:/app`
- 後端掛載: `./backend:/app`

這代表**容器內部的檔案與您電腦上的檔案是連通的**。
*   您在 VS Code 修改並存檔，容器內也會同時變更。
*   前端 HMR 與後端 Auto Reload 功能在容器內依然有效，**通常不需要重啟容器**。

### 新增依賴或修改設定 (Dependencies & Config)
如果您修改了 `package.json`、`pyproject.toml`、`Dockerfile` 或 `docker-compose.yml`，容器內的環境需要更新。

**步驟**:
1.  停止服務：
    ```bash
    docker-compose down
    ```
2.  **重建並啟動** (關鍵步驟)：
    ```bash
    docker-compose up --build
    ```
    *加上 `--build` 參數會強制 Docker 重新執行 `npm install` 或 `uv sync`，將新的套件打包進 Image 中。*
