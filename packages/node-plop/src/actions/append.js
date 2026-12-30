import * as fspp from "../fs-promise-proxy.js";

import {
  getRenderedTemplate,
  getRenderedTemplatePath,
  makeDestPath,
  throwStringifiedError,
  getRelativeToBasePath,
} from "./_common-action-utils.js";

import actionInterfaceTest from "./_common-action-interface-check.js";

// find the start and end of everything "pattern" matches
const findMatches = (text, pattern) => {
  const matches = [];
  // regular expressions need the "g" flag to find more than the first match
  const matcher =
    typeof pattern === "string"
      ? pattern
      : new RegExp(pattern, pattern.flags.replace("g", "") + "g");
  text.replaceAll(matcher, (match, ...args) => {
    // the offset comes after the capture groups, and is the first number
    const start = args.find((arg) => typeof arg === "number");
    matches.push({ start, end: start + match.length });
    return match;
  });
  return matches;
};

// is the text after an entry part of a longer name? e.g. the "2" in "entry2",
// or the ".map" in "item.js.map" when looking for "item.js"
const isLongerName = (entry, rest, separator) =>
  separator !== "" &&
  !rest.startsWith(separator) &&
  /[\p{L}\p{N}_$]$/u.test(entry) &&
  /^[-./]?[\p{L}\p{N}_$]/u.test(rest);

const removeEntry = (text, entry, separator) => {
  const [start, ...others] = text.split(separator + entry);
  return others.reduce(
    (result, rest) =>
      isLongerName(entry, rest, separator)
        ? result + separator + entry + rest
        : result + rest,
    start,
  );
};

// remove the entry from every section below a match, but never touch the text
// above the first match or the matches themselves
const removeDuplicates = (fileData, matches, entry, separator) => {
  const [first] = matches;
  // a pattern like /$/ matches the end of the file, so there is nothing below
  // it: the entries it added before are above it
  if (first.start === fileData.length) {
    return removeEntry(fileData, entry, separator);
  }
  return matches.reduce(
    (result, { start, end }, idx) => {
      const nextStart = matches[idx + 1]?.start ?? fileData.length;
      const section = fileData.slice(end, nextStart);
      return (
        result +
        fileData.slice(start, end) +
        removeEntry(section, entry, separator)
      );
    },
    fileData.slice(0, first.start),
  );
};

const doAppend = async function (data, cfg, plop, fileData) {
  const stringToAppend = await getRenderedTemplate(data, cfg, plop);
  const { separator = "\n" } = cfg;

  // if the appended string should be unique (default),
  // remove any occurence of it (but only if pattern would match)
  if (cfg.unique !== false) {
    if (!cfg.pattern) {
      fileData = removeEntry(fileData, stringToAppend, separator);
    } else {
      const matches = findMatches(fileData, cfg.pattern);
      if (matches.length > 0) {
        fileData = removeDuplicates(
          fileData,
          matches,
          stringToAppend,
          separator,
        );
      }
    }
  }

  // add the appended string to the end of the "fileData" if "pattern"
  // was not provided, i.e. null or false
  if (!cfg.pattern) {
    // make sure to add a "separator" if "fileData" is not empty
    if (fileData.length > 0) {
      fileData += separator;
    }
    return fileData + stringToAppend;
  }

  return fileData.replace(
    cfg.pattern,
    (match) => match + separator + stringToAppend,
  );
};

export default async function (data, cfg, plop) {
  const interfaceTestResult = actionInterfaceTest(cfg);
  if (interfaceTestResult !== true) {
    throw interfaceTestResult;
  }
  const fileDestPath = makeDestPath(data, cfg, plop);
  try {
    // check path
    const pathExists = await fspp.fileExists(fileDestPath);
    if (!pathExists) {
      throw "File does not exist";
    } else {
      let fileData = await fspp.readFile(fileDestPath);
      cfg.templateFile = getRenderedTemplatePath(data, cfg, plop);
      fileData = await doAppend(data, cfg, plop, fileData);
      await fspp.writeFile(fileDestPath, fileData);
    }
    return getRelativeToBasePath(fileDestPath, plop);
  } catch (err) {
    throwStringifiedError(err);
  }
}
