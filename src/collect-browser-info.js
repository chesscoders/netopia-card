function collectBrowserInfo(navigator, window) {
  return {
    BROWSER_USER_AGENT: navigator.userAgent,
    BROWSER_TZ: Intl.DateTimeFormat().resolvedOptions().timeZone,
    BROWSER_COLOR_DEPTH: window.screen.colorDepth,
    BROWSER_JAVA_ENABLED: false,
    BROWSER_LANGUAGE: navigator.language,
    BROWSER_TZ_OFFSET: new Date().getTimezoneOffset(),
    BROWSER_SCREEN_WIDTH: window.screen.width,
    BROWSER_SCREEN_HEIGHT: window.screen.height,
    BROWSER_PLUGINS: '',
    MOBILE: /Mobi|Android/i.test(navigator.userAgent),
    SCREEN_POINT: 'false',
    SCREEN_PRINT:
      `Current Resolution: ${window.screen.width}x${window.screen.height}, ` +
      `Available Resolution: ${window.screen.availWidth}x${window.screen.availHeight}, ` +
      `Color Depth: ${window.screen.colorDepth}, Device XDPI: undefined, Device YDPI: undefined`,
    OS: '',
    OS_VERSION: '',
  };
}

module.exports = collectBrowserInfo;
