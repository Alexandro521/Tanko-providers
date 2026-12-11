import type { Chapter, ChapterLanguage, Translations, WSZ } from "./types.d.ts";
import { type ColorName } from "chalk";

export namespace utils {
    const getUserAgent: () => string;
    function timeDiff(time: number): string;
    function timeStringToInt(str: string, utc?: boolean): {
        year: number;
        month: number;
        day: number;
        hour: number;
        minute: number;
        second: number;
    };
    function timeSkipFormater(timeDiff: string): string;
    function sortChapterList(chapters: Chapter[], sort?: 'asc' | 'desc'): Chapter[];
    function extractChapterNumber(str: string): number | undefined;
    function extractTitleByLang(chapter: Chapter, targetLangIso: Translations): string;
    function makeDir(root: string, ...paths: string[]): Promise<string>;
    function debounce<T>(func: Function, delay: number): (...args: T[]) => Promise<void>;
    function centerX(width: number, containerWidth: number, padding?: number): number;
    interface VirtualWindowInput {
        rows: number;
        columns: number;
        cellPxWidth: number;
        cellPxHeigth: number;
        position?: {
            x: number;
            y: number;
        };
    }
    function virtualWindow(props: VirtualWindowInput): WSZ;
    function slice(str: string, maxLength: number, padding?: number): string;
    function fuzzyMatch(s: string, stringComp: string): number;
    function getRuntimeEnvironment(): "Browser" | "Bun" | "Node" | "Unknown" | "Web Worker";
    function versionChecker(): Promise<false | undefined>;
    function extractChapterSrcByLang(chapter: Chapter, lang: Translations): ChapterLanguage;
    function isAcceptedContentTypeImage(header: string): boolean;
    type GradientColor = ColorName[];
    type LevelColor = {
        [key: number]: ColorName;
    };
    type ProgessColor = ColorName | GradientColor | LevelColor;
    interface ProgresBarOptions {
        length: number;
        progress: number;
        progressColor?: ProgessColor;
        percentColor?: ColorName | 'auto';
        color?: ColorName;
        defaultChar?: string;
        progressChar?: string;
        tipChar?: string;
        startChar?: string;
        label?: string;
        postfix?: string;
        showProgress?: boolean;
    }
    function progressBar(options: ProgresBarOptions): string;
    function ObjectDiff<T extends Object>(a: T, b: T): number;
    const lexicographicSort: (a: string, b: string) => number;
}