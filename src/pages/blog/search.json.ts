import type { APIRoute } from "astro";
import { getAllPosts } from "../../lib/posts";

export const GET: APIRoute = async () => {
    const posts = await getAllPosts();
    const payload = posts.map((post) => ({
        title: post.title,
        url: post.url,
        date: post.dateIso,
        excerpt: post.searchExcerpt,
        tags: post.tags
    }));
    return new Response(JSON.stringify(payload, null, 2), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
    });
};
