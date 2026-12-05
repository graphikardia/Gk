/** Optional, cookie-free visit statistics from your own Umami server.
 *  Set UMAMI_SRC (e.g. https://stats.graphikardia.com/script.js) and UMAMI_WEBSITE_ID on the server to switch it on. */
export function Analytics() {
  const src = process.env.UMAMI_SRC;
  const id = process.env.UMAMI_WEBSITE_ID;
  if (!src || !id) return null;
  return <script defer src={src} data-website-id={id} data-do-not-track="true" data-exclude-search="false" />;
}
