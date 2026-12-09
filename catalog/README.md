# Catalog

One small file per public lyric video. Each file holds metadata and a link to the video.

| Field | Meaning |
| --- | --- |
| `number` | Order of publication among the cataloged videos. 1 is the earliest video. |
| `title` | The song's title in its own spelling. Use the lyric film's title when the source song is unidentified. |
| `title_en` | The title in the second language, when the video gives one. Optional. |
| `artist` | The original artist or artists, in their own spelling. Use `Uncredited` when the performer is unidentified. |
| `languages` | The lyric languages presented on screen. List the song's language first when it appears alongside a translation. A single-language video uses one code. |
| `youtube` | The lyric video watch link, or `null` when `published` is `null` and a completed edition has not yet been posted. |
| `published` | When the video was published, in UTC. A full date where the channel's feed gives one, a month where only the month could be confirmed, `null` where neither could. |
| `note` | One line on where the song comes from or how it was translated. |

Language codes: `en` English, `es` Spanish, `es-AR` Spanish as spoken in Argentina, `fr` French, `ja` Japanese, `ru` Russian.

The table in the main README is written from these files:

```sh
node tools/catalog.mjs          # check the files and rewrite the table
node tools/catalog.mjs --check  # check only
```

The check refuses any field outside the list above and any text longer than one short line.
