# Facebook Clean Feed

Chrome/Edge extension that attempts to hide Facebook feed ads, suggested posts, Reels, and selected recommendation sections.

## Features

- Hide posts marked as **Ad / Sponsored**.
- Hide posts matching supported suggested-content labels.
- Hide Reels links and detected Reels sections.
- Hide feed stories whose author header contains a **Follow / Theo dõi** control.
- Hide detected recommendations for people, groups, and pages.
- Enable or disable each filter from the extension popup.

## Installation (Chrome)

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Select the folder containing `manifest.json`.
6. Reload Facebook.

## Installation (Microsoft Edge)

1. Open `edge://extensions`.
2. Turn on **Developer mode**.
3. Select **Load unpacked**.
4. Select the folder containing `manifest.json`.

## Configuration

Select the extension icon and toggle the filters:

- Ads (Ad / Sponsored)
- Suggested posts
- Reels
- Posts from accounts showing a Follow button
- People, groups, and page recommendations

## Notes

- This project uses Facebook page labels and DOM attributes to identify content. Facebook can change its page structure and labels, so detection may not work for every post or interface language.
- The extension hides detected elements; it does not block Facebook network requests.
- Version in this repository: **1.4.0**.

## Privacy

The extension requests the `storage` permission to save filter preferences and runs on `https://www.facebook.com/*`. It does not include analytics or external tracking code.

## License

MIT. See [LICENSE](LICENSE).