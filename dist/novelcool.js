export default function init(libSrc) {
    const Axios = libSrc.axios;
    const cheerio = libSrc.cheerio;
    const { sortChapterList, extractChapterNumber, getUserAgent } = libSrc.utils;
    class Novelcool {
        name = 'novelcool';
        customHeaders;
        axios;
        constructor() {
            this.customHeaders = new Headers({});
            this.axios = new Axios({
                baseURL: 'https://es.novelcool.com/',
                headers: Object.fromEntries(this.customHeaders.entries())
            });
        }
        async search(query) {
            const response = await this.axios.get(`/search/?name_sel=contain&name=${query}`);
            const $ = cheerio.load(response.data);
            const mangaList = [];
            $('.site-content').find('.category-book-list').find('.book-item').each((_, mangaElement) => {
                const result = this.extractMangaInfo($, mangaElement);
                mangaList.push(result);
            });
            return mangaList;
        }
        async getChapterList(mangaSrc) {
            const response = await this.axios.get(`/novel/${mangaSrc}.html`);
            const $ = cheerio.load(response.data);
            const langIsoMap = {
                "Portugues": "pt-br",
                "English": "en",
                "Español": "es",
                "Français": "fr",
                "русский": "ru",
                "lingua italiana": "it",
                "Deutsch": "de"
            };
            const avalibeTranslations = [];
            $('.bookinfo-lang-list .bookinfo-lang-content > a').each((_, ele) => {
                const languageStr = $('span', ele).text()?.trim() || 'none';
                if (langIsoMap[languageStr] && langIsoMap[languageStr] !== 'es') {
                    avalibeTranslations.push(langIsoMap[languageStr]);
                }
            });
            const chapterMap = new Map();
            const regex = new RegExp(/chapter\/(.+)$/);
            const parseChapter = ($, lang) => {
                $('.chapter-item-list .chp-inner-ls > .chp-item')
                    .each((index, element) => {
                    const chapterUrl = $('a', element).attr('href');
                    if (chapterUrl) {
                        const chapterId = regex.exec(chapterUrl)?.[1];
                        const chapterTitle = $('.chapter-item-title .chapter-item-headtitle', element).text().trim();
                        const chapterNumber = extractChapterNumber(chapterTitle) || index;
                        if (chapterMap.has(chapterNumber)) {
                            const ch = chapterMap.get(chapterNumber);
                            ch.translations[lang] = {
                                id: chapterId,
                                lang: lang,
                                title: chapterTitle
                            };
                            ch.translation_count++;
                            chapterMap.set(chapterNumber, ch);
                        }
                        else {
                            chapterMap.set(chapterNumber, {
                                translation_count: 1,
                                number: chapterNumber,
                                translations: {
                                    [lang]: {
                                        id: chapterId,
                                        lang: lang,
                                        title: chapterTitle
                                    }
                                }
                            });
                        }
                    }
                });
            };
            parseChapter($, 'es');
            for (const lang of avalibeTranslations) {
                const langprefix = lang === 'pt-br' ? 'br' : lang;
                const response = await this.axios.get(`/novel/${mangaSrc}.html`, {
                    baseURL: `https://${langprefix}.novelcool.com/`
                });
                const $ = cheerio.load(response.data);
                parseChapter($, lang);
            }
            const chapterList = chapterMap.values().toArray();
            chapterMap.clear();
            return sortChapterList(chapterList);
        }
        async getChapterPages(chapterSrc) {
            const response = await this.axios.get('/chapter/' + chapterSrc + '-10-1.html');
            const $ = cheerio.load(response.data);
            const pages = $('.site-content .mangaread-page .mangaread-pagenav .sl-page > option').length / 2;
            const imgList = [];
            $('.mangaread-img > .pic_box').each((index, Element) => {
                const img = $(Element).find('img').attr('src');
                imgList.push({ page_index: index.toString(), src: img });
            });
            for (let i = 1; i < pages; i++) {
                const response = await this.axios.get('chapter/' + chapterSrc + `-10-${i + 1}.html`);
                const $ = cheerio.load(response.data);
                $('.mangaread-img > .pic_box').each((index, Element) => {
                    const img = $(Element).find('img').attr('src');
                    imgList.push({ page_index: index.toString(), src: img });
                });
            }
            return imgList;
        }
        async getLastMangas() {
            return await this.get_category(`latest`);
        }
        async getMangaInfo(mangaSrc) {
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
            };
        }
        async getPopulars() {
            return await this.get_category(`popular_1`);
        }
        extractMangaInfo($, mangaElement) {
            const genresList = [];
            let regex = /\/([^\/]+)\.html$/;
            const index = $(mangaElement).find('.book-info');
            const id = $(mangaElement).find('.book-pic a').attr('href')?.match(regex);
            const title = index.find('.book-name').text();
            const img = $(mangaElement).find('.book-pic a img').attr('cover_url') ?? $(mangaElement).find('.book-pic a img').attr('lazy_url');
            const mangaObject = {
                src: [...id][1],
                title: title,
                coverImage: img,
            };
            return mangaObject;
        }
        pagination($) {
            const currentPage = $(".page-navone").find('.vertical-top a .select').text();
            const lastPage = $(".page-navone .visible-inlineblock-pm .para-h8").text();
            return {
                currentPage: currentPage,
                lastPage: lastPage
            };
        }
        async get_category(categoryUrl) {
            const response = await this.axios.get('/category/' + categoryUrl + '.html');
            const $ = cheerio.load(response.data);
            const mangaList = [];
            $('.site-content').find('.category-book-list').find('.book-item').each((_mangaIndex, mangaElement) => {
                const result = this.extractMangaInfo($, mangaElement);
                mangaList.push(result);
            });
            return mangaList;
        }
    }
    return new Novelcool();
}
