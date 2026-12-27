export default function init(libSrc) {
    const Axios = libSrc.axios;
    const cheerio = libSrc.cheerio;
    const { getUserAgent, extractChapterNumber } = libSrc.utils;
    class WeebCentral {
        customHeaders;
        name = 'weebcentral';
        axios;
        constructor() {
            const headers = new Headers();
            headers.set('Host', 'weebcentral.com');
            headers.set('Referer', 'https://weebcentral.com/');
            headers.set('User-Agent', getUserAgent());
            this.customHeaders = headers;
            this.axios = new Axios({
                baseURL: 'https://weebcentral.com/',
                headers: Object.fromEntries(headers.entries())
            });
        }
        async search(query) {
            const formData = new FormData();
            formData.append('text', query);
            const req = await fetch('https://weebcentral.com/search/simple?location=main', {
                method: "POST",
                headers: this.customHeaders,
                body: formData
            });
            if (!req.ok)
                throw new Error("Request failed");
            const doc = await req.text();
            const $ = cheerio.load(doc);
            const results = new Array();
            $("a.btn.join-item").each((_, el) => {
                const src = $(el).attr("href");
                const title = $("div.text-ellipsis", el).text().trim().replaceAll('\n', "") || "Untitled";
                const picture = $("img", el).attr("src");
                if (src) {
                    results.push({
                        src: (src.split("series/"))?.[1],
                        title: title,
                        coverImage: picture
                    });
                }
            });
            return results;
        }
        async getMangaInfo(mangaSrc) {
            const req = await this.axios.get(`/series/${mangaSrc}`);
            const $ = cheerio.load(req.data);
            return {
                src: mangaSrc,
                description: $("main.bg-base-100 div#top section.flex section.flex section li p.break-words").text(),
                title: $("h1.font-bold").first().text() || 'Untitled',
                coverImage: $("main.bg-base-100 div#top section.flex section.flex-col section.flex picture img").attr("src")
            };
        }
        async getChapterList(mangaSrc) {
            const [mangaId] = mangaSrc.split('/');
            const req = await this.axios.get(`/series/${mangaId}/full-chapter-list`);
            const $ = cheerio.load(req.data);
            const chatperList = new Array();
            $("div.flex").each((index, el) => {
                const src = $("a.items-center", el).attr("href");
                const title = $("a.items-center span.grow.flex span", el).first().text().trim().replaceAll("\n", "");
                if (src) {
                    chatperList.push({
                        number: extractChapterNumber(title) || index,
                        translation_count: 1,
                        translations: {
                            'en': {
                                lang: 'en',
                                id: src.split('chapters/')[1],
                                title: title
                            }
                        }
                    });
                }
            });
            return chatperList;
        }
        async getChapterPages(chapterSrc) {
            const req = await this.axios.get(`/chapters/${chapterSrc}/images`);
            const $ = cheerio.load(req.data);
            const pages = new Array();
            $("section > img").each((i, el) => {
                pages.push({
                    page_index: i.toString(),
                    src: el.attribs['src']
                });
            });
            return pages;
        }
        async getPopulars() {
            const req = await this.axios.get('/hot-series?sort=weekly_views');
            const $ = cheerio.load(req.data);
            const results = new Array();
            $("a").each((_, el) => {
                const src = el.attribs['href'];
                if (src) {
                    results.push({
                        src: (src.split("series/"))?.[1],
                        title: $(el).first().text() || 'Untitled'
                    });
                }
            });
            return results;
        }
        async getLastMangas() {
            const results = new Array();
            for (let page = 1; page <= 8; page++) {
                try {
                    const req = await this.axios.get(`/latest-updates/${page}`);
                    const $ = cheerio.load(req.data);
                    $("article.tooltip").each((_, el) => {
                        const anchor = $("a.aspect-square", el);
                        const src = $(anchor).attr("href");
                        const image = $("img", anchor).attr("src");
                        const title = $("a.flex div", el).first().find("div").text().trim().replaceAll("\n", "");
                        const desc = $("a.flex div", el).first().next().find("span").text();
                        if (src) {
                            results.push({
                                src: (src.split("series/"))?.[1],
                                title: title || 'Untitled',
                                description: desc,
                                coverImage: image
                            });
                        }
                    });
                }
                catch (e) { }
            }
            return results;
        }
    }
    return new WeebCentral();
}
