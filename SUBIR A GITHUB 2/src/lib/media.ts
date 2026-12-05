export type PublicBucket = "site" | "portfolio" | "services";

export function publicUrl(bucket: PublicBucket, path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

export function isVideoPath(path: string) {
  return /\.(mp4|webm|mov)$/i.test(path);
}
