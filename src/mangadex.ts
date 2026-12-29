import type {
    MangaProvider,
    Chapter,
    ChapterPage,
    Translations,
    ServerName,
    MangaInfo,
} from "./lib/types.d.ts";
import type { Axios } from "axios";
import type { ChapterListMangadex } from "./lib/mangadex/get_chapters.ts";
import type { MangadexMangaInfo, SearchResultMangadex, Cover, CoverAttributes, Data } from "./lib/mangadex/search.d.ts";
import type { Puzzle } from "./lib/mangadex/get_pages.ts";
import type { Lib } from "./types.js"

enum MangaOrderEnum {
    asc = 'asc',
    desc = 'desc'
}
interface ChapterOrderOptions {
    createdAt?: MangaOrderEnum,
    updatedAt?: MangaOrderEnum,
    publishAt?: MangaOrderEnum,
    readableAt?: MangaOrderEnum,
    volume?: MangaOrderEnum,
    chapter?: MangaOrderEnum,
}
interface MangaOrderOptions {
    title?: MangaOrderEnum,
    year?: MangaOrderEnum,
    createdAt?: MangaOrderEnum,
    updatedAt?: MangaOrderEnum,
    latestUploadedChapter?: MangaOrderEnum,
    followedCount?: MangaOrderEnum,
    relevance?: MangaOrderEnum
}
interface GetProps {
    order: MangaOrderOptions | ChapterOrderOptions,
    maxGet: number,
    chapterRequestStepSize: number,
    maxChapterRequest: number
}


