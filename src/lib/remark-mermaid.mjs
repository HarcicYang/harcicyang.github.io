function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function visit(node) {
    if (!node || !Array.isArray(node.children)) return;
    for (let index = 0; index < node.children.length; index += 1) {
        const child = node.children[index];
        if (child && child.type === "code" && child.lang === "mermaid") {
            node.children[index] = {
                type: "html",
                value: `<pre lang="mermaid"><code>${escapeHtml(child.value || "")}</code></pre>`
            };
        } else {
            visit(child);
        }
    }
}

export function remarkMermaid() {
    return function (tree) {
        visit(tree);
    };
}
