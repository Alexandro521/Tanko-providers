import  {Axios} from "axios"
import {utils}  from "./lib/utils.d.ts"
import * as cheerio from "cheerio"
import type { MangaProvider } from "./lib/types.d.ts"

export interface Lib{
    utils:  typeof utils,
    axios:  typeof Axios,
    cheerio: typeof cheerio
}

export type InitFn = (libSrc: Lib) => MangaProvider