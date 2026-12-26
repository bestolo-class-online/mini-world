# 開發紀錄（DEVLOG）

## 第 1 階段：專案骨架、地形與海水

### 已完成功能
- 建立 Vite 6 + three.js（r180+）專案骨架，設定 `base: '/mini-world/'` 與 `appType: 'mpa'`。
- 建立 [palette.js](src/world/palette.js)（A 暖陽草原色票）。
- 建立 [kit.js](src/world/kit.js)（統一霧面軟膠材質 `mat()`、圓角方塊 `rbox()`、凹凸團塊 `lumpy()`、雜訊函式、接觸陰影 `contactShadow()`、`bakeStatic()` 網格合併）。
- 建立 [layout.js](src/world/layout.js)（不規則海岸線 `coastR`、四層台地 `layersAt`、地面高度 `groundAt`、物件與角色站立高度 `heightAt`、5 塊屋地 `LOTS`、樹洞 `HOLLOW_SITE`、廣場、池塘、田地、燈塔、碼頭、4 張長椅、3 條階梯與小路網）。
- 建立 [terrain.js](src/world/terrain.js)（依頂點著色區分草地、沙灘、斜坡泥土、小路與路緣、屋地、農田與池塘凹陷）。
- 建立 [ocean.js](src/world/ocean.js)（自訂海水 shader，依水深呈現淺／中／深海色票與波紋，`colorspace_fragment` 置於 `fog_fragment` 之前）。
- 建立 [main.js](src/main.js)（暫用午後光線、單色天空背景、`PCFShadowMap`、`NoToneMapping`、桌機與直式手機自適應鏡頭與 `OrbitControls`）。

### 設計決策
- 採用「A 暖陽草原」色票，於地形網格同時繪出小路、屋地與農田顏色，方便在第 1 階段直接檢視配色對比。
- 池塘與階梯於本階段先做出地形高低起伏與斜坡泥土過渡，水面與踏階將於第 2 階段補上。

### 待解決問題
- 無（待第 1 階段預覽確認後進入第 2 階段）。

## 第 2 階段：植物與設施

### 已完成功能
- 建立 [plants.js](src/world/plants.js)：放置約 50 棵圓冠樹與針葉松樹、32 叢灌木與小花、18 顆海岸與池邊圓石，避開屋地、廣場、池塘、農田、長椅、階梯、小路以及設施正前方（`+z`）視線走廊，並登記障礙物位置供後續居民避讓。
- 建立 [props.js](src/world/props.js)：實作中央廣場噴水池、池塘水面、玉米田與番茄田、山頂燈塔（底座向下延伸 `0.15` 確保著地）、右前方木棧碼頭、4 張長椅（含椅面高度 `0.42`）、3 條階梯踏階（含沙灘木階欄杆）、10 盞路燈與 2 座方向路牌。
- 於 [terrain.js](src/world/terrain.js) 使用 `bakeStatic()` 將靜態植物與設施依材質合併成少數網格，減少繪製次數。

### 設計決策
- 噴水池水面、池塘水面、路燈燈泡與燈塔燈籠室標記為 `noBake`，保留獨立參考以便第 5 階段控制夜間發光。
- 玉米與番茄果實顏色直接讀取 `layout.js` 的 `FIELDS` 資料。

### 待解決問題
- 無（待第 2 階段預覽確認後進入第 3 階段）。

## 第 3 階段：空地、樹洞與島主的慢煮茶屋

### 已完成功能
- 建立 [houses.js](src/houses.js)：定義 `HOUSES`（slot 2 為島主「慢煮茶屋」，其餘 4 塊為 `vacant` 空地）、`HOLLOW`（神秘樹洞）、`STATUS_LABEL` 與 `houseUrl()`。
- 建立 [doors.js](src/world/doors.js)：實作門板開關平滑動畫管理器。
- 建立 [buildings.js](src/world/buildings.js)：實作空地木樁告示牌、施工中木架、神秘大樹洞，以及島主的「陶壺小屋」（壺身釉帶、壺蓋圓頂、左側壺嘴飄出半透明白煙且 `renderOrder = 5` 排在海之後、右側壺把、雙圓窗、門邊陶罐、拱門與門後暖光）。
- 建立 [ui.js](src/ui.js) 與更新 [main.js](src/main.js)：實作滑過微亮、點擊飛至門前並彈出下方介紹卡、鍵盤 Tab 導覽按鈕清單（不含空地）、進出門轉場（`camera.near = 0.1`、`mini-world:last` 與 `pageshow` 回退處理）。

