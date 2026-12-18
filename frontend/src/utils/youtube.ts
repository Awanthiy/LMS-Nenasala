const ID = /^[\w-]{11}$/;

export function getYouTubeId(input: string): string | null {
  try {
    const url = new URL(input.trim());
    const host = url.hostname.replace(/^www\./, "");

    let id: string | null = null;

    if (host === "youtu.be") {
      id = url.pathname.slice(1).split("/")[0] || null;
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") {
        id = url.searchParams.get("v");
      } else {
        const match = url.pathname.match(/^\/(embed|shorts|live)\/([\w-]{11})/);
        id = match ? match[2] : null;
      }
    }

    return id && ID.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function youtubeUrl(id: string) {
  return `https://youtu.be/${id}`;
}
