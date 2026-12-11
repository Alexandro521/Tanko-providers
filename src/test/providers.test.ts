import registry from "../../registry.json" with {type: "json"}
import { expect, test, describe } from 'bun:test'
import { Axios } from 'axios'
import * as cheerio from 'cheerio'
import path from 'path'
import type { utils as Utils } from '../lib/utils.js'
import type {InitFn} from '../types.d.ts'
import type { Chapter, MangaInfo } from "../lib/types.js"

const utils = <typeof Utils>await import(process.env.UTILS_MODULE as string)

for (const prov of registry.providers) {
    let mangaInfo: MangaInfo;
    let populars: MangaInfo[];
    let chapterList: Chapter[]

    const modulePath = path.join(process.cwd(), prov.path)
    const providerModule = <InitFn> (await import(modulePath))!.default
    const provider = providerModule({
        utils: utils,
        axios: Axios,
        cheerio
    })
    expect(provider).toBeDefined()
    describe(`Test ${provider.name} server`, async () => {
        try {
            test(`Search`, async () => {
                let searchResults = await provider!.search('one piece')
                expect(searchResults).toBeDefined()
                expect(searchResults.length).toBeGreaterThan(0)
                expect(searchResults[0]!.src).toBeDefined()
            })
            test('get Populars', async ()=>{
                populars = await provider!.getPopulars()
                expect(populars).toBeDefined()
                expect(populars.length).toBeGreaterThan(0)
                expect(populars[0]!.src).toBeDefined()
            })
            test('get Recently', async ()=>{
                let recently = await provider!.getLastMangas()
                expect(recently).toBeDefined()
                expect(recently.length).toBeGreaterThan(0)
            })
            test('get Mangainfo', async () => {
                mangaInfo = await provider!.getMangaInfo(populars![0]!.src)
                expect(mangaInfo).toBeDefined()
                expect(mangaInfo.src).toBeDefined()
            })
            test('get ChapterList', async () => {
                chapterList = await provider!.getChapterList(populars[0]!.src)
                expect(chapterList).toBeDefined()
                expect(chapterList.length).toBeGreaterThan(0)
                expect(chapterList[0].translations).toBeDefined()
            })
            test(`get Pages`, async () => {
                const targetChapterSrc = utils.extractChapterSrcByLang(chapterList[0], 'en')
                expect(targetChapterSrc.id).toBeDefined()
                let chapterPages = await provider!.getChapterPages(targetChapterSrc.id)
                expect(chapterPages).toBeDefined()
                expect(chapterPages.length).toBeGreaterThan(0)
                expect(chapterPages[0].src).toBeDefined()
            })
        } catch (e) {
            if (e instanceof Error) {
                console.log(e.message)
            }
        }
    })
}