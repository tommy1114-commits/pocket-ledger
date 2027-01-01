# 記帳助手 · Pocket Ledger

GitHub Pages 提供完整前端。Google 登入後，瀏覽器透過 Apps Script API 執行記帳函式，由原 Apps Script 存取試算表。無需開放試算表、匿名存取或另設代理伺服器。

## 1. 確認原帳本與 Cloud 專案

1. 以帳本擁有者開啟原試算表 → 擴充功能 → Apps Script。先備份線上程式，保留 Page.html、原網頁應用程式與排程。
2. 本機「Apps Script 後端（勿上傳）」內的 Code.gs 以第 89 版為基礎，只需將原 Code.gs 裡 sheet_(name) 函式中的 SpreadsheetApp.getActiveSpreadsheet() 改成 SpreadsheetApp.openById(ASSET_SPREADSHEET_ID_)，保留後面的 .getSheetByName(name)。確認程式已有 ASSET_SPREADSHEET_ID_ 常數，且值與帳本網址 /d/ 和 /edit 之間的 ID 相同。這樣從 API 執行時也能找到帳本。若線上版本較新，請只改這一處，不要整份覆蓋。
3. 開啟 Apps Script「專案設定」，查看 Google Cloud 專案。已連接標準專案時，直接使用同一個。若為預設專案，先看下一節。

**注意：從預設 Cloud 專案切換至標準專案後無法切回，原預設專案會被刪除。** Google 可能要求重新授權。切換前請先確認可以接受，並保留程式與設定備份。單純上傳前端不會變更任何 Google 設定。

## 2. 設定 Google 登入

1. 在 [Google Cloud Console](https://console.cloud.google.com/) 建立或選取標準專案，在「API 和服務」的程式庫啟用 Google Apps Script API。
2. 在 Google Auth Platform 完成品牌資訊及目標對象設定。個人 Gmail 可用 External、Testing，將自己加入測試使用者。資料存取權請依 Apps Script 專案總覽的「專案 OAuth 範圍」設定。
3. 若原本使用預設專案，將 Cloud 的專案編號（純數字）填入 Apps Script → 專案設定 → 變更專案。請核對兩端使用同一個標準專案。在編輯器執行 getCategoryMapping 完成授權，核對原本的網頁版和排程執行紀錄。不要重複建立觸發條件。
4. 在 Google Auth Platform → 用戶端 → 建立用戶端，類型選「網頁應用程式」。已授權的 JavaScript 來源填入 https://你的帳號.github.io ，不加結尾斜線及 /pocket-ledger/ 路徑。使用自訂網域時改填實際來源。這版使用彈出視窗，不必填重新導向 URI。
5. 複製結尾為 .apps.googleusercontent.com 的用戶端 ID，填入 config.js 的 clientId。**不可放入用戶端密鑰、存取權杖或服務帳戶金鑰。**

## 3. 啟用 API 執行檔

1. 回到原 Apps Script → 部署 → 新增部署 → 選取類型 → API 執行檔（API executable）。存取權選「只有我」，以擁有者帳號授權。保留既有的網頁應用程式部署。
2. 把新 API 執行檔的部署 ID 填入 config.js 的 deploymentId。不要使用指令碼 ID、網頁應用程式部署 ID 或 /exec 網址。
3. 對照 Apps Script「總覽」的專案 OAuth 範圍，把全部網址逐一填入 config.js 的 scopes 陣列，取代預填範例。每個網址加雙引號，彼此用逗號分隔。
4. 後端程式有異動時，到「管理部署」編輯 API 執行檔，選新版本再部署。前端讀取正式部署版本。

## 4. 上傳與驗收

1. 建議建立名為 pocket-ledger 的 GitHub 儲存庫，只把「直接上傳github」內的六個檔案上傳至根目錄。請勿上傳帳本、後端或其他開發檔案。
2. 到 Settings → Pages → Deploy from a branch，選 main 和 / (root)，按 Save。用 Visit site 開啟網站。範例網址為 https://你的帳號.github.io/pocket-ledger/ 。
3. 使用本人帳號登入，允許所需範圍。核對帳戶、分類、最近的歷史紀錄和資產。可用語音帶入一筆並檢查表單，確認前不會寫入。下次實際記帳後，核對流水帳是否只新增一列。
4. iPhone 可在 Safari 分享選單加入主畫面。要從 Siri 打開新版，請將捷徑內的網址前綴換成「我要記帳 → 說法範例與 Siri 設定」顯示的新網址，保留 #voice= 和後續編碼文字。

## 排錯

- 尚未連接帳本 → 確認上傳的是填好資料的 config.js。
- 來源不符 → 核對 OAuth 用戶端的 JavaScript 來源。不要直接雙擊本機 HTML 登入。
- 403 → 核對登入帳號、測試使用者、標準 Cloud 專案、API 啟用狀態及全部授權範圍。404 → 核對 API 執行檔部署 ID。
- 預設勾選「在此裝置記住 Google 帳號」。前端會額外請求 openid，僅在此瀏覽器儲存帳號識別碼（sub）作為 Google 登入提示。重開後點「使用上次的 Google 帳號登入」，Google 仍可能要求驗證。取消勾選或登出會清除識別碼。權杖只存在頁面記憶體。若儲存時網路中斷，請先核對流水帳再重試。

[Google 官方執行指南](https://developers.google.com/apps-script/api/how-tos/execute) · [切換 Cloud 專案](https://developers.google.com/apps-script/guides/cloud-platform-projects) · [API 參數](https://developers.google.com/apps-script/api/reference/rest/v1/scripts/run)