### 設計決策
- 「慢煮茶屋」已蓋好且目前無連結網址，依規格將狀態設為 `soon`（即將開放），介紹維持準備中語氣，無「進入」按鈕。
- 門後暖光置於門板後方約 `0.1`，壺身球體與門框錯開，確保開門時不會穿出牆面。

### 待解決問題
- 無（待第 3 階段預覽確認後進入第 4 階段）。

## 第 4 階段：島主小熊與散步系統

### 已完成功能
- 建立 [characters/index.js](src/characters/index.js)：定義島主「小上石」（小熊，身高 `1.15`、步速 `0.9`、奶油上衣＋珊瑚粉吊帶褲、點擊與聊天台詞及依「有點害羞的泡茶師」設定的行為權重）。
- 建立 [characters/critter.js](src/characters/critter.js)：共用 `SPECIES` 表（小熊／小白貓／粉紅小兔），使用 SDF 膠囊與橢圓平滑聯集搭配 `MarchingCubes`（解析度 36）產生一體成形的手臂與腿部網格，並依口鼻橢圓面計算鼻子深度，實作走路擺動、坐姿與向下彎弧線的閉眼午睡表情。
- 於 [layout.js](src/world/layout.js) 補齊 `GRAPH_NODES`、`GRAPH_EDGES`、`POIS` 與 A* `findPath()`；建立 [walker.js](src/characters/walker.js)、[behaviors.js](src/characters/behaviors.js)、[residents.js](src/characters/residents.js) 實作障礙物避讓 `steer()`、散步、發呆、坐長椅（含 `claimBench`/`releaseBench` 與依椅面高度坐下）、午睡、開門回家與進出門讓位。
- 於 [ui.js](src/ui.js) 與 [main.js](src/main.js) 實作居民點擊（含 24px 觸控容錯與「直接點居民 → 點小屋 → 居民附近」優先順序）與頭頂對話泡泡。

### 設計決策
- 居民移動完全透過 `walker` 介面封裝，保留後續讓訪客角色共用同一套移動邏輯的擴充性。

### 待解決問題
- 無（待第 4 階段預覽確認後進入第 5 階段）。

## 第 5 階段：早上、午後、晚上三種光線與切換

### 已完成功能
- 建立 [lighting.js](src/world/lighting.js)：定義 `MOODS`（`morning`、`afternoon`、`night`）純資料表、0°～25° 天空漸層球體、支援 `?time=` 網址參數／`sessionStorage`／當地時間自動判斷。
- 夜間氛圍：路燈燈泡與茶壺屋圓窗夜間亮起、路燈與小屋門口地面加上漸層發光貼圖光暈（`#ff9d4d`，不使用點光源）、山頂燈塔光束緩慢旋轉。
- 於 [ui.js](src/ui.js) 加入右上角「早上／午後／晚上」切換按鈕，並實作 2 秒平滑過渡與夜間行為權重切換。

### 設計決策
- 海水 shader 透過 `uLightTint` 乘上當前時段光色，確保夜晚海面與天空、草地明暗協調。

### 待解決問題
- 無（待第 5 階段預覽確認後進入第 6 階段）。

## 第 6 階段：載入畫面、標題、設定選單、音效與手機版調整

