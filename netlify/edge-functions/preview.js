const BLOGS = {
  "1": "https://deshiviralbd827.blogspot.com",
  "2": "https://8kvideobd.blogspot.com"
};

const ADMIN_DB_BASE = "https://video-link-hub-default-rtdb.asia-southeast1.firebasedatabase.app";
const VIDORA_BASE = "https://viral-video-b3e0d-default-rtdb.firebaseio.com/movies";
const DEFAULT_THUMB = "https://via.placeholder.com/1280x720/0d1017/38bdf8?text=VIDEO+LINK+HUB";

function upgradeBloggerImg(url) {
  if (!url) return DEFAULT_THUMB;
  return url
    .replace(/\/s\d+(-c)?\//, "/s1600/")
    .replace(/\/w\d+-h\d+[^\/]*\//, "/s1600/")
    .replace(/\/w\d+\//, "/s1600/")
    .replace(/=s\d+(-c)?$/, "=s1600")
    .replace(/=w\d+-h\d+[^&]*$/, "=s1600");
}

export default async (request, context) => {
  const url = new URL(request.url);
  const b = url.searchParams.get("b");
  const p = url.searchParams.get("p");
  let title = url.searchParams.get("title");
  let thumb = url.searchParams.get("thumb");

  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("text/html") || (!b && !p && !title && !thumb)) {
    return response;
  }

  if (b === "0" && p) {
    try {
      const res = await fetch(`${ADMIN_DB_BASE}/manual_videos/${encodeURIComponent(p)}.json?_=${Date.now()}`);
      if (res.ok) {
        const v = await res.json();
        if (v) {
          title = (v.title || "VIDEO LINK HUB").replace(/\s+/g, " ").trim();
          if (v.thumb) thumb = String(v.thumb).trim();
        }
      }
    } catch (e) {}
  } else if (b === "3" && p) {
    try {
      const fbUrl = `${VIDORA_BASE}/${encodeURIComponent(p)}.json?_=${Date.now()}`;
      const res = await fetch(fbUrl);
      if (res.ok) {
        const m = await res.json();
        if (m) {
          title = (m.title || "VIDEO LINK HUB").replace(/\s+/g, " ").trim();
          if (m.poster) thumb = String(m.poster).trim();
        }
      }
    } catch (e) {}
  } else if (b && p && BLOGS[b]) {
    try {
      const feedUrl = `${BLOGS[b]}/feeds/posts/default/${encodeURIComponent(p)}?alt=json&_=${Date.now()}`;
      const res = await fetch(feedUrl);
      if (res.ok) {
        const data = await res.json();
        const entry = data && data.entry;
        if (entry) {
          title = ((entry.title && entry.title.$t) || "VIDEO LINK HUB").replace(/\s+/g, " ").trim();
          const htmlBody = (entry.content && entry.content.$t) || (entry.summary && entry.summary.$t) || "";
          const m = htmlBody.match(/<img[^>]+src=['"]([^'"]+)['"]/i);
          if (m && m[1]) {
            thumb = upgradeBloggerImg(m[1]);
          } else if (entry.media$thumbnail && entry.media$thumbnail.url) {
            thumb = upgradeBloggerImg(entry.media$thumbnail.url);
          }
        }
      }
    } catch (e) {}
  }

  let html = await response.text();
  const safeTitle = (title || "VIDEO LINK HUB").replace(/"/g, "&quot;");
  const safeThumb = ((b === "3" || b === "0") ? (thumb || DEFAULT_THUMB) : upgradeBloggerImg(thumb)).replace(/"/g, "&quot;");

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
