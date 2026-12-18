# 墨蘊

使用 Node.js 24，執行 `npm ci` 後以 `npm run dev` 啟動。執行 `npm run build` 產生 dist，再以 `npm run preview` 預覽。

首次部署前，在 GitHub 儲存庫的 Settings → Pages → Build and deployment 將 Source 設為 GitHub Actions。推送 main 或在 Actions 手動執行 Deploy Pages 即可部署。

目前為旋轉墨晶測試場景。src/scene 預留給場景與 Shader，src/gameplay 放揮毫引靈與九宮對戰，src/data 放精怪與五行 JSON，src/ui 放介面與 HUD。角色與墨寵去背圖放在 public/assets。
