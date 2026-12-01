import thumbnails from './illustration-thumbnails.json'

const bySource: Readonly<Partial<Record<string, string>>> = thumbnails
export function illustrationThumbnail(source: string) {
  return bySource[source]
}
