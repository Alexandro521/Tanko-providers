export interface ChapterPage  {
    src: string
    page_index: string
}

export type Translations =
  | "es"
  | "en"
  | "fr"
  | "es-la"
  | "zh"
  | "pt-br"
  | "ja-ro"
  | "ko-ro"
  | "zh-ro"
  | "de"
  | "it"
  | "pt"
  | "ru"
  | "ar"
  | "ja"
  | "ko"
  | "zh-tw"
  | "hi"
  | "nl"
  | "tr"
  | "pl"
  | "sv"
  | "vi"
  | "th"
  | "id"
  | "el"
  | "he"
  | "uk"
  | "cs"
  | "ro"
  | "hu"
  | "da"
  | "fi"
  | "no"
  | "bg"
  | "ca"
  | "hr"
  | "sr"
  | "sk"
  | "sl"
  | "lt"
  | "lv"
  | "et"
  | "fa"
  | "ur"
  | "bn"
  | "ta"
  | "te"
  | "ml"
  | "sw"
  | "tl";


export interface Chapter {
    number: number
    translation_count: number
    volume?:number
    translations: {
        [key in Translations] ?: ChapterLanguage
    }
}

export type ServerName = "mangadex" | "leercapitulo" | "katana" | "mangapill"

export interface ChapterLanguage {
    title: string
    lang: Translations,
    id: string
}

export interface SearchResult {
name: string
type: string
status: string
cover_uri: string
uri: string
last_chapter_name: string
}

export interface MangaInfo {
  title: string,
  src: string,
  description?:string,
  lastUploadChapterSrc?: string,
  anilistId?: string | number | null
  altTitles?: string[],
  coverImage?: string  | undefined
}

export declare class MangaProvider{
    constructor(context: Page)
    readonly public customHeaders: Headers
    public name:string
    search(query: string ) : Promise<MangaInfo[]>
    getMangaInfo(mangaSrc: string): Promise<MangaInfo>
    getChapterList(mangaSrc:string): Promise<Chapter[]>
    getChapterPages(chapterSrc: string): Promise<ChapterPage[]>
    getPopulars(): Promise<MangaInfo[]>
    getLastMangas(): Promise<MangaInfo[]>
}

export interface ProviderConfInterface {
    name: string,
    need_browser: boolean
}

export interface FormatProps {
    path: string,
    pages: {url: string, index: number}[],
}
