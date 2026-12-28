/**
 * The information collected from the browser and window.
 */
export type BrowserInfo = {
  BROWSER_USER_AGENT: string;
  BROWSER_TZ: string;
  BROWSER_COLOR_DEPTH: number;
  BROWSER_JAVA_ENABLED: boolean;
  BROWSER_LANGUAGE: string;
  BROWSER_TZ_OFFSET: number;
  BROWSER_SCREEN_WIDTH: number;
  BROWSER_SCREEN_HEIGHT: number;
  BROWSER_PLUGINS: string;
  MOBILE: boolean;
  SCREEN_POINT: string;
  SCREEN_PRINT: string;
  OS: string;
  OS_VERSION: string;
};

/**
 * A single browser data value, as collected by collectBrowserInfo or read off a request body.
 */
export type BrowserValue = string | number | boolean;

/**
 * Represents the browser data collected from the user to aid in fraud prevention.
 */
export type BrowserData = Partial<Record<keyof BrowserInfo, BrowserValue>>;

/**
 * Collects and returns various browser and system information from the provided navigator and
 * window objects.
 *
 * @param navigator The navigator object from the browser context.
 * @param window The window object representing the browser's window.
 * @returns An object containing detailed browser and device information.
 */
export function collectBrowserInfo(navigator: Navigator, window: Window): BrowserInfo {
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
