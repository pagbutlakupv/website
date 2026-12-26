/**
 * Processes media resource URL to ensure proper formatting. Local paths stay relative so that
 * next/image treats them as local images; Next.js 16 blocks remote sources on private IPs.
 * @param url The original URL from the resource
 * @param cacheTag Optional cache tag to append to the URL
 * @returns Properly formatted URL with cache tag if provided
 */
export const getMediaUrl = (url: string | null | undefined, cacheTag?: string | null): string => {
  if (!url) return ''

  if (cacheTag && cacheTag !== '') {
    cacheTag = encodeURIComponent(cacheTag)
  }

  const separator = url.includes('?') ? '&' : '?'

  return cacheTag ? `${url}${separator}${cacheTag}` : url
}
