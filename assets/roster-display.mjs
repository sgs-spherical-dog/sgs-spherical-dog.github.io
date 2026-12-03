export function artFrame([atlas, column, row, rows], title, eager = false) {
  const frame = document.createElement("span");
  frame.className = "art-frame";
  const image = document.createElement("img");
  const file = String(atlas).padStart(2, "0") + ".webp";
  image.src = new URL(`../cards/atlases/${file}`, import.meta.url);
  image.alt = title;
  image.loading = eager ? "eager" : "lazy";
  image.decoding = "async";
  image.style.width = "400%";
  image.style.height = rows * 100 + "%";
  image.style.left = -column * 100 + "%";
  image.style.top = -row * 100 + "%";
  frame.append(image);
  return frame;
}

export function renderRichText(container, parts) {
  for (const part of parts) {
    const span = document.createElement(part.bold ? "strong" : "span");
    span.textContent = part.text;
    if (part.italic) span.style.fontStyle = "italic";
    if (part.underline) span.style.textDecoration = "underline";
    if (part.color) span.style.color = part.color;
    if (part.kai) span.className = "kai";
    container.append(span);
  }
}
