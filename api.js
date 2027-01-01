const ledgerApi = (() => {
  'use strict';
  const config = window.ledgerConfig || {};
  const access = document.querySelector('#access');
  const ledger = document.querySelector('#ledger');
  const button = document.querySelector('#connect');
  const status = document.querySelector('#connection');
  const loaded = new Set();
  let token = '', expires = 0, started = false, voice = '';
  function readShortcut() {
    if (!location.hash.startsWith('#voice=')) return;
    voice = location.hash.slice(1);
    history.replaceState(null, '', location.pathname + location.search);
    ready();
  }
  function ready(part) {
    if (part) loaded.add(part);
    if (token && loaded.size === 2) {
      access.hidden = true;
      ledger.hidden = false;
      if (voice) {
        const detail = voice;
        voice = '';
        window.dispatchEvent(new CustomEvent('ledger-ready', { detail }));
      }
    }
  }
  readShortcut();
  window.addEventListener('hashchange', readShortcut);

  function promptLogin(message) {
    token = '';
    ledger.hidden = true;
    access.hidden = false;
    status.textContent = message;
    button.disabled = false;
  }
  const expired = '登入已過期，請重新登入後核對資料，再繼續操作。';
  async function request(name, parameters) {
    if (!token || Date.now() >= expires) {
      promptLogin(expired);
      throw Error(expired);
    }
    const session = token;
    let response, result;
    try {
      response = await fetch('https://script.googleapis.com/v1/scripts/' +
        encodeURIComponent(config.deploymentId) + ':run', {
        method:'POST',
        headers:{Authorization:'Bearer ' + session, 'Content-Type':'application/json'},
        body:JSON.stringify({function:name, parameters, devMode:false}),
        signal:AbortSignal.timeout(90000)
      });
      result = await response.json();
    } catch {
      throw Error('連線中斷或逾時。若剛才有儲存，請先查帳再重試，以免重複記帳。');
    }
    if (token !== session) throw Error('登入狀態已變更，請重新核對帳本。');
    if (response.status === 401) {
      promptLogin(expired);
      throw Error(expired);
    }
    if (response.status === 403) throw Error('無權存取，請核對 Google 帳號、共用的 Cloud 專案、API 及授權範圍。');
    if (response.status === 404) throw Error('找不到 API 執行檔，請檢查部署 ID。');
    if (result.error || !response.ok) {
      throw Error(result.error?.details?.[0]?.errorMessage || result.error?.message || 'Apps Script 執行失敗');
    }
    if (!result.done || !result.response) throw Error('未取得執行結果，請先核對試算表。');
    return result.response.result;
  }

  // Preserve the original success/failure callbacks, one independent chain per call.
  function runner(success, failure = gasError) {
    const chain = {
      withSuccessHandler(fn) { return runner(fn, failure); },
      withFailureHandler(fn) { return runner(success, fn); }
    };
    for (const name of ['getInitData','getCategoryMapping','getFullAccountBalances',
      'getHistoryByDate','getMonthlyAssetTrend','getVoiceRules','forgetVoiceItem',
      'saveTransaction','saveIncome','saveTransfer','updateTransaction',
      'deleteTransaction','processAdjustment']) {
      chain[name] = (...args) => request(name, args).then(success).catch(error => {
        if (ledger.hidden && token) promptLogin(error.message);
        failure(error);
      });
    }
    return chain;
  }

  document.querySelector('#logout').onclick = () => {
    if (!confirm('登出會清除未儲存的表單，確定要登出嗎？')) return;
    token = '';
    location.reload();
  };
  if (!config.clientId?.endsWith('.apps.googleusercontent.com') ||
      !config.deploymentId || !config.scopes?.length) {
    status.textContent = '尚未連接帳本。請依 README.md 填好 config.js 的用戶端 ID、API 執行檔部署 ID 與授權範圍。';
    button.hidden = true;
  } else if (!window.google?.accounts?.oauth2) {
    status.textContent = '無法載入 Google 登入服務，請確認網路和瀏覽器設定後重新整理。';
  } else {
    const oauth = google.accounts.oauth2;
    const client = oauth.initTokenClient({
      client_id:config.clientId, scope:config.scopes.join(' '),
      include_granted_scopes:false,
      error_callback:() => promptLogin('登入視窗已關閉或遭封鎖，請允許彈出視窗後重試。'),
      callback:result => {
        if (!result.access_token || !oauth.hasGrantedAllScopes(result, ...config.scopes)) {
          promptLogin('尚未完成帳本所需的授權，請重新登入。');
          return;
        }
        token = result.access_token;
        expires = Date.now() + (Number(result.expires_in || 3600) - 30) * 1000;
        status.textContent = '正在讀取帳戶與分類…';
        if (started && loaded.size === 2) return ready();
        loaded.clear();
        started = true;
        startLedger();

      }
    });
    button.disabled = false;
    button.onclick = () => {
      button.disabled = true;
      status.textContent = '請在 Google 視窗完成登入。';
      try { client.requestAccessToken(); }
      catch { promptLogin('登入失敗，請檢查 OAuth 用戶端設定。'); }
    };
  }
  return { get run() { return runner(); }, ready };
})();

