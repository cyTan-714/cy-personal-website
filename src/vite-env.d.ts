// Tells TypeScript which VITE_ settings exist, so import.meta.env.VITE_API_URL
// is a string instead of `any`. The values come from .env.development locally
// and from the Cloudflare build variables on the live site.
interface ImportMetaEnv {
  readonly VITE_API_URL: string
}
