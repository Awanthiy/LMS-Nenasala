function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function esc(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// A made-up page so the teacher has something to look at while there is no file storage yet.
export function samplePage(fileName: string, kind: "image" | "pdf", studentName: string) {
  const seed = hash(fileName + studentName);
  let body = "";

  if (kind === "pdf") {
    for (let i = 0; i < 17; i++) {
      const w = 340 + ((seed + i * 53) % 190);
      body += `<rect x="40" y="${130 + i * 38}" width="${w}" height="10" rx="5" fill="#e2e8f0"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><rect width="600" height="800" fill="#ffffff"/><rect width="600" height="90" fill="#fef3c7"/><text x="40" y="56" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="#92400e">PDF - ${esc(fileName)}</text>${body}<text x="40" y="780" font-family="Arial, sans-serif" font-size="13" fill="#94a3b8">Sample page - ${esc(studentName)}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  for (let i = 0; i < 16; i++) {
    const y = 170 + i * 38;
    body += `<line x1="36" y1="${y}" x2="564" y2="${y}" stroke="#bfdbfe" stroke-width="1.5"/>`;
    if (i < 11 && (seed + i * 7) % 5 !== 0) {
      const waves = 4 + ((seed >>> (i % 8)) % 9);
      let d = `M70 ${y - 6} q10 -14 20 0`;
      for (let w = 0; w < waves; w++) d += " t20 0";
      body += `<path d="${d}" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><rect width="600" height="800" fill="#fffef7"/><line x1="56" y1="0" x2="56" y2="800" stroke="#fca5a5" stroke-width="2"/>${body}<text x="70" y="64" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="#334155">${esc(studentName)}</text><text x="70" y="94" font-family="Arial, sans-serif" font-size="14" fill="#64748b">${esc(fileName)}</text><text x="70" y="122" font-family="Arial, sans-serif" font-size="13" fill="#94a3b8">Sample page</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
