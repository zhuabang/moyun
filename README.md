# 墨蘊

使用 Node.js 24，執行 `npm ci` 後以 `npm run dev` 啟動。執行 `npm run build` 產生 dist，再以 `npm run preview` 預覽。

首次部署前，在 GitHub 儲存庫的 Settings → Pages → Build and deployment 將 Source 設為 GitHub Actions。推送 main 或在 Actions 手動執行 Deploy Pages 即可部署。

## 山水定鏡

在湖面或山景上拖曳可查看視差，放手後自動回正。點選右上角 FPS 切換幀率顯示。點選時辰切換深暮、晨霧與夜墨。從「揮毫引靈」書寫或輸入一至二字，落筆後選「收入墨卷」可收藏至目前瀏覽器。字詞優先匹配關鍵字及部首，純手寫依筆勢推斷，留白則隨機結緣。

- `src/scene/InkSky.js` 生成天空、日暈及週期性雜訊。`InkMountains.js` 以四張 CanvasTexture 繪製山林、塔和飛鳥，以 Shader 合成流霧。
- `InkWater.js` 使用同一份山景渲染結果製作湖面倒影。`InkPine.js` 繪製近景松枝，`AmbientParticles.js` 以一次繪製呈現 48 顆靈光。
- `CameraRig.js` 處理呼吸與指標拖曳。`src/ui/HudOverlay.js` 管理介面及幀率顯示。

渲染目標為每秒 60 幀，像素比最高 2，總畫素上限約 240 萬。若三秒內不足 150 幀，逐步降低高密度螢幕的渲染解析度。頁面隱藏時停止繪製。實際幀率及發熱需在目標裝置上測試。

後續玩法、資料與角色素材分別放在 `src/gameplay/`、`src/data/`、`public/assets/`。
