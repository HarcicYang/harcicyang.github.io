import { getCollection, type CollectionEntry } from "astro:content";

export interface BlogPostItem {
    entry: CollectionEntry<"posts">;
    year: string;
    month: string;
    day: string;
    slug: string;
    title: string;
    date: Date;
    dateIso: string;
    dateDisplay: string;
    tags: string[];
    url: string;
    cardExcerpt: string;
    searchExcerpt: string;
    hasSeparateExcerpt: boolean;
}

function stripMarkdownToText(markdown: string): string {
    return markdown
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/<[^>]+>/g, " ")
        .replace(/^\s*>\s*\[![^\]]+\]\s*/gim, "")
        .replace(/^\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/gm, "")
        .replace(/(\*\*|__|~~|\*|_)/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

function truncateText(text: string, limit: number): string {
    if (text.length <= limit) return text;
    return text.slice(0, Math.max(0, limit - 3)) + "...";
}

function formatDateInAsiaShanghai(date: Date): { year: string; month: string; day: string } {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    return { year: get("year"), month: get("month"), day: get("day") };
}

export async function getAllPosts(): Promise<BlogPostItem[]> {
    const entries = await getCollection("posts");
    const items = entries.map((entry): BlogPostItem => {
        const match = /^(\d{4})-(\d{2})-(\d{2})-(.+)$/.exec(entry.id);
        const fallbackDate = formatDateInAsiaShanghai(entry.data.date);
        const year = match ? match[1] : fallbackDate.year;
        const month = match ? match[2] : fallbackDate.month;
        const day = match ? match[3] : fallbackDate.day;
        const slug = match ? match[4] : entry.id;

        const rawBody = (entry.body ?? "").trim();
        const paragraphs = rawBody ? rawBody.split(/\r?\n\s*\r?\n/) : [];
        const firstParagraph = paragraphs[0] ?? "";
        const plainExcerpt = stripMarkdownToText(firstParagraph);
        const hasSeparateExcerpt = paragraphs.length > 1 && plainExcerpt.length > 0;

        return {
            entry,
            year,
            month,
            day,
            slug,
            title: entry.data.title,
            date: entry.data.date,
            dateIso: `${year}-${month}-${day}`,
            dateDisplay: `${year} 年 ${month} 月 ${day} 日`,
            tags: entry.data.tags ?? [],
            url: `/blog/${year}/${month}/${day}/${encodeURIComponent(slug)}/`,
            cardExcerpt: hasSeparateExcerpt ? truncateText(plainExcerpt, 140) : "",
            searchExcerpt: truncateText(plainExcerpt, 200),
            hasSeparateExcerpt
        };
    });

    items.sort((a, b) => {
        const diff = b.date.valueOf() - a.date.valueOf();
        if (diff !== 0) return diff;
        return b.entry.id.localeCompare(a.entry.id);
    });

    return items;
}
