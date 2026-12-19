# Song records

[Films by artist](../README.md#watch-the-films) · [Listening notes by language](../docs/listening-notes.md)

Each file describes one song. The recording and the film have different links so a listener can go straight to the performance. Preserve the spelling of names in the credits. When a performance has no confirmed public source, leave the recording field out.

| Field | Meaning |
| --- | --- |
| `number` | Stable positive identifier for links to the listening notes. Keep it when an edition changes. |
| `title` | Song title in its original spelling. If the recording is unidentified, use the film title and explain that choice in the note. |
| `title_en` | Optional translated title as shown in the edition. The historical field name also covers an English song translated into another language. |
| `artist` | Performer credits. Use `Uncredited` if no performer has been identified. |
| `languages` | Languages shown on screen, with the sung language first when present. Mention any separate editions in the note. |
| `vocal` | Optional language of the performance when it is absent from the screen. |
| `recording` | Optional public YouTube link to the recording used, including a particular live take, cover or remix. |
| `youtube` | Public YouTube link to the lyric film, or `null` when none is confirmed. |
| `tiktok` | Optional public link to the portrait edition on @0xael. Use the full post URL without tracking parameters. Both editions count as one film. |
| `published` | Film publication date in UTC, as `YYYY-MM-DD`, `YYYY-MM` or `null`. Preserve the precision of the evidence. A record without a film link has a null date. |
| `note` | Short, plain-text credit or edition note. Avoid quoted lyrics. |

The language codes are `en` for English, `es` for Spanish, `es-AR` for Argentine Spanish, `fr` for French, `ja` for Japanese and `ru` for Russian.

## Maintaining the guides

Confirm the title, artist and version against the source credits. Confirm the lyric film separately on the channel. Use a full YouTube watch URL without playlist or tracking parameters. A missing film link says nothing about the release status of the music.

Run the following from the repository root with Node.js 20 or later. No packages or network access are required.

```sh
node tools/catalog.mjs
node tools/catalog.mjs --check
node --test tools/*.test.mjs
```

The first command updates the catalog section of the README and the listening notes. The check validates both without writing. It catches unexpected fields, malformed or reused links, duplicate identities, invalid dates and outdated pages. It cannot confirm playback availability or judge an attribution.
