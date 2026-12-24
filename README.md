# Block Mapper

A local app that turns Figma designs into a map of blocks: it slices pages into sections, recognizes the same blocks across all pages, marks what is a **Block** and what is a **Module**, and exports screenshots.

It runs on your computer. Figma is only read, never changed.

![All pages with their blocks marked](docs/en/overview.png)

The website in the pictures is made up.

## Requirements

- Mac
- Python 3 (if you don't have it, run `xcode-select --install`)
- `ffmpeg`, optional: it makes the view sharp and fast (`brew install ffmpeg`)

There are no other packages to install.

## Getting started

1. Download the project (`git clone` or **Code → Download ZIP**).
2. Double-click `Start.command`. The app opens at <http://localhost:4848>.
3. Keep the Terminal window open while you work.

If your Mac blocks the file because it was downloaded from the internet, open Terminal in the project folder and run:

```bash
python3 server.py
```

## Your first design

1. Create a token in Figma: **Settings → Security → Personal access tokens**, with the `file_content:read` permission.
2. In the app, open **Settings**, paste the token, then the link to the Figma page with your designs.
3. Click **Load**.

The token is stored in `~/.config/block-mapper/figma-token`, outside the project. Do not share it with anyone.

## How to use it

- **Language** is chosen at the top right: Serbian, English, Russian or Ukrainian. Translations are in `js/translations.js`.
- **Click a section** to select it on all pages and open its settings.
- **Mark archives and singles** sets the page type. Blocks are then marked as Block or Module automatically.
- **List** shows all blocks with their images and the pages they appear on.
- **Export list** saves screenshots to a folder or a ZIP.
- **Cmd + scroll wheel** zooms, **Cmd + Z** undoes a step.

### Section settings

![A selected section and its settings](docs/en/section.png)

### List

![List of blocks with images and pages](docs/en/list.png)

### Export list

![Choosing blocks to export](docs/en/export.png)

## Your data

Projects and images are in the `data/` folder. It is not on GitHub, because it contains client designs. Everyone has their own projects on their own computer.

To get a new version, run:

```bash
git pull
```

Your projects stay untouched.

## License

[MIT](LICENSE)
