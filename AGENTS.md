# 小上石的迷你世界 — 專案檔案地圖

本專案使用 **Vite 6 + Three.js（r180+）** 打造，無其他外部 UI 或物理引擎依賴。資料與引擎完全分離，更換資料即可變成另一座小島。

## 核心設定與資料

- [island.md](island.md)：島嶼設計書（島主、小屋、角色個性與台詞、配色紀錄）。
- [DEVLOG.md](DEVLOG.md)：各階段開發紀錄、設計決策與待辦事項。
- [vite.config.js](vite.config.js)：設定 `base: '/mini-world/'`、`appType: 'mpa'`、`outDir: 'dist/mini-world'`，並透過 `transformIndexHtml` 將 `SITE` 與 `PALETTE` 注入載入畫面。
- [vercel.json](vercel.json)：部署輸出目錄 `dist`，將 `/` 導向 `/mini-world/`。
- [src/site.js](src/site.js)：島名、副標、「關於」介紹與出處連結。
- [src/houses.js](src/houses.js)：5 塊屋地名冊 `HOUSES`、樹洞 `HOLLOW`、狀態標籤 `STATUS_LABEL`、正式網域 `DOMAIN` 與 `houseUrl()`。
- [src/characters/index.js](src/characters/index.js)：居民名冊 `RESIDENTS`（身高、步速、服裝配色、台詞、早午／夜間行為權重）。

## 世界與 3D 引擎

- [src/world/palette.js](src/world/palette.js)：全島地景與海面色票 `PALETTE`（目前為 A 暖陽草原）。
- [src/world/kit.js](src/world/kit.js)：統一霧面軟膠材質 `mat()`、圓角方塊 `rbox()`、平滑凹凸團塊 `lumpy()`、雜訊函式、接觸陰影 `contactShadow()` 與靜態網格合併 `bakeStatic()`。
- [src/world/layout.js](src/world/layout.js)：海岸線 `coastR()`、四層台地 `layersAt()`、地面高度 `groundAt()`、站立高度 `heightAt()`、屋地與設施座標、走路網 `GRAPH_NODES` / `GRAPH_EDGES`、A* `findPath()` 與障礙物登記 `OBSTACLES`。
- [src/world/ocean.js](src/world/ocean.js)：自訂海水 shader（依水深漸層、`colorspace_fragment` 置於 `fog_fragment` 前）。
- [src/world/plants.js](src/world/plants.js)：圓冠樹、松樹、灌木、小花與海岸／池邊圓石（含斜坡與正面視線避讓）。
- [src/world/props.js](src/world/props.js)：廣場噴水池（含落水動畫）、池塘水面、玉米／番茄田、山頂燈塔、木棧碼頭與獨木舟、4 張長椅、3 條階梯、路燈與方向路牌。
- [src/world/terrain.js](src/world/terrain.js)：地形網格頂點著色與 `createWorld()` 整合與靜態合併。
- [src/world/doors.js](src/world/doors.js)：小屋門板開關動畫管理器。
- [src/world/buildings.js](src/world/buildings.js)：`BUILDERS`（目前含島主「陶壺小屋」）、空地、施工中與神秘樹洞。
- [src/world/lighting.js](src/world/lighting.js)：早上／午後／晚上 `MOODS`、天空漸層、路燈與門口暖光暈、燈塔旋轉光束與 2 秒平滑切換。

## 居民與互動介面

- [src/characters/critter.js](src/characters/critter.js)：`SPECIES` 共用造型表（小熊／小白貓／粉紅小兔）與 SDF + `MarchingCubes` 一體成形手腳網格。
- [src/characters/walker.js](src/characters/walker.js)：通用移動與 `steer()` 避障介面。
- [src/characters/behaviors.js](src/characters/behaviors.js)：散步、發呆、坐長椅、午睡、回家進屋等行為狀態機。
- [src/characters/residents.js](src/characters/residents.js)：建立居民 `spawnResidents()`、點擊對話與進出門讓位邏輯。
- [src/sound.js](src/sound.js)：Web Audio API 合成海浪、開關門木頭聲與點擊提示音。
- [src/ui.js](src/ui.js)：標題、光線切換、齒輪選單（音效、「怎麼玩」「關於」`<dialog>`）、介紹卡、對話泡泡與鍵盤無障礙小屋清單。
- [src/boot.js](src/boot.js) 與 [src/main.js](src/main.js)：載入畫面控制、主場景迴圈、射線點擊與進出門轉場。
