window.ledgerConfig = {
  // Google Cloud 網頁應用程式的用戶端 ID，請勿填入密鑰
  clientId: "",
  // Apps Script「API 執行檔」部署 ID，非網頁應用程式網址
  deploymentId: "",
  // 請依 Apps Script 專案總覽的 OAuth 範圍核對，逐行填入
  scopes: [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/script.scriptapp",
    "https://www.googleapis.com/auth/script.container.ui"
  ]
};