### 已完成功能
- 於 [vite.config.js](vite.config.js) 使用 `transformIndexHtml` 將 `SITE` 標題、副標與 `PALETTE` 色彩寫入 [index.html](index.html)，搭配 [boot.js](src/boot.js) 顯示載入畫面並動態載入 `main.js`（含背景分頁 `requestAnimationFrame` 超時保護與 WebGL 錯誤提示）。
- 建立 [sound.js](src/sound.js)：以 Web Audio API 合成持續海浪與每 6～10 秒一道浪聲、依鏡頭距離衰減的開關門木頭聲，首次點擊建立音效環境，切到背景分頁自動暫停，預設關閉並記憶於 `localStorage`（`mini-world:sound`）。
- 於 [ui.js](src/ui.js) 加入左上角標題與副標、右下角齒輪選單（音效開關、「怎麼玩」與「關於」`<dialog>`，含出處連結），並在介紹卡開啟時自動收起齒輪，確保 390px 手機畫面無重疊與橫向捲動。
- 於 [main.js](src/main.js) 加入進場緩緩推近的開場鏡頭。

### 設計決策
- 使用者未提供背景音樂，依規則不在齒輪選單中顯示「音樂」開關。

### 待解決問題
- 音效聽感需由使用者開啟「音效」開關實際試聽確認。

## 第 7 階段：部署設定與成品驗證

### 已完成功能
- 建立 [vercel.json](vercel.json)（`outputDirectory: 'dist'`，將 `/` 導向 `/mini-world/`）。
- 建立 [AGENTS.md](AGENTS.md) 整理完整專案檔案地圖與架構說明。
- 確認 [vite.config.js](vite.config.js) 已設定 `base: '/mini-world/'`、`appType: 'mpa'` 與 `outDir: 'dist/mini-world'`。
- 執行 `npm.cmd run build` 成功打包至 `dist/mini-world/`，並啟動 `npm.cmd run preview` 進行成品預覽。

### 設計決策
- 僅準備部署設定檔，尚未執行線上部署；待使用者確認成品預覽並同意後再進行部署。

### 待解決問題
- 無。

## 蓋好之後擴充：慢煮茶屋上線 ＋ 新增「校園教室配置及報修屋」與新鄰居「小狸師傅」

### 已完成功能
- 更新 [houses.js](src/houses.js)：將「慢煮茶屋」補上正式網址並切換為 `open` 狀態；於 slot 0 新增「校園教室配置及報修屋」（`open`）。
- 更新 [buildings.js](src/world/buildings.js)：新增 `workshop`（木工維修小屋）外觀，含雙斜屋頂、珊瑚紅工具箱、靠牆小木梯與防開門穿模的門框結構。
- 更新 [critter.js](src/characters/critter.js) 與 [characters/index.js](src/characters/index.js)：於 `SPECIES` 新增 `fox` 造型，並加入新居民「小狸師傅」。
- 更新 [behaviors.js](src/characters/behaviors.js)、[residents.js](src/characters/residents.js) 與 [main.js](src/main.js)：啟用雙人互動的 `visit`（拜訪鄰居家門口）與 `chat`（面對面輪流冒對話泡泡聊天）。

## 蓋好之後擴充：新增「帳單數據中心」與新鄰居「小緊張管家」

### 已完成功能
- 更新 [houses.js](src/houses.js)：於 slot 1 新增「帳單數據中心」（`open`）。
- 更新 [buildings.js](src/world/buildings.js)：新增 `ledger`（帳務小館）外觀，含奶油石牆、鼠尾草綠斜屋頂與遮雨棚、珊瑚紅信箱與帳務公告欄。
- 更新 [critter.js](src/characters/critter.js) 與 [characters/index.js](src/characters/index.js)：新增 `owl`（小貓頭鷹）造型，並加入第 3 位居民「小緊張管家」（晚上精神特別好，夜間多在戶外散步與看燈塔）。

## 蓋好之後擴充：新增「飲水機分布及濾心保養」與新鄰居「小企鵝管家」

### 已完成功能
- 更新 [houses.js](src/houses.js)：於 slot 4 新增「飲水機分布及濾心保養」（`open`）。
- 更新 [buildings.js](src/world/buildings.js)：新增 `filter`（藍白濾心工坊）外觀，含深海藍屋頂、水滴頂飾、濾心圓筒與飲水壺。
- 更新 [critter.js](src/characters/critter.js) 與 [characters/index.js](src/characters/index.js)：新增 `penguin`（小企鵝）造型，並加入第 4 位居民「小企鵝管家」（喜歡到海邊、碼頭與噴水池散步，並樂於拜訪鄰居）。
