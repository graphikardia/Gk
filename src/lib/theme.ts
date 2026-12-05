/** Runs before the page paints, so there's no flash of the wrong theme. First visit follows the device setting. */
export const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?"#f2ece1":"#14110d")}catch(e){document.documentElement.dataset.theme="light"}})();`;
export const THEME_COLORS = { light: "#f2ece1", dark: "#14110d" } as const;
