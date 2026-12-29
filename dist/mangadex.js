var MangaOrderEnum;
(function (MangaOrderEnum) {
    MangaOrderEnum["asc"] = "asc";
    MangaOrderEnum["desc"] = "desc";
})(MangaOrderEnum || (MangaOrderEnum = {}));
export default function init(lib) {
    const Axios = lib.axios;
    const { extractChapterNumber, sortChapterList } = lib.utils;
    class MangaDex {
        customHeaders;
        name = "mangadex";
        axios;
        chapterOrder;
        constructor() {
            this.axios = new Axios({ baseURL: 'https://api.mangadex.org/' });
            this.customHeaders = new Headers();
            this.chapterOrder = this.serializeOrderObject({
                chapter: MangaOrderEnum.desc,
            });
        }
        async search(query) {
            const res = await this.axios.get(`/manga`, {
                params: {
                    "title": query,
                    "includes[]": "cover_art"
                }
            });
            const json = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
            const results = await Promise.all(json.data.map(async (e) => {
                const cover = await this.getCover(e);
                return {
                    title: e.attributes.title.en ?? Object.values(e.attributes.title)[0],
                    description: e.attributes.description.en ?? Object.values(e.attributes.description)[0],
                    src: e.id,
                    coverImage: cover
                };
            }));
            return results;
        }
        async getCover(source) {
            try {
                let coverRelationShip = source.relationships.find((e) => e.type === 'cover_art');
                let fname = '';
                if (coverRelationShip && 'attributes' in coverRelationShip) {
                    fname = coverRelationShip.attributes.fileName;
                }
                else if (coverRelationShip?.id) {
                    const response = await this.axios.get(`/cover/${coverRelationShip.id}`);
                    const json = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
                    fname = json.data.attributes.fileName;
                }
                else {
                    const response = await this.axios.get('/cover', {
                        params: {
                            "limit": 1,
                            "offset": 0,
                            "manga[]": source.id
                        }
                    });
                    const json = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
                    fname = json.data.attributes.fileName;
                }
                return `https://uploads.mangadex.org/covers/${source.id}/${fname}`;
            }
            catch (err) {
                return undefined;
            }
        }
        async getChapterList(mangaSrc, chapterRequestSize = 300, chapterReqLimit = 9999) {
            let chapterOffset = 0;
            let chapterAc = 0;
            const languageMap = new Map();
            while (true) {
                const res = await this.axios.get(`/manga/${mangaSrc}/feed`, {
                    params: {
                        'limit': chapterRequestSize,
                        'offset': chapterOffset,
                        'includeExternalUrl': 0,
                        'includeEmptyPages': 0,
                        'includeFuturePublishAt': 0,
                        ...this.chapterOrder
                    }
                });
                const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
                const chapterLimit = Math.min(data.total, chapterReqLimit);
                if ((chapterAc + data.data.length) <= chapterLimit) {
                    chapterOffset += Math.min(chapterRequestSize, chapterLimit - chapterAc);
                    chapterAc += res.data.length;
                    for (const chapterData of data.data) {
                        const title = `Chapter ${chapterData.attributes.chapter}` + `${chapterData.attributes.title != null ? ': ' + chapterData.attributes.title : ''}`;
                        const chapterLang = chapterData.attributes.translatedLanguage;
                        const chapterNumber = chapterData.attributes.chapter || extractChapterNumber(title)?.toString() || '';
                        if (languageMap.has(chapterNumber)) {
                            const chapter = languageMap.get(chapterNumber);
                            chapter.translation_count++;
                            chapter.translations[chapterLang] = {
                                title,
                                lang: chapterLang,
                                id: chapterData.id
                            };
                            languageMap.set(chapterNumber, chapter);
                        }
                        else {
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
                            });
                        }
                    }
                }
                else {
                    break;
                }
            }
            const chapterList = sortChapterList(languageMap.values().toArray());
            languageMap.clear();
            return chapterList;
        }
        async getMangaInfo(mangaSrc) {
            const res = await this.axios.get(`/manga/${mangaSrc}`, { params: { "includes[]": "cover_art" } });
            const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
            const cover = await this.getCover(data.data);
            return {
                title: Object.values(data.data.attributes.title)[0] ?? 'No title',
                src: data.data.id,
                description: Object.values(data.data.attributes.description)[0] ?? 'No title',
                lastUploadChapterSrc: data.data.attributes.latestUploadedChapter,
                anilistId: data.data.attributes.links.al,
                coverImage: cover
            };
        }
        async getChapterPages(chapterSrc) {
            const res = await this.axios.get(`/at-home/server/${chapterSrc}`);
            const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
            const { baseUrl, chapter } = data;
            const pages = chapter.data.map((e, i) => {
                return {
                    page_index: i.toString(),
                    src: `${baseUrl}/data/${chapter.hash}/${e}`
                };
            });
            return pages;
        }
        serializeOrderObject(order) {
            const finalOrderQuery = {};
            for (const [key, value] of Object.entries(order)) {
                finalOrderQuery[`order[${key}]`] = value;
            }
            return finalOrderQuery;
        }
        async _mangaGet(props) {
            const orderQuery = this.serializeOrderObject(props.order);
            const res = await this.axios.get(`/manga`, {
                params: {
                    'limit': props.maxGet,
                    'offset': 0,
                    "includes[]": "cover_art",
                    ...orderQuery
                }
            });
            const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
            const mangaList = await Promise.all(data.data.map(async (e) => {
                const cover = await this.getCover(e);
                return {
                    title: Object.values(e.attributes.title)?.[0] ?? 'no title',
                    src: e.id,
                    anilistId: e.attributes.links.al,
                    description: Object.values(e.attributes.description)?.[0] ?? 'no description',
                    lastUploadChapterSrc: e.attributes.latestUploadedChapter,
                    coverImage: cover
                };
            }));
            return mangaList;
        }
        async getPopulars() {
            const order = {
                followedCount: MangaOrderEnum.desc,
                relevance: MangaOrderEnum.desc
            };
            return await this._mangaGet({
                order,
                chapterRequestStepSize: 1,
                maxChapterRequest: 1,
                maxGet: 60
            });
        }
        async getLastMangas() {
            const order = {
                latestUploadedChapter: MangaOrderEnum.desc,
                updatedAt: MangaOrderEnum.desc,
            };
            return await this._mangaGet({
                order,
                chapterRequestStepSize: 10,
                maxChapterRequest: 10,
                maxGet: 60
            });
        }
    }
    return new MangaDex();
}
