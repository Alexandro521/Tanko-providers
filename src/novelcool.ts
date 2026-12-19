import type { Axios } from "axios"
import type {
    Chapter,
    ChapterPage,
    ServerName,
    MangaProvider,
    SearchResult,
    MangaInfo
} from "./lib/types.js"

import type { Lib } from "./types.js"
import type { CheerioAPI } from "cheerio"
import type { Element } from "domhandler"

export default function init(libSrc: Lib): MangaProvider {
    const Axios = libSrc.axios
    const cheerio = libSrc.cheerio
    const { sortChapterList, extractChapterNumber, getUserAgent } = libSrc.utils

    class Novelcool implements MangaProvider{
        public name = 'novelcool'
        public customHeaders!: Headers
        private axios!: Axios
        constructor(){
            this.customHeaders = new Headers({
                    "User-Agent": getUserAgent()
            })
            this.axios = new Axios({
                baseURL: 'https://es.novelcool.com/',
                headers: Object.fromEntries(this.customHeaders.entries())
            })
        }
        async search(query: string): Promise<MangaInfo[]> {
            const response = await this.axios.get(`/search/?name_sel=contain&name=${query}`);
            const $ = cheerio.load(response.data);
            //const categoryTitle = $('.category-headline-bar .category-title').text()
            const mangaList:MangaInfo[] = []
            $('.site-content').find('.category-book-list').find('.book-item').each((_,mangaElement) => {
                const result = this.extractMangaInfo($, mangaElement);
                mangaList.push(result)
            })
            return  mangaList
        }
        async getChapterList(mangaSrc: string): Promise<Chapter[]> {
            const response = await this.axios.get(`/novel/${mangaSrc}.html`);
             const $ = cheerio.load(response.data);
                const chaptersList: Chapter[] = []
                const chapters = $(' .chapter-item-list  .chp-inner-ls > .chp-item');
                for (let i = 0; i < chapters.length; i++) {
                    const Element = chapters[i]
                    const chapterId = {
                        ...$(Element).find('a').attr('href')?.match(/chapter\/(.+)$/
                        )
                    }[1]
                    const chapterTitle = $(Element).find('.chapter-item-title .chapter-item-headtitle').text();
                    chaptersList.push({
                        translation_count: 1,
                        number: extractChapterNumber(chapterTitle) || i,
                        translations: {
                            es: {
                                id: chapterId,
                                lang: 'es',
                                title: chapterTitle
                            }
                        }
                    })
                }
                return sortChapterList(chaptersList)
            }
            async getChapterPages(chapterSrc: string): Promise<ChapterPage[]> {
                const response = await this.axios.get('/chapter/' + chapterSrc + '-10-1.html');
                const $ = cheerio.load(response.data);
                const pages = $('.site-content .mangaread-page .mangaread-pagenav .sl-page > option').length / 2
                const imgList: ChapterPage[] = []
                $('.mangaread-img > .pic_box').each((index, Element) => {
                    const img = $(Element).find('img').attr('src')!
                    imgList.push({page_index: index.toString(), src: img})
                })
                for (let i = 1; i < pages; i++) {
                    const response = await this.axios.get('chapter/' + chapterSrc + `-10-${i + 1}.html`);
                    const $ = cheerio.load(response.data)
                    $('.mangaread-img > .pic_box').each((index, Element) => {
                        const img = $(Element).find('img').attr('src')!
                        imgList.push({page_index: index.toString(), src: img})
                    })
                }
                return imgList
            }
        async getLastMangas(): Promise<MangaInfo[]> {
             return await this.get_category(`latest`)

        }
        async getMangaInfo(mangaSrc: string): Promise<MangaInfo> {
            const response = await this.axios.get(`/novel/${mangaSrc}.html`);
            const $ = cheerio.load(response.data);
            const img = $('.bookinfo-pic-img ').attr('src');
            const title = $('.bk-side-intro .bk-side-intro-most .bookinfo-title').text();
            const description = $('.bk-summary .bk-summary-txt').text();
            return {
                coverImage: img,
                title: title,
                description: description,
                src: mangaSrc
            }
        }
        async getPopulars(): Promise<MangaInfo[]> {
            return await this.get_category(`popular_1`)
        }
        extractMangaInfo($: CheerioAPI, mangaElement: Element): MangaInfo {
            const genresList: string[] = [];
            let regex = /\/([^\/]+)\.html$/;
            const index = $(mangaElement).find('.book-info');
            const id = $(mangaElement).find('.book-pic a').attr('href')?.match(regex)!
            const title = index.find('.book-name').text();
            const img = $(mangaElement).find('.book-pic a img').attr('cover_url') ?? $(mangaElement).find('.book-pic a img').attr('lazy_url');

            const mangaObject: MangaInfo = {
                src: [...id][1],
                title: title,
                coverImage: img,
            }
            return mangaObject
        }
        pagination($:CheerioAPI){

            const currentPage = $(".page-navone").find('.vertical-top a .select').text();
            const lastPage = $(".page-navone .visible-inlineblock-pm .para-h8").text();
            return {
                currentPage: currentPage,
                lastPage: lastPage
            }
        }
        async get_category(categoryUrl: string) {
            const response = await this.axios.get('/category/' + categoryUrl + '.html');
            const $ = cheerio.load(response.data);
            const mangaList: MangaInfo[] = []
            $('.site-content').find('.category-book-list').find('.book-item').each((_mangaIndex, mangaElement) => {
                const result = this.extractMangaInfo($, mangaElement);
                mangaList.push(result)
            })
            return mangaList
        }

    }
    return new Novelcool()
}