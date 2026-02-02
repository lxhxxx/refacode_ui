# Swagger UI 使用指南 (Swagger UI Guide)

本文件說明如何啟動與使用專案內建的 **Swagger UI** 來查看 API 文件與進行測試。

## 什麼是 Swagger UI？
Swagger UI 是 FastAPI 自動產生的互動式 API 文件。它允許您：
1.  查看所有可用的 API 接口與參數說明。
2.  查看資料模型 (Schema) 的結構。
3.  **可以直接在瀏覽器中發送請求測試 API**，無需寫任何程式碼。

---

## 🚀 如何啟動 (How to Start)

Swagger UI 是掛載在後端伺服器上的，所以您必須先啟動後端。

### 步驟 1：啟動後端
請在終端機 (Terminal) 中執行以下指令：

```bash
# 進入後端目錄
cd backend

# 啟動伺服器
python main.py
```

當您看到以下訊息時，代表啟動成功：
> `INFO:     Uvicorn running on http://0.0.0.0:12000 (Press CTRL+C to quit)`

### 步驟 2：開啟瀏覽器
打開瀏覽器，輸入以下網址：

👉 **[http://localhost:12000/docs](http://localhost:12000/docs)**

---

## 🎮 如何使用 (How to Use)

### 1. 查看 API 詳情
點擊列表中的任何一個 API (例如 `POST /api/projects`)，會展開詳細資訊面板：
*   **Parameters**: 該 API 需要的參數 (如 `project_id`)。
*   **Request Body**: 需要傳送的 JSON 資料格式。
*   **Responses**: 預期會回傳的狀態碼 (200, 404) 與資料內容。

### 2. 進行測試 (Try it out)
這是 Swagger 最強大的功能，讓您直接對後端發送請求。

1.  點擊右側的 **"Try it out"** 按鈕。
2.  填寫欄位 (如果有參數或 Request Body)。
3.  按下藍色的 **"Execute"** 按鈕。
4.  下方會出現 **"Server response"** 區塊，顯示：
    *   **Curl**: 對應的 Curl 指令 (方便您複製到終端機執行)。
    *   **Response body**: 後端實際回傳的 JSON 資料。
    *   **Response headers**: 回傳的 Header 資訊。

---

## 常見問題

**Q: 為什麼打不開網址？**
A: 請確認您的終端機視窗**沒有關閉**，且後端程式正在執行中 (不能按 Ctrl+C 停止)。

**Q: 我修改了 `models.py`，文件沒更新？**
A: FastAPI 支援熱重載 (Hot Reload)，存檔後重新整理瀏覽器頁面即可看到最新變更。若沒生效，請嘗試重啟後端伺服器。
