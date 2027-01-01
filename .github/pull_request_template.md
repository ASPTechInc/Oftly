## Title

<!-- Give a concise title for the request -->

## Description

<!--
Briefly describe what this pull request changes and why.
Link any related issues, discussions or proposals.
-->

## Related issue

<!--
For example: Closes #123
If there is no related issue, explain why this change is needed.
-->

Closes #

## Changes

<!-- List the important changes made in this PR. -->

*
*
*

## Testing

<!--
Describe how you tested these changes.
-->

* [ ] `npm run check` passes (type check + Expo dependency check + FOSS licence check)
* [ ] `npx expo export --platform android` bundles without errors
* [ ] Manually tested in the application (light and dark mode for UI changes)
* [ ] Existing data still loads (for changes to `src/db.ts`)

**Tested with:**

* Android version:
* Device/emulator:
* Run via: Expo Go / development build / release APK

## Screenshots / Videos

<!--
For UI changes, please include screenshots or a short video.
Remove this section if it is not applicable.
-->

## Breaking changes

<!--
Does this change break existing behaviour, stored data or CSV export format?
Database schema changes must keep existing users' events readable and older backup files must
still import.
If yes, describe what users need to do.
-->

* [ ] This change does not introduce breaking changes.
* [ ] This change introduces breaking changes (describe below).

<!-- Describe breaking changes here, if applicable. -->

## Additional notes

<!--
Anything else reviewers or maintainers should know?
-->

## Checklist

* [ ] I have read and followed the project's contribution guidelines.
* [ ] My changes follow the project's coding style and conventions.
* [ ] I have added or updated tests where appropriate.
* [ ] I have updated documentation where necessary.
* [ ] I have checked that no sensitive information is included.
* [ ] This change adds no network access, tracking, proprietary dependency or Android permission.
* [ ] All relevant CI checks pass.
