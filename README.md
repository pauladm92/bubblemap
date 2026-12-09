# Bubblemap

A simple tool for making nice-looking, information-rich flow charts.

- Add bubbles with the **+** button. Choose a type (Topic, Subtopic, Detail), shape, colour and fill.
- Click a bubble to open its side panel and write detailed notes with basic formatting.
- Drag from the small dot on a bubble's edge to another bubble to connect them. Click a line to change its style, arrows, path, thickness, colour or label.
- **Auto-layout** pushes bubbles apart and pulls connected ones together. The slider sets how strongly, from Off to Strong. A bubble you drag stays pinned where you drop it; **Unpin all** lets the layout move everything again.
- **Titles / Preview / Full notes** chooses how much information each bubble shows.
- **Meanings** lets you say what colours, shapes, line styles and bubble types mean (for example, red = key word). The legend in the bottom-left corner shows only the meanings you've defined, and you can show or hide it. You can also add, rename and resize bubble types there.
- **My charts** keeps as many charts as you like. Each autosaves in this browser. You can start a new chart, duplicate one, delete one, or open a chart file.
- **Export** downloads a PNG picture of the whole chart (with its title and legend) or a chart file (.json) you can back up or move to another device.

- **Edit / View**: View mode is read-only. Clicking a bubble opens a large, easy-to-read card with its notes and links to connected bubbles.
- **Light / dark** theme toggle in the top-right corner.

## Develop

```bash
npm install
npm run dev     # local dev server
npm run build   # production build in dist/
```

Built with React, Vite, React Flow, d3-force and Tiptap.
