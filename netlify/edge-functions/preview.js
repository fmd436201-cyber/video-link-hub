export default async (request, context) => {
  const url = new URL(request.url);
  const title = url.searchParams.get("title");
  const thumb = url.searchParams.get("thumb");

  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("text/html") || (!title && !thumb)) {
    return response;
  }

  let html = await response.text();
  const safeTitle = (title || "VIDEO LINK HUB").replace(/"/g, "&quot;");
  const safeThumb = (thumb || "https://via.placeholder.com/1280x720/0d1017/38bdf8?text=VIDEO+LINK+HUB").replace(/"/g, "&quot;");

  const ogTags = `
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="VIDEO LINK HUB" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="Watch / Download in HD on VIDEO LINK HUB" />
    <meta property="og:image" content="${safeThumb}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:image" content="${safeThumb}" />
  `;

  html = html.replace("</head>", `${ogTags}\n</head>`);

  return new Response(html, {
    status: response.status,
    headers: response.headers,
  });
};
