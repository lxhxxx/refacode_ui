# 前後端串接指南 (Frontend-Backend Integration Guide)

本文件說明如何將 Refacode UI 前端連接至獨立運行的後端服務（例如組員的電腦）。

## 架構說明

我們的前後端採用分離式架構：
*   **前端 (Frontend)**: 使用 Vite + React，預設運行於 Port 12001。
*   **後端 (Backend)**: 使用 FastAPI，預設運行於 Port 8000 (或其他指定 Port)。

為了在開發環境解決跨域問題 (CORS) 並方便設定，我們使用 **Vite Proxy** 搭配環境變數 (`.env`) 來動態指定後端位址。

---

## 步驟一：前端設定 (Frontend)

您**不需要**修改任何程式碼，只需要建立一個設定檔。

1.  在 `frontend` 資料夾根目錄下，建立一個新檔案名為 `.env`。
2.  在檔案中加入以下內容，將 URL 替換成您組員的後端位址：

```env
# .env 範例

# 情境 A: 組員跟你在同一個 Wi-Fi / 內網
# 請將 IP 換成組員電腦的 IP (例如 192.168.1.50)
BACKEND_URL=http://192.168.1.50:8000

# 情境 B: 後端架設在雲端或公開伺服器
BACKEND_URL=https://api.example.com

# 情境 C: 後端在你自己電腦上跑 (預設值，不設也行)
BACKEND_URL=http://localhost:8000
```

3.  存檔後，**務必重新啟動前端**讓設定生效：
    ```bash
    npm run dev
    ```

### 驗證方式
當前端發出 API 請求（例如 `/api/projects`）時，Vite 會自動將其轉發到您在 `.env` 中設定的 `BACKEND_URL`。

---

## 步驟二：後端設定 (Backend)

請將此段說明傳給負責後端的組員。

為了讓前端順利連線，後端 (FastAPI) 必須允許來自前端來源的請求 (CORS)。

請在 FastAPI 的啟動程式 (通常是 `main.py` 或 `app.py`) 加入以下設定：

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# --- CORS 設定開始 ---
app.add_middleware(
    CORSMiddleware,
    # 允許的前端來源
    # "*" 代表允許所有來源 (開發方便，但正式上線建議指定網域)
    # 若要限制，可改為 ["http://localhost:12001", "http://您的IP:12001"]
    allow_origins=["*"],
    
    allow_credentials=True,
    allow_methods=["*"],    # 允許所有 HTTP 方法 (GET, POST, PUT, DELETE...)
    allow_headers=["*"],    # 允許所有 Header
)
# --- CORS 設定結束 ---

@app.get("/")
def read_root():
    return {"Hello": "World"}
```

---

## 完整資料流程範例 (Complete Data Flow Example)

為了讓您更清楚「前端請求 -> 後端回應」的完整流程，我們以一個由下而上的範例來演示。

**情境**：我們要新增一個功能，讓前端可以取得後端目前的「系統狀態 (System Status)」。

### 步驟 1: 後端定義資料模型 (Backend Model)
首先，在後端定義資料的長相。
*   檔案：`backend/models.py`

```python
from pydantic import BaseModel
from datetime import datetime

# 定義資料結構 (Schema)
class SystemStatus(BaseModel):
    status: str       # 例如 "ok", "error"
    uptime: float     # 系統運作秒數
    timestamp: datetime
    version: str
```

### 步驟 2: 後端建立 API 接口 (Backend Endpoint)
接著，在後端建立一個 API 路徑，回傳上面的資料模型。
*   檔案：`backend/main.py`

```python
from models import SystemStatus
from datetime import datetime

# 建立 API 路由
@app.get("/api/system/status", response_model=SystemStatus)
async def get_system_status():
    # 這裡處理您的商業邏輯 (Business Logic)
    return SystemStatus(
        status="operational",
        uptime=1234.56,
        timestamp=datetime.now(),
        version="1.0.0"
    )
```
*(記得要重啟後端伺服器)*

---

### 步驟 3: 前端定義型別 (Frontend Interface)
回到前端，我們需要定義一個跟後端一模一樣的 TS 型別，這樣開發時才會有自動補全 (Autocomplete)。
*   檔案：`frontend/src/lib/types.ts`

```typescript
// 定義跟後端一樣的結構
export interface SystemStatus {
  status: string;
  uptime: number;
  timestamp: string; // JSON 中的 datetime 通常是字串
  version: string;
}
```

### 步驟 4: 前端建立 API 函式 (Frontend API Function)
封裝 `fetch` 呼叫，讓元件可以方便使用。
*   檔案：`frontend/src/lib/api.ts`

```typescript
import { SystemStatus } from './types';

// 定義呼叫後端的函式
export async function fetchSystemStatus(): Promise<SystemStatus> {
  // 這裡的 '/api' 會被 Vite Proxy 自動轉發到後端 IP
  const response = await fetch('/api/system/status');
  
  if (!response.ok) {
    throw new Error('無法取得系統狀態');
  }
  
  // 解析 JSON
  return response.json();
}
```

### 步驟 5: 前端畫面呼叫與顯示 (Frontend Component)
最後，在 React 元件中呼叫這個函式並顯示資料。
*   檔案：`frontend/src/App.tsx` (或任何元件)

```tsx
import { useState, useEffect } from 'react';
import { fetchSystemStatus } from './lib/api';
import { SystemStatus } from './lib/types';

function StatusComponent() {
  const [data, setData] = useState<SystemStatus | null>(null);

  useEffect(() => {
    // 定義非同步函式來抓資料
    const loadData = async () => {
      try {
        const result = await fetchSystemStatus();
        console.log("從後端收到資料:", result);
        setData(result);
      } catch (error) {
        console.error("發生錯誤:", error);
      }
    };

    // 執行抓取
    loadData();
  }, []);

  if (!data) return <div>載入中...</div>;

  return (
    <div className="p-4 border rounded">
      <h3>系統狀態</h3>
      <p>狀態: <span className="text-green-500">{data.status}</span></p>
      <p>版本: {data.version}</p>
      <p>時間: {data.timestamp}</p>
    </div>
  );
}
```

---

## 常見問題排除 (Troubleshooting)

### Q1: 連線失敗 (Connection Refused)
*   **檢查 IP**: 確認組員的 IP 是否正確 (可請他在 cmd 輸入 `ipconfig` 或 `ifconfig` 查看)。
*   **檢查防火牆**: 組員的電腦防火牆可能擋住了 Port 8000，請他暫時關閉防火牆或新增允許規則。
*   **檢查網路**: 確保你們連的是同一個 Wi-Fi (如果是內網連線)。

### Q2: 出現 CORS Error (跨域錯誤)
*   瀏覽器 Console 顯示 `Access to fetch at '...' from origin '...' has been blocked by CORS policy`.
*   **解法**: 這代表後端**沒有**正確設定上述的 CORS Middleware，請組員再次確認程式碼。

### Q3: 修改 .env 沒反應
*   `.env` 檔案必須放在 `frontend` **根目錄** (跟 `package.json` 同一層)。
*   修改後必須 **重啟** `npm run dev` 終端機。