export default function init(lib: Lib): MangaProvider {
    const Axios = lib.axios 
    const { extractChapterNumber, sortChapterList} = lib.utils
    class MangaDex implements MangaProvider {
        readonly customHeaders!: Headers;
        public name: ServerName = "mangadex"
        private axios!: Axios
        private chapterOrder: Object;
        constructor() {
            this.axios = new Axios({baseURL: 'https://api.mangadex.org/'});
            this.customHeaders = new Headers()
            this.chapterOrder = this.serializeOrderObject({
                chapter: MangaOrderEnum.desc,
            })
        }
        async search(query: string): Promise<MangaInfo[]> {
            const res = await this.axios.get(`/manga`, {
                params: {
                    "title": query,
                    "includes[]": "cover_art"
                }
            })
            const json: SearchResultMangadex = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
            const results = await Promise.all(json.data.map(async (e): Promise<MangaInfo> => {
                const cover = await this.getCover(e)
                return {
                    title: e.attributes.title.en ?? Object.values(e.attributes.title)[0],
                    description: e.attributes.description.en ?? Object.values(e.attributes.description)[0],
                    src: e.id,
                    coverImage: cover
                }
            }))
            return results
        }
        async getCover(source: Data ): Promise<string | undefined> {
            try {
                let coverRelationShip = <Cover | undefined>source.relationships.find((e) => e.type === 'cover_art')
                let fname = ''
                type CoverWrap = { data: Cover }
                if (coverRelationShip && 'attributes' in coverRelationShip) {
                    fname = coverRelationShip.attributes!.fileName
                }
                else if (coverRelationShip?.id) {
                    const response = await this.axios.get(`/cover/${coverRelationShip.id}`)
                    const json: CoverWrap = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
                    fname = json.data.attributes!.fileName
                } else {
                    const response = await this.axios.get<{ data: Cover }>('/cover', {
                        params: {
                            "limit": 1,
                            "offset": 0,
                            "manga[]": source.id
                        }
                    })
                    const json: CoverWrap = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
                    fname = json.data.attributes!.fileName
                }
                return `https://uploads.mangadex.org/covers/${source.id}/${fname}`
            } catch (err) {
                return undefined
            }
        }
        async getChapterList(mangaSrc: string, chapterRequestSize = 300, chapterReqLimit = 9999): Promise<Chapter[]> {
            let chapterOffset = 0
            let chapterAc = 0;
            const languageMap = new Map<string, Chapter>()

            while (true) {
                const res = await this.axios.get(`/manga/${mangaSrc}/feed`, { 
                    params: {
                    'limit': chapterRequestSize,
                    'offset': chapterOffset,
                    'includeExternalUrl': 0,
                    'includeEmptyPages': 0,
                    'includeFuturePublishAt': 0,
                    ...this.chapterOrder}
                });
                const data: ChapterListMangadex = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
                const chapterLimit = Math.min(data.total, chapterReqLimit)
                if ((chapterAc + data.data.length) <= chapterLimit) {
                    chapterOffset += Math.min(chapterRequestSize, chapterLimit - chapterAc);
                    chapterAc += res.data.length

                    for (const chapterData of data.data) {
                        const title = `Chapter ${chapterData.attributes.chapter}` + `${chapterData.attributes.title != null ? ': ' + chapterData.attributes.title : ''}`
                        const chapterLang = chapterData.attributes.translatedLanguage as Translations
                        const chapterNumber = chapterData.attributes.chapter || extractChapterNumber(title)?.toString() || ''

                        if (languageMap.has(chapterNumber)) {
                            const chapter = languageMap.get(chapterNumber)!;
                            chapter.translation_count++
                            chapter.translations[chapterLang] = {
                                title,
                                lang: chapterLang,
                                id: chapterData.id
                            }
                            languageMap.set(chapterNumber, chapter)
                        }else {
                            languageMap.set(chapterNumber, {
                                translation_count: 1,
                                number: Number(chapterData.attributes.chapter),
                                translations: {
                                    [chapterLang]: {
                                        id: chapterData.id,
                                        lang: chapterLang,
                                        title: title,
                                    }
                                }
                            })
                        }
                    }

                } else {
                    break;
                }
            }
            const chapterList = sortChapterList((<Chapter[]>languageMap.values().toArray()))
            languageMap.clear()
            return chapterList
        }
        async getMangaInfo(mangaSrc: string): Promise<MangaInfo> {
            const res = await this.axios.get(`/manga/${mangaSrc}`, {params: {"includes[]": "cover_art"}})
            const data: MangadexMangaInfo = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
            const cover = await this.getCover(data.data)
            return {
                title: Object.values(data.data.attributes.title)[0] ?? 'No title',
                src: data.data.id,
                description: Object.values(data.data.attributes.description)[0] ?? 'No title',
                lastUploadChapterSrc: data.data.attributes.latestUploadedChapter,
                anilistId: data.data.attributes.links.al,
                coverImage: cover
            }
        }
        async getChapterPages(chapterSrc: string): Promise<ChapterPage[]> {
            const res = await this.axios.get(`/at-home/server/${chapterSrc}`)
            const data: Puzzle = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
            const { baseUrl, chapter } = data
            const pages = chapter.data.map((e, i): ChapterPage => {
                return {
                    page_index: i.toString(),
                    src: `${baseUrl}/data/${chapter.hash}/${e}`
                }
            })
            return pages
        }
        private serializeOrderObject(order: MangaOrderOptions | ChapterOrderOptions) {
            const finalOrderQuery: { [key: string]: MangaOrderEnum } = {};
            // { "order[rating]": "desc", "order[followedCount]": "desc" }
            for (const [key, value] of Object.entries(order)) {
                finalOrderQuery[`order[${key}]`] = value;
            }
            return finalOrderQuery
        }
        private async _mangaGet(props: GetProps): Promise<MangaInfo[]> {
            const orderQuery = this.serializeOrderObject(props.order)
            const res = await this.axios.get(`/manga`, {
                params: {
                    'limit': props.maxGet,
                    'offset': 0,
                    "includes[]": "cover_art",
                    ...orderQuery
                }
            })
            const data: SearchResultMangadex = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
            const mangaList =await Promise.all(data.data.map( async (e): Promise<MangaInfo> => {
                const cover = await this.getCover(e)
                return {
                    title: Object.values(e.attributes.title)?.[0] ?? 'no title',
                    src: e.id,
                    anilistId: e.attributes.links.al,
                    description: Object.values(e.attributes.description)?.[0] ?? 'no description',
                    lastUploadChapterSrc: e.attributes.latestUploadedChapter,
                    coverImage: cover
                }
            }))
            return mangaList
        }
        async getPopulars(): Promise<MangaInfo[]> {
            const order: MangaOrderOptions = {
                followedCount: MangaOrderEnum.desc,
                relevance: MangaOrderEnum.desc
            }
            return await this._mangaGet({
                order,
                chapterRequestStepSize: 1,
                maxChapterRequest: 1,
                maxGet: 60
            })
        }
        async getLastMangas(): Promise<MangaInfo[]> {
            const order: MangaOrderOptions = {
                latestUploadedChapter: MangaOrderEnum.desc,
                updatedAt: MangaOrderEnum.desc,
            }
            return await this._mangaGet({
                order,
                chapterRequestStepSize: 10,
                maxChapterRequest: 10,
                maxGet: 60
            })
        }
    }
    return new MangaDex()
}