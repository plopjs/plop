---
"node-plop": patch
---

Fix how append removes duplicates:

- Running a generator again no longer adds copies when the pattern matches more than once.
- The file is left alone when the pattern is not found, instead of losing an existing entry.
- An entry is added even if a longer one starts with the same text, such as `entry` and `entry2`.
