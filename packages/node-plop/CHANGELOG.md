# node-plop

## 0.32.4

### Patch Changes

- [#523](https://github.com/plopjs/plop/pull/523) [`8479fa1`](https://github.com/plopjs/plop/commit/8479fa1cf77420949b0113b9c58748a047d7b31f) Thanks [@JohnAdib](https://github.com/JohnAdib)! - Preserve literal dollar replacement sequences in existing file content and append templates.

- [#525](https://github.com/plopjs/plop/pull/525) [`3d7bcd3`](https://github.com/plopjs/plop/commit/3d7bcd318150f8d121ac1c885668e2a7c0c6bee9) Thanks [@amwmedia](https://github.com/amwmedia)! - Only remove duplicates below the pattern when appending, even if an identical section exists above it.

- [#525](https://github.com/plopjs/plop/pull/525) [`d56d9ab`](https://github.com/plopjs/plop/commit/d56d9abed88fb822596809647229b0210ccb3e21) Thanks [@amwmedia](https://github.com/amwmedia)! - Require handlebars 4.7.10, which fixes several security vulnerabilities.

- [#516](https://github.com/plopjs/plop/pull/516) [`d88a884`](https://github.com/plopjs/plop/commit/d88a88422944b0b24f90c0863f8f2198245e15d1) Thanks [@Haasini-kudala](https://github.com/Haasini-kudala)! - Treat append templates and separators as literal text when removing duplicate entries, so regular expression characters do not cause errors or remove unrelated content.

- [#531](https://github.com/plopjs/plop/pull/531) [`4e7e876`](https://github.com/plopjs/plop/commit/4e7e876cdae2ef1e6fe325a878c5195f418ef669) Thanks [@amwmedia](https://github.com/amwmedia)! - Fix how append removes duplicates:
  - Running a generator again no longer adds copies when the pattern matches more than once.
  - The file is left alone when the pattern is not found, instead of losing an existing entry.
  - An entry is added even if a longer one starts with the same text, such as `entry` and `entry2`.

## 0.32.3

### Patch Changes

- Fix uppercase and lowercase helpers

- Replace globby with tinyglobby

## 0.32.2

### Patch Changes

- Shrunk bundle size and updated deps

## 0.32.1

### Patch Changes

- Upgrade deps to be more secure

## 0.32.0

### Minor Changes

- [#396](https://github.com/plopjs/plop/pull/396) [`a22e33f`](https://github.com/plopjs/plop/commit/a22e33f416340352e83a1e9c0d470baf2aff1c4b) Thanks [@crutchcorn](https://github.com/crutchcorn)! - Drop support for Node 12, 14, & 16. Update all dependencies

## 0.31.1

### Patch Changes

- Append action should now allow handlebars for template path

* Fix addMany dotfile extension stripping

- Fix Inquirer TypeScript typings

* Fix empty checkboxes not bypassing properly

## 0.31.0

### Minor Changes

- [#333](https://github.com/plopjs/plop/pull/333) [`d6176cc`](https://github.com/plopjs/plop/commit/d6176cce4ee57dfc18ad1c86ec467444e966567e) Thanks [@RobinKnipe](https://github.com/RobinKnipe)! - Added shorthand to load all Plop assets at once #333

## 0.30.1

### Patch Changes

- Moved to monorepo
