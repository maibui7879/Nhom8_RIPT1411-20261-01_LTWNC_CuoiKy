/** Resize public, versioned Cloudinary images without changing stored URLs.
 * Signed, transformed, local and third-party URLs are left untouched.
 */
export function cloudinaryImageUrl(source: string, width: number): string {
  if (!Number.isInteger(width) || width < 1 || width > 2400) return source;
  try {
    const url = new URL(source);
    if (url.origin !== "https://res.cloudinary.com" || url.search || url.hash)
      return source;
    const image = url.pathname.match(
      /^(\/[a-zA-Z0-9_-]+\/image\/upload\/)(v\d+\/.+)$/,
    );
    if (!image) return source;
    url.pathname = `${image[1]}c_limit,w_${width}/f_auto/q_auto/${image[2]}`;
    return url.href;
  } catch {
    return source;
  }
}
