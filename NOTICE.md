# Cohumo Discuit Modification Notice

This repository is a modified version of Discuit.

## Original work

- Project: Discuit
- Upstream source: https://github.com/discuitnet/discuit
- Upstream baseline: `297401134fd9d102e40a275606d0e384e1eb6eb3`
- Original copyright: Copyright (C) 2024 Previnder
- License: GNU Affero General Public License v3.0 or later

## Modified work

- Project: Cohumo Discuit
- Service: https://cohumo.com
- Modified by: Cohumo project contributors
- Modification period: 2026-03-25 through 2026-07-16
- Published source snapshot: `175f75feb00f467119995ce06bbd85df1039104b`

The modified version includes, among other changes:

- Cohumo branding and Korean localization;
- crawler source metadata, original-source links, and source feed filters;
- post search, nickname, community display-name, and community ordering support;
- profanity filtering and administration changes;
- email verification, age verification, reCAPTCHA, and account security changes;
- account deletion, personal-data retention, privacy, and rights-report flows;
- analytics consent and minimized PWA analytics;
- HTTP log retention and operational hardening;
- canonical URLs, sitemap generation, Open Graph metadata, and structured data;
- mobile feed, media rendering, video poster, and scroll restoration changes.

The crawler implementation is a separate service and is not included in this
repository. This repository includes only the modified Discuit application and
the integration surface it uses to store and present source metadata.

The complete license text is provided in [LICENSE](LICENSE). This program is
distributed without any warranty, to the extent permitted by the license.
