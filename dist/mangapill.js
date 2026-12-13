export default function init(libSrc) {
    const Axios = libSrc.axios;
    const cheerio = libSrc.cheerio;
    const { extractChapterNumber, getUserAgent } = libSrc.utils;
    class MangaPill {
        customHeaders;
        name = 'mangapill';
        axios;
        constructor() {
            const headers = new Headers();
            headers.set('Host', 'mangapill.com');
            headers.set('Accept-Encoding', 'gzip, deflate, br, zstd');
            headers.set('Accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8');
            headers.set('Referer', 'https://mangapill.com/');
            headers.set('User-Agent', getUserAgent());
            this.customHeaders = headers;
            this.axios = new Axios({
                baseURL: 'https://mangapill.com/',
                headers: Object.fromEntries(headers.entries())
            });
        }
        async search(query) {
            const res = await this.axios.get(`/quick-search?q=${query}`);
            const results = new Array();
            const $ = cheerio.load(res.data);
            $('div.grid a').each((_, anchor) => {
                const mangaSrc = anchor.attribs['href'];
                const title = $(anchor).find('div.ml-3 div.flex div.font-black').text();
                const coverSrc = ($(anchor).find('img.object-cover').attr())?.['src'];
                results.push({
                    src: mangaSrc,
                    title: title,
                    coverImage: coverSrc
                });
            });
            return results;
        }
        async getMangaInfo(mangaSrc) {
            const res = await this.axios.get(mangaSrc);
            const $ = cheerio.load(res.data);
            return {
                src: mangaSrc,
                title: $('div h1').text(),
                coverImage: ($('div.container div.text-transparent img.lazy.object-cover').attr())?.['data-src'],
                description: ($('div.container div.flex div.flex.flex-col div.mb-3 p.text-sm')).text(),
            };
        }
        async getChapterList(mangaSrc) {
            const res = await this.axios.get(mangaSrc);
            const $ = cheerio.load(res.data);
            const chapters = new Array();
            $('div#chapters div a').each((index, anchor) => {
                const title = (anchor.attribs['title'] || 'untitled');
                const chapterLang = {
                    id: anchor.attribs['href'],
                    title: title.trimStart(),
                    lang: 'en',
                };
                chapters.push({
                    number: extractChapterNumber(title) || index + 1,
                    translation_count: 1,
                    translations: {
                        en: chapterLang
                    },
                });
            });
            return chapters;
        }
        async getChapterPages(chapterSrc) {
            const res = await this.axios.get(chapterSrc);
            const $ = cheerio.load(res.data);
            const pages = new Array();
            $('img[loading=lazy]').each((index, picture) => {
                const src = picture.attribs['data-src'] || 'https://i.imgur.com/vwceyg5.jpeg';
                pages.push({
                    page_index: index.toString(),
                    src: src
                });
            });
            return pages;
        }
        async getPopulars() {
            const doc = await this.axios.get('/');
            const $ = cheerio.load(doc.data);
            const results = new Array();
            $('div.container.py-4').last().find('div.grid > div').each((_, root) => {
                const src = $(root).find('a').attr('href');
                const coverImage = $(root).find('a img').attr('data-src');
                const title = $(root).find('div a div').text().trim();
                results.push({
                    src,
                    title,
                    coverImage,
                });
            });
            return results;
        }
        async getLastMangas() {
            const res = await this.axios.get('/chapters');
            const $ = cheerio.load(res.data);
            const results = new Array();
            $('img.lazy[data-src]').each((_, root) => {
                const div = root.parent?.parent?.parent;
                const anchor = $(div).find('div.px-1 a.text-secondary');
                const src = (anchor.attr())?.['href'];
                const coverImage = root.attribs?.['data-src'];
                const title = $(div).find('div.px-1 a.leading-tight.text-secondary div.font-bold').text().trim();
                const description = $(div).find('div.px-1 a div.leading-tight').text();
                results.push({
                    src,
                    title,
                    description,
                    coverImage,
                });
            });
            return results;
        }
    }
    return new MangaPill();
}
