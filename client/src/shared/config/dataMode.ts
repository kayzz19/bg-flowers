export const publicApiUrl = import.meta.env.VITE_API_URL?.trim();
export const adminApiUrl =
  import.meta.env.VITE_ADMIN_API_URL?.trim() || publicApiUrl;
export const isLocalMode = __FLOWERS_DEV_SERVER__ && !publicApiUrl;
export const isStaticDemo = !publicApiUrl && !isLocalMode;
