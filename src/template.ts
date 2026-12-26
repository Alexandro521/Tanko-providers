/* 
This is a reference template for creating providers.
*/
import type { Lib } from "./types.js"
import type { MangaProvider, MangaInfo, Chapter, ChapterLanguage, ChapterPage, ServerName } from "./lib/types.js"
import type { SelectorType } from "cheerio"
import type { Axios } from "axios"

export default function init(libSrc: Lib): MangaProvider {
    const Axios = libSrc.axios
    const cheerio = libSrc.cheerio
    const { getUserAgent } = libSrc.utils
    
    class Template implements MangaProvider {
        readonly customHeaders!: Headers;
        public name: string = 'template';
        private axios!: Axios
        constructor() {
            const headers = new Headers()
            headers.set('Host', 'mangapill.com')
            headers.set('Accept-Encoding', 'gzip, deflate, br, zstd')
            headers.set('Accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8')
            headers.set('Referer', 'https://example.com/')
            headers.set('User-Agent', getUserAgent())
            this.customHeaders = headers
            this.axios = new Axios({
                baseURL: 'https://example.com/',
                headers: Object.fromEntries(headers.entries())
            })
        }
        search(query: string): Promise<MangaInfo[]> {
            throw new Error("Method not implemented.")
        }
        getMangaInfo(mangaSrc: string): Promise<MangaInfo> {
            throw new Error("Method not implemented.")
        }
        getChapterList(mangaSrc: string): Promise<Chapter[]> {
            throw new Error("Method not implemented.")
        }
        getChapterPages(chapterSrc: string): Promise<ChapterPage[]> {
            throw new Error("Method not implemented.")
        }
        getPopulars(): Promise<MangaInfo[]> {
            throw new Error("Method not implemented.")
        }
        getLastMangas(): Promise<MangaInfo[]> {
            throw new Error("Method not implemented.")
        }
    }
    return new Template()
}
